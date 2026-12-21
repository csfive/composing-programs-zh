<script setup lang="ts">
import localSearchIndex from '@localSearchIndex'
import MiniSearch from 'minisearch'
import type { DefaultTheme } from 'vitepress'
import { useData, useRoute, useRouter, withBase } from 'vitepress'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import {
  highlightQuerySpans,
  processSearchTerm,
  tokenizeCjkAware,
  type HighlightSpan,
} from '../../search/tokenize'

interface SearchEntry {
  id: string
  title: string
  titleSpans?: HighlightSpan[]
  breadcrumb?: string
  edition?: '3ed' | 'classic'
}

type SearchScope = 'all' | 'current'

const { localeIndex, theme } = useData()
const route = useRoute()
const router = useRouter()

const open = ref(false)
const modKey = ref<'⌘' | 'Ctrl'>('Ctrl')
const dialogRef = ref<HTMLElement | null>(null)
const inputRef = ref<HTMLInputElement | null>(null)
const listRef = ref<HTMLElement | null>(null)
const query = ref('')
const debouncedQuery = ref('')
const scope = ref<SearchScope>('all')
const selectedIndex = ref(0)
const isLoadingIndex = ref(false)
const searchIndex = shallowRef<MiniSearch | null>(null)
const indexData = shallowRef(localSearchIndex)

let isComposing = false
let queryDebounceTimer: ReturnType<typeof setTimeout> | null = null
let previouslyFocused: HTMLElement | null = null
let skipFocusRestore = false

function clearQueryDebounce() {
  if (queryDebounceTimer !== null) {
    clearTimeout(queryDebounceTimer)
    queryDebounceTimer = null
  }
}

function commitQueryNow(value: string) {
  clearQueryDebounce()
  debouncedQuery.value = value
}

function onQueryInput(event: Event) {
  const value = (event.target as HTMLInputElement).value
  query.value = value
  if (isComposing) return
  if (!value.trim()) {
    commitQueryNow('')
    return
  }
  clearQueryDebounce()
  queryDebounceTimer = setTimeout(() => {
    queryDebounceTimer = null
    debouncedQuery.value = query.value
  }, 60)
}

function onCompositionStart() {
  isComposing = true
  clearQueryDebounce()
}

function onCompositionEnd(event: CompositionEvent) {
  isComposing = false
  const value = (event.target as HTMLInputElement).value
  query.value = value
  commitQueryNow(value)
}

function clearQuery() {
  query.value = ''
  commitQueryNow('')
  inputRef.value?.focus()
}

const activeDescendantId = computed(() =>
  selectedIndex.value >= 0 && selectedIndex.value < entries.value.length
    ? `cp-search-opt-${selectedIndex.value}`
    : undefined,
)

function isApplePlatform(): boolean {
  if (typeof navigator === 'undefined') return false
  const uaDataPlatform = (navigator as Navigator & { userAgentData?: { platform?: string } })
    .userAgentData?.platform
  const source = uaDataPlatform || navigator.userAgent || ''
  return /mac|iphone|ipod|ipad/i.test(source)
}

const currentEdition = computed<'3ed' | 'classic'>(() => {
  const norm = normalizePath(route.path)
  return norm === '/3ed' || norm.startsWith('/3ed/') ? '3ed' : 'classic'
})

const currentEditionLabel = computed(() => (currentEdition.value === '3ed' ? '仅 3ed' : '仅经典版'))

if (import.meta.hot) {
  import.meta.hot.accept('@localSearchIndex', (mod) => {
    if (mod) {
      indexData.value = mod.default
      searchIndex.value = null
    }
  })
}

function normalizePath(path: string): string {
  const withoutHash = path.split('#')[0] ?? ''
  const withoutQuery = withoutHash.split('?')[0] ?? ''
  let clean = withoutQuery.replace(/\.html$/, '').replace(/\/index$/, '/')
  if (clean.length > 1 && clean.endsWith('/')) {
    clean = clean.slice(0, -1)
  }
  return clean || '/'
}

function resolveCurrentSidebarItems(
  sidebar: DefaultTheme.Sidebar | undefined,
  currentPath: string,
): DefaultTheme.SidebarItem[] {
  if (!sidebar) return []
  if (Array.isArray(sidebar)) return sidebar

  const target = normalizePath(currentPath)
  let bestLength = -1
  let bestEntry:
    | DefaultTheme.SidebarItem[]
    | { items: DefaultTheme.SidebarItem[]; base: string }
    | undefined

  for (const [key, value] of Object.entries(sidebar)) {
    const normKey = normalizePath(key)
    const matched = normKey === '/' ? true : target === normKey || target.startsWith(`${normKey}/`)
    if (matched && normKey.length > bestLength) {
      bestLength = normKey.length
      bestEntry = value
    }
  }

  if (!bestEntry) return []
  return Array.isArray(bestEntry) ? bestEntry : bestEntry.items
}

function collectLinks(items: DefaultTheme.SidebarItem[], seen: Set<string>, out: SearchEntry[]) {
  for (const item of items) {
    if (item.link && !item.link.includes('#')) {
      const key = normalizePath(item.link)
      if (!seen.has(key)) {
        seen.add(key)
        out.push({ id: item.link, title: item.text ?? item.link })
      }
    }
    if (item.items?.length) {
      collectLinks(item.items, seen, out)
    }
  }
}

const sidebarQuickLinks = computed<SearchEntry[]>(() => {
  const items = resolveCurrentSidebarItems(theme.value.sidebar, route.path)
  const out: SearchEntry[] = []
  collectLinks(items, new Set(), out)
  return out
})

function decodeHtmlEntities(value: string): string {
  return value
    .replaceAll('&amp;', '&')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
    .replaceAll('&#x27;', "'")
}

async function ensureIndex() {
  if (searchIndex.value || isLoadingIndex.value) return
  isLoadingIndex.value = true
  try {
    const loader = indexData.value[localeIndex.value]
    const json = (await loader?.())?.default
    if (!json) return

    const miniOpts =
      theme.value.search?.provider === 'local' ? theme.value.search.options?.miniSearch : undefined

    searchIndex.value = MiniSearch.loadJSON(json, {
      fields: ['title', 'titles', 'text'],
      storeFields: ['title', 'titles'],
      ...miniOpts?.options,
      tokenize: tokenizeCjkAware,
      processTerm: processSearchTerm,
      searchOptions: {
        combineWith: 'AND',
        fuzzy: 0.2,
        prefix: true,
        boost: { title: 4, text: 2, titles: 1 },
        ...miniOpts?.searchOptions,
      },
    })
  } finally {
    isLoadingIndex.value = false
  }
}

function classifyEdition(normPath: string): '3ed' | 'classic' {
  return normPath === '/3ed' || normPath.startsWith('/3ed/') ? '3ed' : 'classic'
}

const entries = computed<SearchEntry[]>(() => {
  const q = debouncedQuery.value.trim()
  if (!q) return sidebarQuickLinks.value
  if (!searchIndex.value) return []

  const activeEdition = currentEdition.value
  const scored = searchIndex.value
    .search(q)
    .map((hit) => {
      const id = String(hit.id)
      const norm = normalizePath(id)
      const edition = classifyEdition(norm)
      const boost = edition === activeEdition ? 1.35 : 1
      return { hit, id, edition, rankScore: hit.score * boost }
    })
    .filter((item) => scope.value === 'all' || item.edition === activeEdition)
    .sort((a, b) => b.rankScore - a.rankScore)
    .slice(0, 16)

  return scored.map(({ hit, id, edition }) => {
    const titles = Array.isArray(hit.titles) ? (hit.titles as string[]).map(decodeHtmlEntities) : []
    const title = decodeHtmlEntities(String(hit.title || ''))
    return {
      id,
      title,
      titleSpans: highlightQuerySpans(title, q),
      breadcrumb: titles.length ? titles.join(' › ') : undefined,
      edition,
    }
  })
})

watch(entries, (next) => {
  selectedIndex.value = next.length ? 0 : -1
})

function setScrollLock(locked: boolean) {
  if (typeof document === 'undefined' || typeof window === 'undefined') return
  const root = document.documentElement
  if (locked) {
    const scrollbarWidth = window.innerWidth - root.clientWidth
    root.style.overflow = 'hidden'
    if (scrollbarWidth > 0) {
      root.style.paddingRight = `${scrollbarWidth}px`
    }
  } else {
    root.style.overflow = ''
    root.style.paddingRight = ''
  }
}

watch(open, async (isOpen) => {
  setScrollLock(isOpen)
  if (isOpen) {
    skipFocusRestore = false
    previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null
    selectedIndex.value = 0
    void ensureIndex()
    await nextTick()
    inputRef.value?.focus()
    inputRef.value?.select()
  } else {
    const restoreTarget = previouslyFocused
    previouslyFocused = null
    if (!skipFocusRestore && restoreTarget?.isConnected) {
      await nextTick()
      restoreTarget.focus()
    }
    skipFocusRestore = false
  }
})

function openSearch() {
  open.value = true
}

function closeSearch() {
  open.value = false
}

function navigateTo(id: string) {
  skipFocusRestore = true
  closeSearch()
  void router.go(withBase(id))
}

function trapDialogFocus(event: KeyboardEvent) {
  const root = dialogRef.value
  if (!root) return
  const focusables = Array.from(
    root.querySelectorAll<HTMLElement>(
      'input:not([disabled]), button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
    ),
  )
  if (!focusables.length) return
  const first = focusables[0]
  const last = focusables[focusables.length - 1]
  const active = document.activeElement
  if (event.shiftKey) {
    if (active === first || !root.contains(active)) {
      event.preventDefault()
      last.focus()
    }
  } else if (active === last || !root.contains(active)) {
    event.preventDefault()
    first.focus()
  }
}

function isEditingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  return target.isContentEditable || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT'
}

function scrollSelectedIntoView() {
  void nextTick(() => {
    const el = listRef.value?.querySelector('[data-selected="true"]')
    el?.scrollIntoView({ block: 'nearest' })
  })
}

function handleKeyDown(event: KeyboardEvent) {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault()
    open.value = !open.value
    return
  }

  if (
    !open.value &&
    event.key === '/' &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.altKey &&
    !isEditingTarget(event.target)
  ) {
    event.preventDefault()
    openSearch()
    return
  }

  if (!open.value) return

  if (event.key === 'Escape') {
    event.preventDefault()
    closeSearch()
    return
  }

  if (event.key === 'Tab') {
    trapDialogFocus(event)
    return
  }

  if (!entries.value.length) return

  if (event.key === 'ArrowDown') {
    event.preventDefault()
    selectedIndex.value = (selectedIndex.value + 1) % entries.value.length
    scrollSelectedIntoView()
  } else if (event.key === 'ArrowUp') {
    event.preventDefault()
    selectedIndex.value = (selectedIndex.value - 1 + entries.value.length) % entries.value.length
    scrollSelectedIntoView()
  } else if (event.key === 'Enter' && selectedIndex.value >= 0) {
    event.preventDefault()
    const target = entries.value[selectedIndex.value]
    if (target) navigateTo(target.id)
  }
}

function prewarmIndex() {
  void ensureIndex()
}

let idlePrewarmTimer: ReturnType<typeof setTimeout> | null = null
let idleCallbackId: number | null = null

function scheduleDesktopIdlePrewarm() {
  if (typeof window === 'undefined') return
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
  if (conn?.saveData) return
  if (!window.matchMedia('(pointer: fine)').matches) return

  const trigger = () => {
    idlePrewarmTimer = null
    if (searchIndex.value || isLoadingIndex.value) return
    if ('requestIdleCallback' in window) {
      idleCallbackId = window.requestIdleCallback(
        () => {
          idleCallbackId = null
          prewarmIndex()
        },
        { timeout: 4000 },
      )
    } else {
      prewarmIndex()
    }
  }

  idlePrewarmTimer = setTimeout(trigger, 1800)
}

onMounted(() => {
  if (isApplePlatform()) {
    modKey.value = '⌘'
  }
  window.addEventListener('keydown', handleKeyDown)
  scheduleDesktopIdlePrewarm()
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeyDown)
  clearQueryDebounce()
  if (idlePrewarmTimer !== null) {
    clearTimeout(idlePrewarmTimer)
    idlePrewarmTimer = null
  }
  if (idleCallbackId !== null && typeof window !== 'undefined' && 'cancelIdleCallback' in window) {
    window.cancelIdleCallback(idleCallbackId)
    idleCallbackId = null
  }
  setScrollLock(false)
})
</script>

<template>
  <div class="VPNavBarSearch">
    <button
      type="button"
      class="cp-nav-btn cp-search-mobile-btn"
      aria-label="搜索文档"
      @pointerenter="prewarmIndex"
      @focus="prewarmIndex"
      @click="openSearch"
    >
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M17 17L21 21" />
        <path
          d="M19 11C19 6.58172 15.4183 3 11 3C6.58172 3 3 6.58172 3 11C3 15.4183 6.58172 19 11 19C15.4183 19 19 15.4183 19 11Z"
        />
      </svg>
    </button>

    <button
      type="button"
      class="cp-search-btn"
      aria-label="搜索文档"
      aria-keyshortcuts="/ control+k meta+k"
      @pointerenter="prewarmIndex"
      @focus="prewarmIndex"
      @click="openSearch"
    >
      <svg
        class="cp-search-icon"
        width="15"
        height="15"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M17 17L21 21" />
        <path
          d="M19 11C19 6.58172 15.4183 3 11 3C6.58172 3 3 6.58172 3 11C3 15.4183 6.58172 19 11 19C15.4183 19 19 15.4183 19 11Z"
        />
      </svg>
      <span class="cp-search-keys" aria-hidden="true">
        <kbd class="cp-search-kbd cp-search-kbd--mod">{{ modKey }}</kbd>
        <kbd class="cp-search-kbd">K</kbd>
      </span>
    </button>

    <Teleport to="body">
      <Transition name="cp-search-fade">
        <div
          v-if="open"
          ref="dialogRef"
          class="cp-search-dialog"
          role="dialog"
          aria-modal="true"
          aria-label="搜索文档"
        >
          <div class="cp-search-backdrop" aria-hidden="true" @click="closeSearch" />

          <div class="cp-search-shell">
            <div class="cp-search-card">
              <div class="cp-search-input-row">
                <svg
                  class="cp-search-input-icon"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.8"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <path d="M17 17L21 21" />
                  <path
                    d="M19 11C19 6.58172 15.4183 3 11 3C6.58172 3 3 6.58172 3 11C3 15.4183 6.58172 19 11 19C15.4183 19 19 15.4183 19 11Z"
                  />
                </svg>
                <input
                  ref="inputRef"
                  :value="query"
                  type="search"
                  role="combobox"
                  aria-autocomplete="list"
                  :aria-expanded="entries.length > 0"
                  aria-controls="cp-search-listbox"
                  :aria-activedescendant="activeDescendantId"
                  placeholder="搜索文档…"
                  class="cp-search-input"
                  @input="onQueryInput"
                  @compositionstart="onCompositionStart"
                  @compositionend="onCompositionEnd"
                />
                <button v-if="query" type="button" class="cp-search-clear" @click="clearQuery">
                  清除
                </button>
              </div>

              <div ref="listRef" class="cp-search-list">
                <div v-if="debouncedQuery.trim()" class="cp-search-toolbar">
                  <span class="cp-search-section-title">搜索结果</span>
                  <div class="cp-search-scope" role="group" aria-label="搜索范围">
                    <button
                      type="button"
                      class="cp-search-scope-btn"
                      :class="{ 'is-active': scope === 'all' }"
                      :aria-pressed="scope === 'all'"
                      @click="scope = 'all'"
                    >
                      全部
                    </button>
                    <button
                      type="button"
                      class="cp-search-scope-btn"
                      :class="{ 'is-active': scope === 'current' }"
                      :aria-pressed="scope === 'current'"
                      @click="scope = 'current'"
                    >
                      {{ currentEditionLabel }}
                    </button>
                  </div>
                </div>
                <div
                  v-if="isLoadingIndex && debouncedQuery.trim()"
                  class="cp-search-empty"
                  role="status"
                >
                  加载搜索索引…
                </div>
                <div v-else-if="!entries.length" class="cp-search-empty" role="status">
                  没有找到相关内容
                </div>
                <div
                  v-else
                  id="cp-search-listbox"
                  class="cp-search-items"
                  role="listbox"
                  aria-label="搜索结果列表"
                >
                  <div
                    v-if="!debouncedQuery.trim()"
                    class="cp-search-section-title"
                    aria-hidden="true"
                  >
                    页面
                  </div>
                  <button
                    v-for="(item, idx) in entries"
                    :id="`cp-search-opt-${idx}`"
                    :key="item.id"
                    type="button"
                    role="option"
                    :aria-selected="idx === selectedIndex"
                    :data-selected="idx === selectedIndex"
                    class="cp-search-item"
                    @mouseenter="selectedIndex = idx"
                    @click="navigateTo(item.id)"
                  >
                    <svg
                      class="cp-search-item-icon"
                      width="15"
                      height="15"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="1.8"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
                      <path d="M14 2v4a2 2 0 0 0 2 2h4" />
                    </svg>
                    <span class="cp-search-item-body">
                      <span class="cp-search-item-text">
                        <span v-if="item.breadcrumb" class="cp-search-item-crumb">
                          {{ item.breadcrumb }} ›
                        </span>
                        <span class="cp-search-item-title">
                          <template v-if="item.titleSpans">
                            <template v-for="(span, sIdx) in item.titleSpans" :key="sIdx">
                              <mark v-if="span.matched" class="cp-search-mark">{{
                                span.text
                              }}</mark>
                              <template v-else>{{ span.text }}</template>
                            </template>
                          </template>
                          <template v-else>{{ item.title }}</template>
                        </span>
                      </span>
                    </span>
                    <span
                      v-if="item.edition"
                      class="cp-search-item-badge"
                      :class="`is-${item.edition}`"
                    >
                      {{ item.edition === '3ed' ? '3ed' : '经典' }}
                    </span>
                  </button>
                </div>
              </div>
            </div>

            <div class="cp-search-footer">
              <div class="cp-search-footer-hints">
                <span class="cp-search-footer-hint">
                  <kbd class="cp-search-footer-kbd">↑↓</kbd>
                  <span>切换</span>
                </span>
                <span class="cp-search-footer-hint">
                  <kbd class="cp-search-footer-kbd">↵</kbd>
                  <span>打开</span>
                </span>
              </div>
              <span class="cp-search-footer-hint">
                <kbd class="cp-search-footer-kbd">Esc</kbd>
                <span>关闭</span>
              </span>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>
