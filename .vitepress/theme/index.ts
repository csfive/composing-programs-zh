import { useData, useRoute, type Theme } from 'vitepress'
import giscusTalk from 'vitepress-plugin-comment-with-giscus'
import DefaultTheme from 'vitepress/theme'
import { h } from 'vue'
import {
  NolebaseEnhancedReadabilitiesMenu,
  NolebaseEnhancedReadabilitiesScreenMenu,
} from '@nolebase/vitepress-plugin-enhanced-readabilities/client'
import '@nolebase/vitepress-plugin-enhanced-readabilities/client/style.css'
import './styles.css'
import './scheme.css'
import PythonTutorBlock from './components/PythonTutorBlock.vue'
import SchemeRunBlock from './components/SchemeRunBlock.vue'
import SourceLink from './components/SourceLink.vue'

const theme: Theme = {
  extends: DefaultTheme,
  Layout: () => {
    return h(DefaultTheme.Layout, null, {
      'doc-before': () => h(SourceLink),
      'nav-bar-content-after': () => h(NolebaseEnhancedReadabilitiesMenu),
      'nav-screen-content-after': () => h(NolebaseEnhancedReadabilitiesScreenMenu),
    })
  },
  enhanceApp(ctx) {
    DefaultTheme.enhanceApp?.(ctx)
    ctx.app.component('PythonTutorBlock', PythonTutorBlock)
    ctx.app.component('SchemeRunBlock', SchemeRunBlock)
  },
  setup() {
    const { frontmatter } = useData()
    const route = useRoute()
    giscusTalk(
      {
        repo: 'csfive/composing-programs-zh',
        repoId: 'R_kgDOI7ryQw',
        category: 'Announcements',
        categoryId: 'DIC_kwDOI7ryQ84CWSPL',
        mapping: 'title',
        strict: '1',
      },
      {
        frontmatter,
        route,
      },
    )
  },
}

export default theme
