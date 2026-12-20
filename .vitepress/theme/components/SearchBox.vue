<script setup lang="ts">
import localSearchIndex from '@localSearchIndex'
import MiniSearch from 'minisearch'
import type { DefaultTheme } from 'vitepress'
import { useData, useRoute, useRouter, withBase } from 'vitepress'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'

interface SearchEntry {
  id: string
  title: string
  breadcrumb?: string
  edition?: '3ed' | 'classic' | 'glossary'
}

type SearchScope = 'all' | 'current'

const { localeIndex, theme } = useData()
const route = useRoute()
const router = useRouter()

const open = ref(false)
const modKey = ref<'⌘' | 'Ctrl'>('Ctrl')
const inputRef = ref<HTMLInputElement | null>(null)
const listRef = ref<HTMLElement | null>(null)
const query = ref('')
const scope = ref<SearchScope>('all')
const selectedIndex = ref(0)
const isLoadingIndex = ref(false)
const searchIndex = shallowRef<MiniSearch | null>(null)
const indexData = shallowRef(localSearchIndex)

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
      searchOptions: {
        fuzzy: 0.2,
        prefix: true,
        boost: { title: 4, text: 2, titles: 1 },
        ...miniOpts?.searchOptions,
      },
      ...miniOpts?.options,
    })
  } finally {
    isLoadingIndex.value = false
  }
}

function classifyEdition(normPath: string): '3ed' | 'classic' | 'glossary' {
  if (normPath === '/3ed' || normPath.startsWith('/3ed/')) return '3ed'
  if (normPath === '/glossary') return 'glossary'
  return 'classic'
}

const entries = computed<SearchEntry[]>(() => {
  const q = query.value.trim()
  if (!q) return sidebarQuickLinks.value
  if (!searchIndex.value) return []

  const activeEdition = currentEdition.value
  const scored = searchIndex.value
    .search(q)
    .map((hit) => {
      const id = String(hit.id)
      const norm = normalizePath(id)
      const edition = classifyEdition(norm)
      const boost = edition === activeEdition ? 1.35 : edition === 'glossary' ? 1.1 : 1
      return { hit, id, edition, rankScore: hit.score * boost }
    })
    .filter((item) => scope.value === 'all' || item.edition === activeEdition)
    .sort((a, b) => b.rankScore - a.rankScore)
    .slice(0, 16)

  return scored.map(({ hit, id, edition }) => {
    const titles = Array.isArray(hit.titles) ? (hit.titles as string[]).map(decodeHtmlEntities) : []
    return {
      id,
      title: decodeHtmlEntities(String(hit.title || '')),
      breadcrumb: titles.length ? titles.join(' › ') : undefined,
      edition,
    }
  })
})

watch(entries, (next) => {
  selectedIndex.value = next.length ? 0 : -1
})

watch(open, async (isOpen) => {
  if (typeof document !== 'undefined') {
    document.body.style.overflow = isOpen ? 'hidden' : ''
  }
  if (isOpen) {
    selectedIndex.value = 0
    void ensureIndex()
    await nextTick()
    inputRef.value?.focus()
    inputRef.value?.select()
  }
})

function openSearch() {
  open.value = true
}

function closeSearch() {
  open.value = false
}

function navigateTo(id: string) {
  closeSearch()
  void router.go(withBase(id))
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

onMounted(() => {
  if (typeof navigator !== 'undefined' && /Mac|iPhone|iPod|iPad/i.test(navigator.platform || '')) {
    modKey.value = '⌘'
  }
  window.addEventListener('keydown', handleKeyDown)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeyDown)
  if (typeof document !== 'undefined') {
    document.body.style.overflow = ''
  }
})
</script>

<template>
  <div class="VPNavBarSearch">
    <button
      type="button"
      class="cp-nav-btn cp-search-mobile-btn"
      aria-label="搜索文档"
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
      <div
        v-if="open"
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
                v-model="query"
                type="search"
                placeholder="搜索文档…"
                class="cp-search-input"
              />
              <button v-if="query" type="button" class="cp-search-clear" @click="query = ''">
                清除
              </button>
            </div>

            <div ref="listRef" class="cp-search-list">
              <div v-if="query.trim()" class="cp-search-toolbar">
                <span class="cp-search-section-title">搜索结果</span>
                <div class="cp-search-scope" role="group" aria-label="搜索范围">
                  <button
                    type="button"
                    class="cp-search-scope-btn"
                    :class="{ 'is-active': scope === 'all' }"
                    @click="scope = 'all'"
                  >
                    全部
                  </button>
                  <button
                    type="button"
                    class="cp-search-scope-btn"
                    :class="{ 'is-active': scope === 'current' }"
                    @click="scope = 'current'"
                  >
                    {{ currentEditionLabel }}
                  </button>
                </div>
              </div>
              <div v-if="isLoadingIndex" class="cp-search-empty">加载搜索索引…</div>
              <div v-else-if="!entries.length" class="cp-search-empty">没有找到相关内容</div>
              <div v-else class="cp-search-items">
                <div v-if="!query.trim()" class="cp-search-section-title">页面</div>
                <button
                  v-for="(item, idx) in entries"
                  :key="item.id"
                  type="button"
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
                  <span class="cp-search-item-text">
                    <span v-if="item.breadcrumb" class="cp-search-item-crumb">
                      {{ item.breadcrumb }} ›
                    </span>
                    <span class="cp-search-item-title">{{ item.title }}</span>
                  </span>
                  <span
                    v-if="item.edition"
                    class="cp-search-item-badge"
                    :class="`is-${item.edition}`"
                  >
                    {{
                      item.edition === '3ed' ? '3ed' : item.edition === 'glossary' ? '术语' : '经典'
                    }}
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
    </Teleport>
  </div>
</template>
