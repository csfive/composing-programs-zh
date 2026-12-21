import { useData, useRoute, type Theme } from 'vitepress'
import DefaultTheme from 'vitepress/theme-without-fonts'
import { defineAsyncComponent, h, watch } from 'vue'
import './fonts/misans/fonts.css'
import './fonts/alimama-fangyuanti/result.css'
import './styles.css'
import ContinueReading from './components/ContinueReading.vue'
import FootnotePopover from './components/FootnotePopover.vue'
import GiscusComment from './components/GiscusComment.vue'
import NavActions from './components/NavActions.vue'
import VideoEmbed from './components/VideoEmbed.vue'
import { useReadingHistory } from './composables/useReadingHistory'

const GleamTourReader = defineAsyncComponent(() => import('./components/GleamTourReader.vue'))
const PythonTutorBlock = defineAsyncComponent(() => import('./components/PythonTutorBlock.vue'))
const SchemeRunBlock = defineAsyncComponent(() => import('./components/SchemeRunBlock.vue'))

function is3edPath(path: string): boolean {
  return /^\/3ed(\/|$)/.test(path)
}

const theme: Theme = {
  extends: DefaultTheme,
  Layout: () => {
    return h(DefaultTheme.Layout, null, {
      'doc-before': () => h(ContinueReading),
      'doc-after': () => [h(GiscusComment), h(FootnotePopover)],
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
    const { page } = useData()
    const route = useRoute()
    const { recordVisit } = useReadingHistory()

    if (typeof document !== 'undefined') {
      watch(
        [() => route.path, () => page.value.title, () => page.value.isNotFound],
        ([path, title, isNotFound]) => {
          if (is3edPath(path)) {
            document.documentElement.dataset.edition = '3ed'
          } else {
            delete document.documentElement.dataset.edition
          }
          if (!isNotFound) {
            recordVisit(path, title)
          }
        },
        { immediate: true },
      )
    }
  },
}

export default theme
