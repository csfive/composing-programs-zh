<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import '../scheme.css'
import { EditorView, keymap } from '@codemirror/view'
import { EditorState, Compartment } from '@codemirror/state'
import { defaultKeymap } from '@codemirror/commands'
import {
  bracketMatching,
  HighlightStyle,
  StreamLanguage,
  syntaxHighlighting,
} from '@codemirror/language'
import { tags } from '@lezer/highlight'
import { scheme } from '@codemirror/legacy-modes/mode/scheme'
import { useSchemePageSession } from '../composables/useSchemePageSession'
import type { SchemeBlockHandle } from '../../scheme/session'

const props = defineProps<{
  index: number
  code: string
}>()

const session = useSchemePageSession()

const editorHost = ref<HTMLElement | null>(null)
const source = ref(props.code)
const output = ref('')
const outputError = ref(false)
const running = ref(false)
const focused = ref(false)
const modified = computed(() => source.value !== props.code)
const runShortcutHint = ref('Ctrl+Enter')

let view: EditorView | null = null
let lastEvaluatedSource = props.code
const readOnly = new Compartment()

const highlightStyle = HighlightStyle.define([
  { tag: tags.comment, color: 'var(--cp-code-comment)' },
  { tag: tags.string, color: 'var(--cp-code-string)' },
  { tag: [tags.keyword, tags.standard(tags.variableName)], color: 'var(--cp-code-keyword)' },
  { tag: [tags.number, tags.bool, tags.null], color: 'var(--cp-code-number)' },
  { tag: tags.atom, color: 'var(--cp-code-atom)' },
  { tag: [tags.special(tags.string), tags.literal], color: 'var(--cp-code-symbol)' },
  { tag: [tags.bracket, tags.paren, tags.separator], color: 'var(--cp-code-bracket)' },
  {
    tag: [tags.propertyName, tags.definition(tags.variableName), tags.variableName],
    color: 'var(--cp-code-fg)',
  },
])

const getSource = () => view?.state.doc.toString() ?? source.value
const setOutput = (text: string, isError = false) => {
  output.value = text
  outputError.value = isError
}
const setRunning = (value: boolean) => {
  running.value = value
}
const setEditable = (editable: boolean) => {
  view?.dispatch({ effects: readOnly.reconfigure(EditorState.readOnly.of(!editable)) })
}

const runNow = () => {
  const current = getSource()
  source.value = current
  lastEvaluatedSource = current
  void session.rerun()
}

const resetCode = () => {
  source.value = props.code
  lastEvaluatedSource = props.code
  if (view) {
    view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: props.code } })
  }
  void session.rerun()
}

const handle: SchemeBlockHandle = { index: props.index, getSource, setOutput, setRunning }

const editorExtensions = () => [
  keymap.of([
    {
      key: 'Mod-Enter',
      run: () => {
        runNow()
        return true
      },
    },
    ...defaultKeymap,
  ]),
  syntaxHighlighting(highlightStyle, { fallback: true }),
  bracketMatching(),
  StreamLanguage.define(scheme),
  readOnly.of(EditorState.readOnly.of(true)),
  EditorView.lineWrapping,
  EditorView.updateListener.of((update) => {
    if (update.docChanged) {
      source.value = update.state.doc.toString()
    }
  }),
  EditorView.theme({
    '&': { caretColor: 'var(--vp-c-text-1)' },
    '&.cm-focused .cm-cursor, .cm-cursor': {
      borderLeft: '2px solid var(--vp-c-text-1)',
      opacity: 1,
      display: 'block',
    },
    '.cm-selectionBackground, .cm-content ::selection': {
      backgroundColor: 'color-mix(in srgb, var(--vp-c-brand-1) 28%, transparent)',
    },
  }),
  EditorView.domEventHandlers({
    focus: () => {
      focused.value = true
      setEditable(true)
    },
    blur: () => {
      focused.value = false
      setEditable(false)
      const current = getSource()
      if (current !== lastEvaluatedSource) {
        lastEvaluatedSource = current
        void session.rerun()
      }
    },
  }),
]

watch(
  () => props.code,
  (value) => {
    source.value = value
    lastEvaluatedSource = value
    view?.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: value } })
  },
)

onMounted(() => {
  if (typeof navigator !== 'undefined') {
    const platform =
      (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData
        ?.platform ||
      navigator.userAgent ||
      ''
    if (/mac|iphone|ipod|ipad/i.test(platform)) {
      runShortcutHint.value = '⌘↵'
    }
  }

  if (!editorHost.value) return

  view = new EditorView({
    state: EditorState.create({ doc: source.value, extensions: editorExtensions() }),
    parent: editorHost.value,
  })

  session.register(handle)
  session.scheduleBootstrap()
})

onUnmounted(() => {
  session.unregister(handle)
  view?.destroy()
  view = null
})
</script>

<template>
  <div
    class="scheme-run-block"
    :class="{
      'scheme-run-block--running': running,
      'scheme-run-block--focused': focused,
      'scheme-run-block--modified': modified,
    }"
  >
    <div ref="editorHost" class="scheme-run-block__editor" />
    <div class="scheme-run-block__bar">
      <div class="scheme-run-block__result">
        <template v-if="output || running">
          <span
            class="scheme-run-block__prompt"
            :class="{ 'scheme-run-block__prompt--error': outputError }"
            aria-hidden="true"
            >⇒</span
          >
          <pre
            class="scheme-run-block__output"
            :class="{ 'scheme-run-block__output--error': outputError }"
            >{{ running && !output ? '…' : output }}</pre>
        </template>
        <span v-else class="scheme-run-block__idle">scheme</span>
      </div>
      <div class="scheme-run-block__actions">
        <button
          v-if="modified"
          type="button"
          class="scheme-run-block__btn"
          aria-label="重置代码"
          title="恢复初始代码"
          @mousedown.prevent
          @click="resetCode"
        >
          <svg
            width="13.5"
            height="13.5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.9"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
            <path d="M3 3v5h5" />
          </svg>
        </button>
        <button
          type="button"
          class="scheme-run-block__btn scheme-run-block__btn--run"
          aria-label="运行代码"
          :title="`运行 (${runShortcutHint})`"
          :disabled="running"
          @mousedown.prevent
          @click="runNow"
        >
          <svg width="13" height="13" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
            <path
              d="M4.5 3.25a.75.75 0 0 1 1.14-.64l7.25 4.75a.75.75 0 0 1 0 1.28l-7.25 4.75A.75.75 0 0 1 4.5 12.75v-9.5Z"
            />
          </svg>
        </button>
      </div>
    </div>
  </div>
</template>
