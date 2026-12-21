<script setup lang="ts">
import { nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vitepress'

const route = useRoute()

const visible = ref(false)
const noteLabel = ref('')
const noteHtml = ref('')
const targetHref = ref('')
const popoverStyle = ref<Record<string, string>>({})
const popoverEl = ref<HTMLElement | null>(null)
const activeTrigger = ref<HTMLAnchorElement | null>(null)

let openTimer: ReturnType<typeof setTimeout> | null = null
let closeTimer: ReturnType<typeof setTimeout> | null = null
let lastTouchTime = 0
let touchStartPos: { x: number; y: number } | null = null
let openedScrollY = 0

function isRecentTouch(): boolean {
  return Date.now() - lastTouchTime < 800
}

function clearTimers() {
  if (openTimer) {
    clearTimeout(openTimer)
    openTimer = null
  }
  if (closeTimer) {
    clearTimeout(closeTimer)
    closeTimer = null
  }
}

function hideImmediate() {
  clearTimers()
  visible.value = false
  activeTrigger.value = null
}

function scheduleHide(delay = 180) {
  clearTimers()
  closeTimer = setTimeout(() => {
    visible.value = false
    activeTrigger.value = null
  }, delay)
}

function extractFootnoteHtml(href: string): string | null {
  const id = href.slice(1)
  if (!id) return null
  const el = document.getElementById(id)
  if (!el) return null
  const clone = el.cloneNode(true) as HTMLElement
  for (const backref of clone.querySelectorAll('.footnote-backref')) {
    backref.remove()
  }
  return clone.innerHTML.trim()
}

async function positionPopover(trigger: HTMLElement) {
  await nextTick()
  const el = popoverEl.value
  if (!el) return

  const vw = window.innerWidth
  const vh = window.innerHeight
  const pad = 12
  const gap = 8

  const rect = trigger.getBoundingClientRect()
  const popRect = el.getBoundingClientRect()

  const centerX = rect.left + rect.width / 2
  const left = Math.min(Math.max(pad, centerX - popRect.width / 2), vw - popRect.width - pad)

  const spaceBelow = vh - rect.bottom - gap - pad
  const spaceAbove = rect.top - gap - pad
  const placeBelow = spaceBelow >= popRect.height || spaceBelow >= spaceAbove

  const top = placeBelow
    ? Math.min(rect.bottom + gap, vh - popRect.height - pad)
    : Math.max(pad, rect.top - popRect.height - gap)

  popoverStyle.value = {
    left: `${Math.round(left)}px`,
    top: `${Math.round(top)}px`,
  }
}

async function showForTrigger(trigger: HTMLAnchorElement) {
  const href = trigger.getAttribute('href')
  if (!href || !href.startsWith('#fn')) return
  const html = extractFootnoteHtml(href)
  if (!html) return

  const rawText = (trigger.textContent || '').replace(/[[\]]/g, '').trim()
  noteLabel.value = rawText ? `注 ${rawText}` : '脚注'
  noteHtml.value = html
  targetHref.value = href
  activeTrigger.value = trigger
  openedScrollY = window.scrollY
  visible.value = true
  await positionPopover(trigger)
}

function findFootnoteTrigger(target: EventTarget | null): HTMLAnchorElement | null {
  if (!(target instanceof Element)) return null
  return target.closest('.vp-doc .footnote-ref a[href^="#fn"]') as HTMLAnchorElement | null
}

function onTouchStart(e: TouchEvent) {
  lastTouchTime = Date.now()
  const t = e.touches[0]
  touchStartPos = t ? { x: t.clientX, y: t.clientY } : null
}

function onTouchEnd(e: TouchEvent) {
  lastTouchTime = Date.now()
  const trigger = findFootnoteTrigger(e.target)
  if (!trigger) {
    touchStartPos = null
    return
  }
  const t = e.changedTouches[0]
  if (touchStartPos && t) {
    const moved =
      Math.abs(t.clientX - touchStartPos.x) > 10 || Math.abs(t.clientY - touchStartPos.y) > 10
    touchStartPos = null
    if (moved) return
  }
  // Prevent synthetic click so VitePress's window capture router does not jump to footer
  e.preventDefault()
  if (visible.value && activeTrigger.value === trigger) {
    hideImmediate()
  } else {
    void showForTrigger(trigger)
  }
}

function onPointerDown(e: PointerEvent) {
  if (e.pointerType === 'touch' || e.pointerType === 'pen') {
    lastTouchTime = Date.now()
  }
  if (!visible.value) return
  const target = e.target as Node | null
  if (target && (popoverEl.value?.contains(target) || activeTrigger.value?.contains(target))) {
    return
  }
  hideImmediate()
}

function onMouseOver(e: MouseEvent) {
  if (isRecentTouch()) return
  const trigger = findFootnoteTrigger(e.target)
  if (!trigger) return
  clearTimers()
  if (visible.value && activeTrigger.value === trigger) return
  openTimer = setTimeout(() => {
    void showForTrigger(trigger)
  }, 110)
}

function onMouseOut(e: MouseEvent) {
  if (isRecentTouch()) return
  const trigger = findFootnoteTrigger(e.target)
  if (!trigger) return
  const related = e.relatedTarget as Node | null
  if (related && (trigger.contains(related) || popoverEl.value?.contains(related))) {
    return
  }
  scheduleHide(180)
}

function onClick(e: MouseEvent) {
  const trigger = findFootnoteTrigger(e.target)
  if (!trigger) return
  const coarsePointer = window.matchMedia('(hover: none), (pointer: coarse)').matches
  if (isRecentTouch() || coarsePointer) {
    e.preventDefault()
    e.stopPropagation()
    if (visible.value && activeTrigger.value === trigger) {
      hideImmediate()
    } else {
      void showForTrigger(trigger)
    }
  } else {
    // Desktop click: allow default anchor jump to bottom footnote and close popover
    hideImmediate()
  }
}

function onFocusIn(e: FocusEvent) {
  if (isRecentTouch()) return
  const trigger = findFootnoteTrigger(e.target)
  if (!trigger) return
  clearTimers()
  if (visible.value && activeTrigger.value === trigger) return
  void showForTrigger(trigger)
}

function onFocusOut(e: FocusEvent) {
  if (!visible.value) return
  const related = e.relatedTarget as Node | null
  if (related && (popoverEl.value?.contains(related) || activeTrigger.value?.contains(related))) {
    return
  }
  scheduleHide(120)
}

function onKeyDown(e: KeyboardEvent) {
  if (e.key === 'Escape' && visible.value) {
    hideImmediate()
  }
}

function onScroll() {
  if (!visible.value) return
  if (Math.abs(window.scrollY - openedScrollY) > 72) {
    hideImmediate()
  } else if (activeTrigger.value) {
    void positionPopover(activeTrigger.value)
  }
}

function onResize() {
  if (visible.value && activeTrigger.value) {
    void positionPopover(activeTrigger.value)
  }
}

function onPopoverEnter() {
  clearTimers()
}

function onPopoverLeave(e: MouseEvent) {
  if (isRecentTouch()) return
  const related = e.relatedTarget as Node | null
  if (related && activeTrigger.value?.contains(related)) return
  scheduleHide(180)
}

function jumpToFooter() {
  const href = targetHref.value
  hideImmediate()
  if (!href) return
  const el = document.getElementById(href.slice(1))
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    history.replaceState(null, '', href)
  }
}

watch(
  () => route.path,
  () => {
    hideImmediate()
  },
)

onMounted(() => {
  document.addEventListener('touchstart', onTouchStart, { capture: true, passive: true })
  document.addEventListener('touchend', onTouchEnd, { capture: true, passive: false })
  document.addEventListener('pointerdown', onPointerDown, true)
  document.addEventListener('mouseover', onMouseOver)
  document.addEventListener('mouseout', onMouseOut)
  document.addEventListener('focusin', onFocusIn)
  document.addEventListener('focusout', onFocusOut)
  document.addEventListener('click', onClick, true)
  document.addEventListener('keydown', onKeyDown)
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', onResize, { passive: true })
})

onUnmounted(() => {
  clearTimers()
  document.removeEventListener('touchstart', onTouchStart, true)
  document.removeEventListener('touchend', onTouchEnd, true)
  document.removeEventListener('pointerdown', onPointerDown, true)
  document.removeEventListener('mouseover', onMouseOver)
  document.removeEventListener('mouseout', onMouseOut)
  document.removeEventListener('focusin', onFocusIn)
  document.removeEventListener('focusout', onFocusOut)
  document.removeEventListener('click', onClick, true)
  document.removeEventListener('keydown', onKeyDown)
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('resize', onResize)
})
</script>

<template>
  <Teleport to="body">
    <Transition name="cp-fn-fade">
      <div
        v-if="visible"
        ref="popoverEl"
        class="cp-fn-popover"
        role="tooltip"
        :style="popoverStyle"
        @mouseenter="onPopoverEnter"
        @mouseleave="onPopoverLeave"
      >
        <div class="cp-fn-popover__head">
          <span class="cp-fn-popover__label">{{ noteLabel }}</span>
          <a class="cp-fn-popover__jump" :href="targetHref" @click.prevent="jumpToFooter">
            文末 ↓
          </a>
        </div>
        <div class="cp-fn-popover__body" v-html="noteHtml" />
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.cp-fn-popover {
  position: fixed;
  z-index: 60;
  width: max-content;
  max-width: min(420px, calc(100vw - 24px));
  border: 1px solid var(--vp-c-border);
  border-radius: 10px;
  background: var(--vp-c-bg);
  color: var(--vp-c-text-1);
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.1);
  overflow: hidden;
  font-size: 13.5px;
  line-height: 1.65;
}

.dark .cp-fn-popover {
  background: #1b1b1f;
  border-color: rgba(255, 255, 255, 0.14);
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.56);
}

.dark .cp-fn-popover__head {
  background: #232328;
}

.cp-fn-popover__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 6px 12px;
  border-bottom: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg-soft);
  font-size: 12px;
}

.cp-fn-popover__label {
  color: var(--vp-c-text-2);
  font-weight: 500;
}

.cp-fn-popover__jump {
  border-radius: 4px;
  color: var(--vp-c-text-3);
  text-decoration: none;
  font-weight: 500;
  transition: color 0.15s ease;
}

.cp-fn-popover__jump:hover {
  color: var(--vp-c-brand-1);
}

.cp-fn-popover__jump:focus-visible {
  outline: var(--cp-focus-ring);
  outline-offset: 2px;
}

.cp-fn-popover__body {
  padding: 10px 12px;
  color: var(--vp-c-text-2);
  max-height: 45vh;
  overflow-y: auto;
  overflow-wrap: break-word;
}

.cp-fn-popover__body :deep(p) {
  margin: 0;
}

.cp-fn-popover__body :deep(p + p) {
  margin-top: 6px;
}

.cp-fn-popover__body :deep(code) {
  padding: 0.1em 0.34em;
  border: 1px solid color-mix(in srgb, var(--vp-c-divider) 90%, transparent);
  border-radius: 4px;
  background: var(--vp-code-bg);
  color: var(--vp-code-color);
  font-family: var(--vp-font-family-mono);
  font-size: 0.85em;
}

.cp-fn-popover__body :deep(a) {
  color: var(--vp-c-brand-1);
  text-decoration: underline;
  text-underline-offset: 3px;
  text-decoration-thickness: 1px;
}

.cp-fn-fade-enter-active,
.cp-fn-fade-leave-active {
  transition:
    opacity 0.14s ease,
    transform 0.14s ease;
}

.cp-fn-fade-enter-from,
.cp-fn-fade-leave-to {
  opacity: 0;
  transform: translateY(3px);
}
</style>
