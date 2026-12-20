import { useData, useRoute, type Theme } from 'vitepress'
import giscusTalk from 'vitepress-plugin-comment-with-giscus'
import DefaultTheme from 'vitepress/theme-without-fonts'
import { h, watch } from 'vue'
import '@fontsource-variable/jetbrains-mono'
import './fonts/misans/fonts.css'
import './fonts/alimama-fangyuanti/result.css'
import './styles.css'
import './scheme.css'
import './pytutor.css'
import FootnotePopover from './components/FootnotePopover.vue'
import NavActions from './components/NavActions.vue'
import PythonTutorBlock from './components/PythonTutorBlock.vue'
import SchemeRunBlock from './components/SchemeRunBlock.vue'
import SourceLink from './components/SourceLink.vue'
import VideoEmbed from './components/VideoEmbed.vue'

const theme: Theme = {
  extends: DefaultTheme,
  Layout: () => {
    return h(DefaultTheme.Layout, null, {
      'doc-before': () => h(SourceLink),
      'doc-after': () => h(FootnotePopover),
      'nav-bar-content-after': () => h(NavActions),
    })
  },
  enhanceApp(ctx) {
    DefaultTheme.enhanceApp?.(ctx)
    ctx.app.component('PythonTutorBlock', PythonTutorBlock)
    ctx.app.component('SchemeRunBlock', SchemeRunBlock)
    ctx.app.component('VideoEmbed', VideoEmbed)
  },
  setup() {
    const { frontmatter } = useData()
    const route = useRoute()

    if (typeof document !== 'undefined') {
      watch(
        () => route.path,
        (path) => {
          if (/^\/3ed(\/|$)/.test(path)) {
            document.documentElement.dataset.edition = '3ed'
          } else {
            delete document.documentElement.dataset.edition
          }
        },
        { immediate: true },
      )
    }

    giscusTalk(
      {
        repo: 'csfive/composing-programs-zh',
        repoId: 'R_kgDOI7ryQw',
        category: 'Announcements',
        categoryId: 'DIC_kwDOI7ryQ84CWSPL',
        mapping: 'title',
        strict: '1',
        lightTheme: 'https://composingprograms.csfive.org/giscus-light.css',
        darkTheme: 'https://composingprograms.csfive.org/giscus-dark.css',
      },
      {
        frontmatter,
        route,
      },
    )
  },
}

export default theme
