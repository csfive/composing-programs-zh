<script setup lang="ts">
import { useData, useRoute } from 'vitepress'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { detectEdition, normalizeRoutePath } from '../composables/useReadingHistory'

const GISCUS_ORIGIN = 'https://giscus.app'
const SITE_ORIGIN = 'https://composingprograms.csfive.org'
const SESSION_KEY = 'giscus-session'
const REPO = 'csfive/composing-programs-zh'
const REPO_ID = 'R_kgDOI7ryQw'
const CATEGORY = 'Announcements'
const CATEGORY_ID = 'DIC_kwDOI7ryQ84CWSPL'
const LANG = 'zh-CN'

const { frontmatter, isDark, page } = useData()
const route = useRoute()

const containerEl = ref<HTMLElement | null>(null)
const iframeEl = ref<HTMLIFrameElement | null>(null)
const shouldMount = ref(false)
const iframeSrc = ref('')
const iframeKey = ref(0)
const iframeHeight = ref(150)
const isRevealed = ref(false)

let observer: IntersectionObserver | null = null
let revealFallbackTimer: ReturnType<typeof setTimeout> | null = null
let session = ''
let iframeReady = false
let hasPendingThemeSync = false

const showComment = computed(() => {
  if (page.value.isNotFound) return false
  if (frontmatter.value.comment === false) return false
  return normalizeRoutePath(route.path) !== '/'
})

const activeTheme = computed(() => {
  const prefix = detectEdition(route.path) === '3ed' ? 'giscus-3ed' : 'giscus'
  const mode = isDark.value ? 'dark' : 'light'
  return `${SITE_ORIGIN}/${prefix}-${mode}.css`
})

function clearRevealFallback() {
  if (revealFallbackTimer !== null) {
    clearTimeout(revealFallbackTimer)
    revealFallbackTimer = null
  }
}

function initSession(): boolean {
  if (typeof window === 'undefined') return false
  const url = new URL(window.location.href)
  const fromQuery = url.searchParams.get('giscus') ?? ''
  if (fromQuery) {
    session = fromQuery
    try {
      window.localStorage.setItem(SESSION_KEY, JSON.stringify(fromQuery))
    } catch {
      // Ignore storage write errors
    }
    url.searchParams.delete('giscus')
    url.hash = ''
    window.history.replaceState(undefined, document.title, url.toString())
    return true
  }

  try {
    const stored = window.localStorage.getItem(SESSION_KEY)
    if (stored) {
      const parsed = JSON.parse(stored)
      if (typeof parsed === 'string') session = parsed
    }
  } catch {
    try {
      window.localStorage.removeItem(SESSION_KEY)
    } catch {
      // Ignore storage cleanup errors
    }
  }
  return false
}

function getMetaContent(name: string): string {
  const el = document.querySelector<HTMLMetaElement>(
    `meta[property='og:${name}'],meta[name='${name}']`,
  )
  return el?.content ?? ''
}

function buildIframeSrc(themeUrl: string): string {
  const url = new URL(window.location.href)
  url.searchParams.delete('giscus')
  url.hash = ''
  const cleanUrl = url.toString()

  const params = new URLSearchParams({
    origin: `${cleanUrl}#giscus`,
    session,
    repo: REPO,
    repoId: REPO_ID,
    category: CATEGORY,
    categoryId: CATEGORY_ID,
    term: document.title,
    number: '',
    strict: '1',
    reactionsEnabled: '1',
    emitMetadata: '0',
    inputPosition: 'top',
    theme: themeUrl,
    description: getMetaContent('description'),
    backLink: getMetaContent('giscus:backlink') || cleanUrl,
  })
  return `${GISCUS_ORIGIN}/${LANG}/widget?${params.toString()}`
}

function postThemeConfig(themeUrl: string): boolean {
  const win = iframeEl.value?.contentWindow
  if (!win) return false
  win.postMessage({ giscus: { setConfig: { theme: themeUrl } } }, GISCUS_ORIGIN)
  return true
}

function mountIframe() {
  if (!showComment.value || !shouldMount.value || typeof window === 'undefined') return
  clearRevealFallback()
  iframeReady = false
  hasPendingThemeSync = false
  isRevealed.value = false
  iframeHeight.value = 150

  iframeSrc.value = buildIframeSrc(activeTheme.value)
  iframeKey.value += 1
}

function onIframeLoad() {
  // Best-effort sync if theme already changed while loading; keep pending flag
  // set so the first giscus.app message confirms sync after React hydrates.
  if (hasPendingThemeSync) {
    postThemeConfig(activeTheme.value)
  } else {
    isRevealed.value = true
  }

  clearRevealFallback()
  revealFallbackTimer = setTimeout(() => {
    revealFallbackTimer = null
    isRevealed.value = true
  }, 1200)
}

function handleMessage(event: MessageEvent) {
  if (event.origin !== GISCUS_ORIGIN) return
  if (iframeEl.value && event.source !== iframeEl.value.contentWindow) return
  const payload = (event.data as { giscus?: Record<string, unknown> } | null)?.giscus
  if (!payload || typeof payload !== 'object') return

  iframeReady = true

  if (typeof payload.resizeHeight === 'number' && payload.resizeHeight > 0) {
    iframeHeight.value = payload.resizeHeight
  }

  if (payload.signOut) {
    session = ''
    try {
      window.localStorage.removeItem(SESSION_KEY)
    } catch {
      // Ignore storage errors
    }
    mountIframe()
    return
  }

  if (typeof payload.error === 'string') {
    const err = payload.error
    if (
      (err.includes('Bad credentials') ||
        err.includes('Invalid state value') ||
        err.includes('State has expired')) &&
      session
    ) {
      session = ''
      try {
        window.localStorage.removeItem(SESSION_KEY)
      } catch {
        // Ignore storage errors
      }
      mountIframe()
      return
    }
  }

  // Re-sync theme once giscus React app is confirmed alive and listening
  if (hasPendingThemeSync && postThemeConfig(activeTheme.value)) {
    hasPendingThemeSync = false
  }

  clearRevealFallback()
  isRevealed.value = true
}

function disconnectObserver() {
  observer?.disconnect()
  observer = null
}

function setupObserver() {
  disconnectObserver()
  if (!showComment.value || shouldMount.value || !containerEl.value) return
  if (typeof IntersectionObserver === 'undefined') {
    shouldMount.value = true
    return
  }
  observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        shouldMount.value = true
        disconnectObserver()
      }
    },
    { rootMargin: '400px 0px' },
  )
  observer.observe(containerEl.value)
}

watch(activeTheme, (nextTheme) => {
  if (!shouldMount.value || !iframeSrc.value) return
  if (iframeReady) {
    postThemeConfig(nextTheme)
  } else {
    hasPendingThemeSync = true
  }
})

watch(
  [() => route.path, () => frontmatter.value.comment, () => page.value.isNotFound],
  async () => {
    clearRevealFallback()
    iframeReady = false
    iframeSrc.value = ''
    isRevealed.value = false
    if (!showComment.value) {
      shouldMount.value = false
      disconnectObserver()
      return
    }
    shouldMount.value = false
    await nextTick()
    setupObserver()
  },
)

watch(shouldMount, async (mounted) => {
  if (!mounted || !showComment.value) return
  await nextTick()
  mountIframe()
})

onMounted(async () => {
  const hasOAuthReturn = initSession()
  window.addEventListener('message', handleMessage)
  if (!showComment.value) return
  if (hasOAuthReturn) {
    shouldMount.value = true
  } else {
    await nextTick()
    setupObserver()
  }
})

onBeforeUnmount(() => {
  clearRevealFallback()
  disconnectObserver()
  if (typeof window !== 'undefined') {
    window.removeEventListener('message', handleMessage)
  }
})
</script>

<template>
  <div v-if="showComment" id="giscus" ref="containerEl" class="giscus cp-giscus">
    <iframe
      v-if="shouldMount && iframeSrc"
      :key="iframeKey"
      ref="iframeEl"
      class="cp-giscus__frame"
      :class="{ 'is-revealed': isRevealed }"
      title="Comments"
      scrolling="no"
      allow="clipboard-write"
      :src="iframeSrc"
      :style="{ height: `${iframeHeight}px` }"
      @load="onIframeLoad"
    />
  </div>
</template>

<style scoped>
.cp-giscus {
  margin-top: 40px;
  padding-top: 20px;
  border-top: 1px solid var(--vp-c-divider);
  min-height: 150px;
}

.cp-giscus__frame {
  display: block;
  width: 100%;
  min-height: 150px;
  border: 0;
  color-scheme: light dark;
  opacity: 0;
  transition: opacity 0.16s ease;
}

.cp-giscus__frame.is-revealed {
  opacity: 1;
}
</style>
