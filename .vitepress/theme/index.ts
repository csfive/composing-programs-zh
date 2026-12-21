import { useData, useRoute, type Theme } from 'vitepress'
import giscusTalk from 'vitepress-plugin-comment-with-giscus'
import DefaultTheme from 'vitepress/theme-without-fonts'
import { defineAsyncComponent, h, onScopeDispose, watch } from 'vue'
import '@fontsource-variable/jetbrains-mono'
import './fonts/misans/fonts.css'
import './fonts/alimama-fangyuanti/result.css'
import './styles.css'
import ContinueReading from './components/ContinueReading.vue'
import FootnotePopover from './components/FootnotePopover.vue'
import NavActions from './components/NavActions.vue'
import SourceLink from './components/SourceLink.vue'
import VideoEmbed from './components/VideoEmbed.vue'
import { useReadingHistory } from './composables/useReadingHistory'

const GleamTourReader = defineAsyncComponent(() => import('./components/GleamTourReader.vue'))
const PythonTutorBlock = defineAsyncComponent(() => import('./components/PythonTutorBlock.vue'))
const SchemeRunBlock = defineAsyncComponent(() => import('./components/SchemeRunBlock.vue'))

const GISCUS_HOST = 'https://composingprograms.csfive.org'

function is3edPath(path: string): boolean {
  return /^\/3ed(\/|$)/.test(path)
}

function getGiscusThemes(ed3: boolean) {
  const prefix = ed3 ? 'giscus-3ed' : 'giscus'
  return {
    lightTheme: `${GISCUS_HOST}/${prefix}-light.css`,
    darkTheme: `${GISCUS_HOST}/${prefix}-dark.css`,
  }
}

const theme: Theme = {
  extends: DefaultTheme,
  Layout: () => {
    return h(DefaultTheme.Layout, null, {
      'doc-before': () => h('div', { class: 'cp-doc-top' }, [h(SourceLink), h(ContinueReading)]),
      'doc-after': () => h(FootnotePopover),
      'nav-bar-content-after': () => h(NavActions),
    })
  },
  enhanceApp(ctx) {
    DefaultTheme.enhanceApp?.(ctx)
    ctx.app.component('GleamTourReader', GleamTourReader)
    ctx.app.component('PythonTutorBlock', PythonTutorBlock)
    ctx.app.component('SchemeRunBlock', SchemeRunBlock)
    ctx.app.component('VideoEmbed', VideoEmbed)
  },
  setup() {
    const { frontmatter, isDark, page } = useData()
    const route = useRoute()
    const { recordVisit } = useReadingHistory()

    const giscusConfig = {
      repo: 'csfive/composing-programs-zh' as const,
      repoId: 'R_kgDOI7ryQw',
      category: 'Announcements',
      categoryId: 'DIC_kwDOI7ryQ84CWSPL',
      mapping: 'title' as const,
      strict: '1' as const,
      ...getGiscusThemes(is3edPath(route.path)),
    }

    const syncGiscusTheme = () => {
      if (typeof document === 'undefined') return
      const ed3 = is3edPath(route.path)
      const themes = getGiscusThemes(ed3)
      giscusConfig.lightTheme = themes.lightTheme
      giscusConfig.darkTheme = themes.darkTheme
      const activeTheme = isDark.value ? themes.darkTheme : themes.lightTheme
      const widget = document.getElementById('comment')
      if (widget && widget.getAttribute('theme') !== activeTheme) {
        widget.setAttribute('theme', activeTheme)
      }
    }

    let giscusRaf: number | null = null

    const scheduleGiscusSync = () => {
      if (typeof window === 'undefined') return
      if (giscusRaf !== null) {
        window.cancelAnimationFrame(giscusRaf)
      }
      giscusRaf = window.requestAnimationFrame(() => {
        giscusRaf = null
        syncGiscusTheme()
      })
    }

    if (typeof document !== 'undefined') {
      watch(
        [() => route.path, () => page.value.title, () => page.value.isNotFound],
        ([path, title, isNotFound]) => {
          const ed3 = is3edPath(path)
          if (ed3) {
            document.documentElement.dataset.edition = '3ed'
          } else {
            delete document.documentElement.dataset.edition
          }
          if (isNotFound) {
            document.documentElement.dataset.notFound = 'true'
          } else {
            delete document.documentElement.dataset.notFound
          }
          syncGiscusTheme()
          if (!isNotFound) {
            recordVisit(path, title)
          }
        },
        { immediate: true },
      )
    }

    giscusTalk(giscusConfig, { frontmatter, route })

    if (typeof document !== 'undefined') {
      // Override giscusTalk's static light/dark closure after dark-mode toggles on 3ed pages
      watch([isDark, () => route.path], () => {
        syncGiscusTheme()
        scheduleGiscusSync()
      })

      onScopeDispose(() => {
        if (giscusRaf !== null) {
          window.cancelAnimationFrame(giscusRaf)
          giscusRaf = null
        }
      })
    }
  },
}

export default theme
