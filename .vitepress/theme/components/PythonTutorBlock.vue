<script lang="ts">
import tracesUrl from '../../data/pytutor-traces.json?url'
import type { TutorTraceMap } from '../../pytutor/types'

let cachedTraces: TutorTraceMap | null = null
let tracesPromise: Promise<TutorTraceMap> | null = null

function loadTutorTraces(): Promise<TutorTraceMap> {
  if (cachedTraces) return Promise.resolve(cachedTraces)
  if (!tracesPromise) {
    tracesPromise = fetch(tracesUrl)
      .then((res) => {
        if (!res.ok) throw new Error(`Failed to load traces: HTTP ${res.status}`)
        return res.json() as Promise<TutorTraceMap>
      })
      .then((map) => {
        cachedTraces = map
        return map
      })
      .catch(() => {
        const empty: TutorTraceMap = {}
        cachedTraces = empty
        return empty
      })
  }
  return tracesPromise
}
</script>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import '../pytutor.css'
import { buildPythonTutorUrl, buildPythonTutorViewUrl } from '../../markdown/pytutor-fence'
import {
  applyArrowHighlights,
  computeStageArrowGeometries,
  type ArrowGeometry,
  type ArrowSpec,
  type ComputedArrow,
} from '../../pytutor/arrows'
import type {
  PyToken,
  TutorFrame,
  TutorHeapObject,
  TutorStep,
  TutorTrace,
  TutorValue,
} from '../../pytutor/types'
import {
  formatFrameLabel,
  formatParentTag,
  formatPrimitive,
  getVisibleDiagramState,
  hashTutorCode,
  isTutorRef,
  tokenizePythonLine,
} from '../../pytutor/utils'

function clampStepIndex(step: number, totalSteps: number): number {
  if (totalSteps <= 0) return 0
  const safe = Number.isFinite(step) ? Math.floor(step) : 0
  return Math.min(Math.max(0, safe), totalSteps - 1)
}

const props = withDefaults(
  defineProps<{
    code: string
    step?: number
    height?: number
    cumulative?: boolean
  }>(),
  {
    step: 0,
    height: 420,
    cumulative: true,
  },
)

const traces = ref<TutorTraceMap | null>(cachedTraces)
const tracesLoaded = ref(cachedTraces !== null)
const stepIndex = ref(0)

const codeScrollEl = ref<HTMLElement | null>(null)
const diagramScrollEl = ref<HTMLElement | null>(null)
const stageEl = ref<HTMLElement | null>(null)

const hoveredSrc = ref<string | null>(null)
const hoveredObj = ref<string | null>(null)
const arrowGeometries = ref<ArrowGeometry[]>([])
const arrows = computed<ComputedArrow[]>(() =>
  applyArrowHighlights(arrowGeometries.value, isArrowHighlighted),
)

let resizeObserver: ResizeObserver | null = null
let pendingRaf: number | null = null

const codeHash = computed(() => hashTutorCode(props.code))
const trace = computed<TutorTrace | null>(() => {
  if (!traces.value) return null
  return traces.value[codeHash.value] ?? null
})

const totalSteps = computed(() => trace.value?.steps.length ?? 0)
const currentStep = computed<TutorStep | null>(() => {
  const steps = trace.value?.steps
  if (!steps || steps.length === 0) return null
  return steps[clampStepIndex(stepIndex.value, steps.length)] ?? null
})

const visibleState = computed(() => {
  if (!currentStep.value) return null
  return getVisibleDiagramState(currentStep.value, props.cumulative)
})

const codeLines = computed<PyToken[][]>(() => {
  const raw = trace.value?.code ?? props.code
  return raw.split('\n').map((line) => tokenizePythonLine(line))
})

const exceptionDisplayMessage = computed(() => {
  const exc = currentStep.value?.exception
  if (!exc) return ''
  const prefix = `${exc.type}: `
  return exc.message.startsWith(prefix) ? exc.message.slice(prefix.length) : exc.message
})

const stepPillText = computed(() => {
  if (totalSteps.value > 0) {
    return `${stepIndex.value + 1} / ${totalSteps.value}`
  }
  return tracesLoaded.value ? '无静态轨迹' : '加载中…'
})

const viewUrl = computed(() =>
  buildPythonTutorViewUrl({
    code: props.code,
    step: stepIndex.value,
    cumulative: props.cumulative,
  }),
)

const iframeUrl = computed(() =>
  buildPythonTutorUrl({
    code: props.code,
    step: props.step,
    cumulative: props.cumulative,
  }),
)

const showFallbackIframe = computed(() => tracesLoaded.value && !trace.value)

const arrowSpecs = computed<ArrowSpec[]>(() => {
  const state = visibleState.value
  if (!state) return []
  const specs: ArrowSpec[] = []

  for (const frame of state.frames) {
    for (const [name, val] of frame.locals) {
      if (isTutorRef(val)) {
        specs.push({
          srcKey: `frame-${frame.id}-${name}`,
          targetId: val.ref,
          fromHighlightedFrame: frame.highlighted,
          srcObjId: null,
        })
      }
    }
    if (frame.returnVal !== undefined && isTutorRef(frame.returnVal)) {
      specs.push({
        srcKey: `frame-${frame.id}-__return__`,
        targetId: frame.returnVal.ref,
        fromHighlightedFrame: frame.highlighted,
        srcObjId: null,
      })
    }
  }

  for (const col of state.columns) {
    for (const { id, obj } of col) {
      if (obj.type === 'list' || obj.type === 'tuple') {
        obj.items.forEach((item, idx) => {
          if (isTutorRef(item)) {
            specs.push({
              srcKey: `heap-${id}-${idx}`,
              targetId: item.ref,
              fromHighlightedFrame: false,
              srcObjId: id,
            })
          }
        })
      } else if (obj.type === 'dict') {
        obj.entries.forEach(([k, v], idx) => {
          if (isTutorRef(k)) {
            specs.push({
              srcKey: `heap-${id}-k${idx}`,
              targetId: k.ref,
              fromHighlightedFrame: false,
              srcObjId: id,
            })
          }
          if (isTutorRef(v)) {
            specs.push({
              srcKey: `heap-${id}-v${idx}`,
              targetId: v.ref,
              fromHighlightedFrame: false,
              srcObjId: id,
            })
          }
        })
      }
    }
  }

  return specs
})

const activeTargetObjIds = computed(() => {
  const set = new Set<string>()
  if (hoveredObj.value) set.add(hoveredObj.value)
  if (hoveredSrc.value) {
    const match = arrowSpecs.value.find((s) => s.srcKey === hoveredSrc.value)
    if (match) set.add(match.targetId)
  }
  if (hoveredObj.value) {
    for (const spec of arrowSpecs.value) {
      if (spec.srcObjId === hoveredObj.value) set.add(spec.targetId)
    }
  }
  return set
})

function isArrowHighlighted(spec: ArrowSpec): boolean {
  if (hoveredSrc.value && spec.srcKey === hoveredSrc.value) return true
  if (
    hoveredObj.value &&
    (spec.targetId === hoveredObj.value || spec.srcObjId === hoveredObj.value)
  ) {
    return true
  }
  return spec.fromHighlightedFrame
}

function isDotActive(srcKey: string, frame?: TutorFrame): boolean {
  if (hoveredSrc.value === srcKey) return true
  if (frame?.highlighted) return true
  if (hoveredObj.value) {
    const spec = arrowSpecs.value.find((s) => s.srcKey === srcKey)
    if (spec && (spec.targetId === hoveredObj.value || spec.srcObjId === hoveredObj.value)) {
      return true
    }
  }
  return false
}

function getPrimitiveDisplay(val: TutorValue): { text: string; className: string } | null {
  if (isTutorRef(val)) return null
  const formatted = formatPrimitive(val)
  const className =
    val === null ? 'pytutor-val pytutor-val--none' : `pytutor-val pytutor-val--${formatted.kind}`
  return { text: formatted.text, className }
}

function getParentLabel(parentId: number | null, isHeapFunc = false): string | null {
  if (isHeapFunc && (parentId === null || parentId <= 0)) return null
  return formatParentTag(parentId)
}

function getEmptySeqText(obj: TutorHeapObject): string {
  if (obj.type === 'list') return '[]'
  if (obj.type === 'tuple') return '()'
  if (obj.type === 'dict') return '{}'
  return ''
}

function computeArrows(): void {
  const stage = stageEl.value
  if (!stage) {
    arrowGeometries.value = []
    return
  }
  arrowGeometries.value = computeStageArrowGeometries(stage, arrowSpecs.value)
}

function scheduleArrowUpdate(): void {
  if (typeof window === 'undefined') return
  if (pendingRaf !== null) {
    window.cancelAnimationFrame(pendingRaf)
    pendingRaf = null
  }
  void nextTick().then(() => {
    pendingRaf = window.requestAnimationFrame(() => {
      pendingRaf = null
      computeArrows()
    })
  })
}

function scrollChildIntoContainer(
  container: HTMLElement | null,
  selector: string,
  margin: number,
): void {
  if (!container) return
  const target = container.querySelector<HTMLElement>(selector)
  if (!target) return

  const cRect = container.getBoundingClientRect()
  const tRect = target.getBoundingClientRect()
  const elTop = tRect.top - cRect.top + container.scrollTop
  const elBottom = elTop + tRect.height
  const viewTop = container.scrollTop
  const viewBottom = viewTop + container.clientHeight

  if (elTop < viewTop + margin) {
    container.scrollTop = Math.max(0, elTop - margin)
  } else if (elBottom > viewBottom - margin) {
    container.scrollTop = Math.min(elTop - margin, elBottom - container.clientHeight + margin)
  }
}

function goToStep(next: number): void {
  if (totalSteps.value <= 0) return
  const clamped = clampStepIndex(next, totalSteps.value)
  if (clamped === stepIndex.value) return
  stepIndex.value = clamped
  void nextTick().then(() => {
    scrollChildIntoContainer(
      codeScrollEl.value,
      '.pytutor-code-line--current, .pytutor-code-line--error',
      24,
    )
    scrollChildIntoContainer(diagramScrollEl.value, '.pytutor-frame-card--highlighted', 16)
  })
}

function onScrubberInput(event: Event): void {
  const target = event.target as HTMLInputElement
  goToStep(Number.parseInt(target.value, 10))
}

function onRootKeydown(event: KeyboardEvent): void {
  if (totalSteps.value <= 0) return
  const target = event.target
  if (target instanceof HTMLInputElement && target.type === 'range') {
    return
  }

  if (event.key === 'ArrowLeft') {
    event.preventDefault()
    goToStep(stepIndex.value - 1)
  } else if (event.key === 'ArrowRight') {
    event.preventDefault()
    goToStep(stepIndex.value + 1)
  } else if (event.key === 'Home') {
    event.preventDefault()
    goToStep(0)
  } else if (event.key === 'End') {
    event.preventDefault()
    goToStep(totalSteps.value - 1)
  }
}

watch(
  [trace, () => props.step],
  ([nextTrace, nextPropStep]) => {
    if (!nextTrace) return
    stepIndex.value = clampStepIndex(nextPropStep, nextTrace.steps.length)
  },
  { immediate: true },
)

watch([stepIndex, visibleState, trace], () => {
  scheduleArrowUpdate()
})

function attachResizeObserver(): void {
  if (typeof ResizeObserver === 'undefined') return
  resizeObserver?.disconnect()
  resizeObserver = new ResizeObserver(() => {
    scheduleArrowUpdate()
  })
  if (diagramScrollEl.value) resizeObserver.observe(diagramScrollEl.value)
  if (stageEl.value) resizeObserver.observe(stageEl.value)
}

watch(stageEl, () => {
  attachResizeObserver()
  scheduleArrowUpdate()
})

onMounted(() => {
  window.addEventListener('resize', scheduleArrowUpdate, { passive: true })
  attachResizeObserver()

  if (cachedTraces) {
    traces.value = cachedTraces
    tracesLoaded.value = true
    if (trace.value) {
      stepIndex.value = clampStepIndex(props.step, trace.value.steps.length)
    }
    scheduleArrowUpdate()
    return
  }

  void loadTutorTraces().then((loaded) => {
    traces.value = loaded
    tracesLoaded.value = true
    if (trace.value) {
      stepIndex.value = clampStepIndex(props.step, trace.value.steps.length)
    }
    scheduleArrowUpdate()
  })
})

onUnmounted(() => {
  if (typeof window !== 'undefined') {
    window.removeEventListener('resize', scheduleArrowUpdate)
    if (pendingRaf !== null) {
      window.cancelAnimationFrame(pendingRaf)
      pendingRaf = null
    }
  }
  resizeObserver?.disconnect()
  resizeObserver = null
})
</script>

<template>
  <div class="pytutor-block" tabindex="0" @keydown="onRootKeydown">
    <div class="pytutor-block__bar">
      <div class="pytutor-bar__left">
        <span class="pytutor-block__label">环境图</span>
        <span v-if="!cumulative" class="pytutor-mode-tag">仅活跃帧</span>
      </div>
      <a class="pytutor-block__open" :href="viewUrl" target="_blank" rel="noreferrer">
        Python Tutor ↗
      </a>
    </div>

    <iframe
      v-if="showFallbackIframe"
      loading="lazy"
      title="Python Tutor 可视化"
      width="100%"
      :height="height"
      frameborder="0"
      :src="iframeUrl"
    />

    <template v-else>
      <div class="pytutor-code-pane">
        <div ref="codeScrollEl" class="pytutor-code-scroll">
          <div class="pytutor-code-lines">
            <div
              v-for="(tokens, idx) in codeLines"
              :key="idx"
              class="pytutor-code-line"
              :class="{
                'pytutor-code-line--current':
                  currentStep && currentStep.line === idx + 1 && !currentStep.exception,
                'pytutor-code-line--error':
                  currentStep && currentStep.line === idx + 1 && Boolean(currentStep.exception),
                'pytutor-code-line--prev':
                  currentStep && currentStep.prevLine === idx + 1 && currentStep.line !== idx + 1,
              }"
            >
              <span class="pytutor-gutter" aria-hidden="true">
                <span class="pytutor-gutter__marker">
                  {{
                    currentStep && currentStep.line === idx + 1
                      ? '▸'
                      : currentStep && currentStep.prevLine === idx + 1
                        ? '·'
                        : ''
                  }}
                </span>
                <span class="pytutor-gutter__num">{{ idx + 1 }}</span>
              </span>
              <span class="pytutor-code-text">
                <template v-if="tokens.length === 0">&nbsp;</template>
                <template v-else>
                  <span
                    v-for="(tok, tIdx) in tokens"
                    :key="tIdx"
                    :class="`pytutor-tok--${tok.type}`"
                    >{{ tok.text }}</span
                  >
                </template>
              </span>
            </div>
          </div>
        </div>

        <div v-if="currentStep?.exception" class="pytutor-error-banner" role="status">
          <span class="pytutor-error-banner__badge">{{ currentStep.exception.type }}</span>
          <span>{{ exceptionDisplayMessage }}</span>
        </div>
      </div>

      <div class="pytutor-controls">
        <div class="pytutor-nav-group">
          <button
            type="button"
            class="pytutor-nav-btn"
            aria-label="第一步"
            title="第一步 (Home)"
            :disabled="totalSteps <= 1 || stepIndex <= 0"
            @click="goToStep(0)"
          >
            <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <rect x="2.5" y="3" width="1.6" height="10" rx="0.8" />
              <path
                d="M12.5 3.3a.6.6 0 0 0-.95-.49L5.5 7.51a.6.6 0 0 0 0 .98l6.05 4.7a.6.6 0 0 0 .95-.49V3.3Z"
              />
            </svg>
          </button>
          <button
            type="button"
            class="pytutor-nav-btn"
            aria-label="上一步"
            title="上一步 (←)"
            :disabled="totalSteps <= 1 || stepIndex <= 0"
            @click="goToStep(stepIndex - 1)"
          >
            <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <path
                d="M11 3.3a.6.6 0 0 0-.95-.49L4 7.51a.6.6 0 0 0 0 .98l6.05 4.7a.6.6 0 0 0 .95-.49V3.3Z"
              />
            </svg>
          </button>
          <button
            type="button"
            class="pytutor-nav-btn"
            aria-label="下一步"
            title="下一步 (→)"
            :disabled="totalSteps <= 1 || stepIndex >= totalSteps - 1"
            @click="goToStep(stepIndex + 1)"
          >
            <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <path
                d="M5 3.3a.6.6 0 0 1 .95-.49l6.05 4.7a.6.6 0 0 1 0 .98l-6.05 4.7A.6.6 0 0 1 5 12.7V3.3Z"
              />
            </svg>
          </button>
          <button
            type="button"
            class="pytutor-nav-btn"
            aria-label="最后一步"
            title="最后一步 (End)"
            :disabled="totalSteps <= 1 || stepIndex >= totalSteps - 1"
            @click="goToStep(totalSteps - 1)"
          >
            <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <path
                d="M3.5 3.3a.6.6 0 0 1 .95-.49l6.05 4.7a.6.6 0 0 1 0 .98l-6.05 4.7a.6.6 0 0 1-.95-.49V3.3Z"
              />
              <rect x="11.9" y="3" width="1.6" height="10" rx="0.8" />
            </svg>
          </button>
        </div>

        <input
          type="range"
          class="pytutor-scrubber"
          aria-label="执行步骤滑块"
          :min="0"
          :max="Math.max(0, totalSteps - 1)"
          :value="stepIndex"
          :disabled="totalSteps <= 1"
          @input="onScrubberInput"
        />

        <span class="pytutor-step-pill">{{ stepPillText }}</span>
      </div>

      <div ref="diagramScrollEl" class="pytutor-diagram">
        <div v-if="!tracesLoaded" class="pytutor-diagram__empty">加载中…</div>
        <div v-else-if="visibleState" ref="stageEl" class="pytutor-diagram__stage">
          <svg class="pytutor-arrows" aria-hidden="true">
            <path
              v-for="arrow in arrows"
              :key="arrow.key"
              :d="arrow.pathD"
              class="pytutor-arrow-path"
              :class="{ 'pytutor-arrow-path--highlighted': arrow.highlighted }"
            />
            <polygon
              v-for="arrow in arrows"
              :key="`${arrow.key}-head`"
              :points="arrow.headPoints"
              class="pytutor-arrow-head"
              :class="{ 'pytutor-arrow-head--highlighted': arrow.highlighted }"
            />
          </svg>

          <div class="pytutor-frames-col">
            <div class="pytutor-col-heading">环境帧</div>
            <div v-if="visibleState.frames.length === 0" class="pytutor-frame-card">
              <div class="pytutor-frame-card__header">
                <span class="pytutor-frame-card__title">Global</span>
              </div>
              <div class="pytutor-frame-card__body">
                <div class="pytutor-frame-card__empty">暂无绑定</div>
              </div>
            </div>
            <div
              v-for="frame in visibleState.frames"
              :key="frame.id"
              class="pytutor-frame-card"
              :class="{
                'pytutor-frame-card--highlighted': frame.highlighted,
                'pytutor-frame-card--returned': !frame.active,
              }"
            >
              <div class="pytutor-frame-card__header">
                <span class="pytutor-frame-card__title">{{ formatFrameLabel(frame) }}</span>
                <span v-if="getParentLabel(frame.parentId)" class="pytutor-parent-tag">
                  {{ getParentLabel(frame.parentId) }}
                </span>
              </div>
              <div class="pytutor-frame-card__body">
                <div
                  v-if="frame.locals.length === 0 && frame.returnVal === undefined"
                  class="pytutor-frame-card__empty"
                >
                  暂无绑定
                </div>
                <div v-for="[name, val] in frame.locals" :key="name" class="pytutor-binding">
                  <span class="pytutor-binding__name">{{ name }}</span>
                  <span class="pytutor-binding__val">
                    <span
                      v-if="isTutorRef(val)"
                      class="pytutor-ptr-dot"
                      :class="{
                        'pytutor-ptr-dot--active': isDotActive(`frame-${frame.id}-${name}`, frame),
                        'pytutor-ptr-dot--hovered': hoveredSrc === `frame-${frame.id}-${name}`,
                      }"
                      :data-pt-src="`frame-${frame.id}-${name}`"
                      :data-pt-target="val.ref"
                      @mouseenter="hoveredSrc = `frame-${frame.id}-${name}`"
                      @mouseleave="hoveredSrc = null"
                    />
                    <span v-else :class="getPrimitiveDisplay(val)?.className">
                      {{ getPrimitiveDisplay(val)?.text }}
                    </span>
                  </span>
                </div>
                <div
                  v-if="frame.returnVal !== undefined"
                  class="pytutor-binding pytutor-binding--return"
                >
                  <span class="pytutor-binding__name">返回值</span>
                  <span class="pytutor-binding__val">
                    <span
                      v-if="isTutorRef(frame.returnVal)"
                      class="pytutor-ptr-dot"
                      :class="{
                        'pytutor-ptr-dot--active': isDotActive(
                          `frame-${frame.id}-__return__`,
                          frame,
                        ),
                        'pytutor-ptr-dot--hovered': hoveredSrc === `frame-${frame.id}-__return__`,
                      }"
                      :data-pt-src="`frame-${frame.id}-__return__`"
                      :data-pt-target="frame.returnVal.ref"
                      @mouseenter="hoveredSrc = `frame-${frame.id}-__return__`"
                      @mouseleave="hoveredSrc = null"
                    />
                    <span v-else :class="getPrimitiveDisplay(frame.returnVal)?.className">
                      {{ getPrimitiveDisplay(frame.returnVal)?.text }}
                    </span>
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div v-if="visibleState.columns.length > 0" class="pytutor-objects-cols">
            <div
              v-for="(col, colIdx) in visibleState.columns"
              :key="colIdx"
              class="pytutor-objects-col"
            >
              <div class="pytutor-col-heading">{{ colIdx === 0 ? '对象' : '&nbsp;' }}</div>
              <div
                v-for="entry in col"
                :key="entry.id"
                :data-pt-obj="entry.id"
                class="pytutor-heap-card"
                :class="{
                  'pytutor-heap-card--highlighted': activeTargetObjIds.has(entry.id),
                }"
                @mouseenter="hoveredObj = entry.id"
                @mouseleave="hoveredObj = null"
              >
                <template v-if="entry.obj.type === 'function'">
                  <div class="pytutor-heap-card__head">
                    <span class="pytutor-type-pill">func</span>
                    <span
                      v-if="getParentLabel(entry.obj.parentId, true)"
                      class="pytutor-parent-tag"
                    >
                      {{ getParentLabel(entry.obj.parentId, true) }}
                    </span>
                  </div>
                  <div class="pytutor-fn-sig">
                    <span class="pytutor-fn-sig__name">{{ entry.obj.name }}</span
                    ><span class="pytutor-fn-sig__params">({{ entry.obj.params }})</span>
                  </div>
                </template>

                <template v-else-if="entry.obj.type === 'list' || entry.obj.type === 'tuple'">
                  <div class="pytutor-heap-card__head">
                    <span class="pytutor-type-pill">{{ entry.obj.type }}</span>
                  </div>
                  <div v-if="entry.obj.items.length === 0" class="pytutor-seq-empty">
                    {{ getEmptySeqText(entry.obj) }}
                  </div>
                  <div v-else class="pytutor-seq-cells">
                    <div
                      v-for="(item, itemIdx) in entry.obj.items"
                      :key="itemIdx"
                      class="pytutor-seq-cell"
                    >
                      <div class="pytutor-seq-cell__idx">{{ itemIdx }}</div>
                      <div class="pytutor-seq-cell__val">
                        <span
                          v-if="isTutorRef(item)"
                          class="pytutor-ptr-dot"
                          :class="{
                            'pytutor-ptr-dot--active': isDotActive(`heap-${entry.id}-${itemIdx}`),
                            'pytutor-ptr-dot--hovered':
                              hoveredSrc === `heap-${entry.id}-${itemIdx}`,
                          }"
                          :data-pt-src="`heap-${entry.id}-${itemIdx}`"
                          :data-pt-target="item.ref"
                          @mouseenter="hoveredSrc = `heap-${entry.id}-${itemIdx}`"
                          @mouseleave="hoveredSrc = null"
                        />
                        <span v-else :class="getPrimitiveDisplay(item)?.className">
                          {{ getPrimitiveDisplay(item)?.text }}
                        </span>
                      </div>
                    </div>
                  </div>
                </template>

                <template v-else-if="entry.obj.type === 'dict'">
                  <div class="pytutor-heap-card__head">
                    <span class="pytutor-type-pill">dict</span>
                  </div>
                  <div v-if="entry.obj.entries.length === 0" class="pytutor-seq-empty">{}</div>
                  <div v-else class="pytutor-dict-rows">
                    <div
                      v-for="([k, v], rowIdx) in entry.obj.entries"
                      :key="rowIdx"
                      class="pytutor-dict-row"
                    >
                      <div class="pytutor-dict-key">
                        <span
                          v-if="isTutorRef(k)"
                          class="pytutor-ptr-dot"
                          :class="{
                            'pytutor-ptr-dot--active': isDotActive(`heap-${entry.id}-k${rowIdx}`),
                            'pytutor-ptr-dot--hovered':
                              hoveredSrc === `heap-${entry.id}-k${rowIdx}`,
                          }"
                          :data-pt-src="`heap-${entry.id}-k${rowIdx}`"
                          :data-pt-target="k.ref"
                          @mouseenter="hoveredSrc = `heap-${entry.id}-k${rowIdx}`"
                          @mouseleave="hoveredSrc = null"
                        />
                        <span v-else :class="getPrimitiveDisplay(k)?.className">
                          {{ getPrimitiveDisplay(k)?.text }}
                        </span>
                      </div>
                      <div class="pytutor-dict-val">
                        <span
                          v-if="isTutorRef(v)"
                          class="pytutor-ptr-dot"
                          :class="{
                            'pytutor-ptr-dot--active': isDotActive(`heap-${entry.id}-v${rowIdx}`),
                            'pytutor-ptr-dot--hovered':
                              hoveredSrc === `heap-${entry.id}-v${rowIdx}`,
                          }"
                          :data-pt-src="`heap-${entry.id}-v${rowIdx}`"
                          :data-pt-target="v.ref"
                          @mouseenter="hoveredSrc = `heap-${entry.id}-v${rowIdx}`"
                          @mouseleave="hoveredSrc = null"
                        />
                        <span v-else :class="getPrimitiveDisplay(v)?.className">
                          {{ getPrimitiveDisplay(v)?.text }}
                        </span>
                      </div>
                    </div>
                  </div>
                </template>
              </div>
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>
