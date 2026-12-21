<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, useId, watch } from 'vue'
import { flattenGleamTrack, GLEAM_TOUR_TRACKS, type GleamTourTrackId } from '../../data/gleam-tour'

const props = defineProps<{
  track: GleamTourTrackId
}>()

const drawerId = `cp-gleam-tour-drawer-${useId()}`
const catalogOpen = ref(false)
const currentIndex = ref(0)
const isLoading = ref(true)

const trackData = computed(() => GLEAM_TOUR_TRACKS[props.track])
const flatLessons = computed(() => flattenGleamTrack(props.track))
const currentLesson = computed(() => flatLessons.value[currentIndex.value] ?? flatLessons.value[0])

const groupStartIndices = computed(() => {
  const starts: number[] = []
  let offset = 0
  for (const group of trackData.value.groups) {
    starts.push(offset)
    offset += group.lessons.length
  }
  return starts
})

function syncFromHash(): void {
  if (typeof window === 'undefined') return
  const raw = window.location.hash.replace(/^#/, '')
  if (!raw) return
  const anchor = decodeURIComponent(raw)
  const found = flatLessons.value.findIndex((item) => item.anchor === anchor)
  if (found !== -1 && found !== currentIndex.value) {
    currentIndex.value = found
    isLoading.value = true
  }
}

function selectLesson(index: number, updateHash = true): void {
  const total = flatLessons.value.length
  if (total === 0) return
  const next = Math.min(Math.max(0, index), total - 1)
  if (next !== currentIndex.value) {
    currentIndex.value = next
    isLoading.value = true
  }
  catalogOpen.value = false

  if (updateHash && typeof window !== 'undefined') {
    const target = flatLessons.value[next]
    if (target) {
      const nextHash = `#${target.anchor}`
      if (window.location.hash !== nextHash) {
        window.history.replaceState(null, '', nextHash)
      }
    }
  }
}

function onKeyDown(event: KeyboardEvent): void {
  if (event.key === 'Escape' && catalogOpen.value) {
    catalogOpen.value = false
  }
}

watch(
  () => props.track,
  () => {
    currentIndex.value = 0
    catalogOpen.value = false
    isLoading.value = true
    syncFromHash()
  },
)

onMounted(() => {
  syncFromHash()
  window.addEventListener('hashchange', syncFromHash)
  window.addEventListener('keydown', onKeyDown)
})

onUnmounted(() => {
  if (typeof window !== 'undefined') {
    window.removeEventListener('hashchange', syncFromHash)
    window.removeEventListener('keydown', onKeyDown)
  }
})
</script>

<template>
  <div class="cp-gleam-tour" :class="{ 'is-catalog-open': catalogOpen }">
    <div class="cp-gleam-tour__bar">
      <button
        type="button"
        class="cp-gleam-tour__picker"
        :aria-expanded="catalogOpen"
        :aria-controls="drawerId"
        @click="catalogOpen = !catalogOpen"
      >
        <svg
          class="cp-gleam-tour__menu-icon"
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M4 6h16M4 12h16M4 18h10" />
        </svg>
        <span class="cp-gleam-tour__picker-group">{{ currentLesson.groupTitle }}</span>
        <span class="cp-gleam-tour__picker-sep" aria-hidden="true">/</span>
        <span class="cp-gleam-tour__picker-title">{{ currentLesson.title }}</span>
        <svg
          class="cp-gleam-tour__chevron"
          width="13"
          height="13"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M4 6l4 4 4-4" />
        </svg>
      </button>

      <div class="cp-gleam-tour__right">
        <div class="cp-gleam-tour__nav">
          <button
            type="button"
            class="cp-gleam-tour__nav-btn"
            aria-label="上一节"
            title="上一节"
            :disabled="currentIndex <= 0"
            @click="selectLesson(currentIndex - 1)"
          >
            <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <path
                d="M11 3.3a.6.6 0 0 0-.95-.49L4 7.51a.6.6 0 0 0 0 .98l6.05 4.7a.6.6 0 0 0 .95-.49V3.3Z"
              />
            </svg>
          </button>
          <button
            type="button"
            class="cp-gleam-tour__nav-btn"
            aria-label="下一节"
            title="下一节"
            :disabled="currentIndex >= flatLessons.length - 1"
            @click="selectLesson(currentIndex + 1)"
          >
            <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <path
                d="M5 3.3a.6.6 0 0 1 .95-.49l6.05 4.7a.6.6 0 0 1 0 .98l-6.05 4.7A.6.6 0 0 1 5 12.7V3.3Z"
              />
            </svg>
          </button>
        </div>

        <span class="cp-gleam-tour__pill">{{ currentIndex + 1 }} / {{ flatLessons.length }}</span>

        <a
          class="cp-gleam-tour__ext"
          :href="currentLesson.url"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="在 tour.gleam.run 新标签页中打开当前节"
          title="在 tour.gleam.run 中打开当前节"
        >
          <span class="cp-gleam-tour__ext-label">新标签页</span>
          <span aria-hidden="true">↗</span>
        </a>
      </div>
    </div>

    <div :id="drawerId" class="cp-gleam-tour__drawer" :aria-hidden="!catalogOpen">
      <div class="cp-gleam-tour__drawer-inner">
        <div class="cp-gleam-tour__catalog">
          <div
            v-for="(group, gIdx) in trackData.groups"
            :key="group.titleEn"
            class="cp-gleam-tour__group"
          >
            <div class="cp-gleam-tour__group-head">
              <span>{{ group.title }}</span>
              <span class="cp-gleam-tour__group-en">{{ group.titleEn }}</span>
            </div>
            <div class="cp-gleam-tour__items">
              <button
                v-for="(lesson, lIdx) in group.lessons"
                :key="lesson.anchor"
                type="button"
                class="cp-gleam-tour__item"
                :class="{ 'is-active': groupStartIndices[gIdx] + lIdx === currentIndex }"
                :aria-current="groupStartIndices[gIdx] + lIdx === currentIndex ? 'page' : undefined"
                @click="selectLesson(groupStartIndices[gIdx] + lIdx)"
              >
                <span class="cp-gleam-tour__item-num">{{
                  groupStartIndices[gIdx] + lIdx + 1
                }}</span>
                <span class="cp-gleam-tour__item-zh">{{ lesson.title }}</span>
                <span v-if="lesson.title !== lesson.titleEn" class="cp-gleam-tour__item-en">{{
                  lesson.titleEn
                }}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="cp-gleam-tour__stage">
      <div v-if="isLoading" class="cp-gleam-tour__loading" role="status">
        <span>正在加载 Gleam 交互导览…</span>
        <a
          class="cp-gleam-tour__loading-link"
          :href="currentLesson.url"
          target="_blank"
          rel="noopener noreferrer"
        >
          直接打开 tour.gleam.run ↗
        </a>
      </div>
      <iframe
        :src="currentLesson.url"
        :title="`Gleam 语言导览：${currentLesson.titleEn}`"
        loading="lazy"
        allowfullscreen
        referrerpolicy="no-referrer-when-downgrade"
        @load="isLoading = false"
      />
    </div>
  </div>
</template>

<style scoped>
.cp-gleam-tour {
  margin: 18px -24px;
  border-top: 1px solid var(--vp-c-divider);
  border-bottom: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg);
  overflow: hidden;
}

@media (min-width: 640px) {
  .cp-gleam-tour {
    margin: 18px 0;
    border: 1px solid var(--vp-c-divider);
    border-radius: 10px;
  }
}

.cp-gleam-tour__bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 40px;
  padding: 5px 10px;
  border-bottom: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg-soft);
}

.cp-gleam-tour__picker {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  height: 28px;
  padding: 0 8px;
  border: 1px solid transparent;
  border-radius: 7px;
  background: transparent;
  color: var(--vp-c-text-1);
  font-size: 13px;
  cursor: pointer;
  transition:
    background-color 0.15s ease,
    border-color 0.15s ease,
    color 0.15s ease,
    transform 0.1s ease;
}

.cp-gleam-tour__picker:hover,
.cp-gleam-tour.is-catalog-open .cp-gleam-tour__picker {
  background: var(--vp-c-bg);
  border-color: var(--vp-c-divider);
}

.cp-gleam-tour__picker:focus-visible {
  outline: var(--cp-focus-ring);
  outline-offset: 1px;
}

.cp-gleam-tour__picker:active {
  transform: scale(0.98);
}

.cp-gleam-tour__menu-icon,
.cp-gleam-tour__chevron {
  flex-shrink: 0;
  color: var(--vp-c-text-3);
  transition: transform 0.2s cubic-bezier(0.16, 1, 0.3, 1);
}

.cp-gleam-tour.is-catalog-open .cp-gleam-tour__chevron {
  transform: rotate(180deg);
  color: var(--vp-c-brand-1);
}

.cp-gleam-tour__picker-group {
  flex-shrink: 0;
  color: var(--vp-c-text-3);
  font-size: 12px;
  font-weight: 500;
}

.cp-gleam-tour__picker-sep {
  flex-shrink: 0;
  color: var(--vp-c-text-3);
  opacity: 0.6;
  font-size: 12px;
}

.cp-gleam-tour__picker-title {
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.cp-gleam-tour__right {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.cp-gleam-tour__nav {
  display: inline-flex;
  align-items: center;
  gap: 2px;
}

.cp-gleam-tour__nav-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: none;
  border-radius: 7px;
  background: transparent;
  color: var(--vp-c-text-1);
  cursor: pointer;
  transition:
    background-color 0.15s ease,
    color 0.15s ease,
    transform 0.1s ease;
}

.cp-gleam-tour__nav-btn:hover:not(:disabled) {
  color: var(--vp-c-brand-1);
  background: color-mix(in srgb, var(--vp-c-brand-1) 8%, transparent);
}

.cp-gleam-tour__nav-btn:focus-visible {
  outline: var(--cp-focus-ring);
  outline-offset: 1px;
}

.cp-gleam-tour__nav-btn:active:not(:disabled) {
  transform: scale(0.92);
}

.cp-gleam-tour__nav-btn:disabled {
  color: var(--vp-c-text-3);
  opacity: 0.4;
  cursor: not-allowed;
}

.cp-gleam-tour__pill {
  display: inline-flex;
  align-items: center;
  height: 20px;
  padding: 0 8px;
  border-radius: 9999px;
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg);
  color: var(--vp-c-text-2);
  font-size: 11.5px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  line-height: 1;
  white-space: nowrap;
}

.cp-gleam-tour__ext {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 500;
  color: var(--vp-c-text-3);
  text-decoration: none;
  white-space: nowrap;
  transition: color 0.15s ease;
}

.cp-gleam-tour__ext:hover {
  color: var(--vp-c-brand-1);
}

.cp-gleam-tour__ext:focus-visible {
  outline: var(--cp-focus-ring);
  outline-offset: 2px;
}

/* Collapsible grouped lesson catalog */
.cp-gleam-tour__drawer {
  display: grid;
  grid-template-rows: 0fr;
  opacity: 0;
  transition:
    grid-template-rows 0.22s cubic-bezier(0.16, 1, 0.3, 1),
    opacity 0.18s ease;
}

.cp-gleam-tour.is-catalog-open .cp-gleam-tour__drawer {
  grid-template-rows: 1fr;
  opacity: 1;
}

.cp-gleam-tour__drawer-inner {
  overflow: hidden;
  min-height: 0;
}

.cp-gleam-tour__catalog {
  max-height: 310px;
  overflow-y: auto;
  padding: 12px 14px 14px;
  border-bottom: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg);
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.cp-gleam-tour__group-head {
  display: flex;
  align-items: baseline;
  gap: 6px;
  margin-bottom: 6px;
  padding: 0 4px;
  font-size: 12px;
  font-weight: 600;
  color: var(--vp-c-text-2);
}

.cp-gleam-tour__group-en {
  font-size: 11px;
  font-weight: 400;
  color: var(--vp-c-text-3);
}

.cp-gleam-tour__items {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(216px, 1fr));
  gap: 4px;
}

.cp-gleam-tour__item {
  display: flex;
  align-items: baseline;
  gap: 6px;
  min-width: 0;
  padding: 5px 8px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--vp-c-text-2);
  font-size: 12.5px;
  line-height: 1.4;
  text-align: left;
  cursor: pointer;
  transition:
    background-color 0.14s ease,
    color 0.14s ease;
}

.cp-gleam-tour__item:hover {
  background: color-mix(in srgb, var(--vp-c-brand-1) 7%, transparent);
  color: var(--vp-c-brand-1);
}

.cp-gleam-tour__item:focus-visible {
  outline: var(--cp-focus-ring);
  outline-offset: 1px;
}

.cp-gleam-tour__item.is-active {
  background: var(--vp-c-brand-soft);
  color: var(--vp-c-brand-1);
  font-weight: 600;
}

.cp-gleam-tour__item-num {
  flex-shrink: 0;
  min-width: 16px;
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  color: var(--vp-c-text-3);
}

.cp-gleam-tour__item.is-active .cp-gleam-tour__item-num {
  color: var(--vp-c-brand-1);
}

.cp-gleam-tour__item-zh {
  flex-shrink: 0;
}

.cp-gleam-tour__item-en {
  font-size: 11px;
  font-weight: 400;
  color: var(--vp-c-text-3);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* Full-width iframe stage */
.cp-gleam-tour__stage {
  position: relative;
  width: 100%;
  height: clamp(540px, 72vh, 760px);
  background: var(--vp-c-bg-alt);
}

.cp-gleam-tour__stage iframe {
  display: block;
  width: 100%;
  height: 100%;
  border: 0;
}

.cp-gleam-tour__loading {
  position: absolute;
  inset: 0;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  background: var(--vp-c-bg);
  color: var(--vp-c-text-2);
  font-size: 13px;
}

.cp-gleam-tour__loading-link {
  font-size: 12.5px;
  color: var(--vp-c-brand-1);
  text-decoration: underline;
  text-underline-offset: 3px;
}

@media (max-width: 639px) {
  .cp-gleam-tour__picker-group,
  .cp-gleam-tour__picker-sep,
  .cp-gleam-tour__ext-label {
    display: none;
  }

  .cp-gleam-tour__ext {
    justify-content: center;
    width: 28px;
    height: 28px;
    font-size: 13px;
  }

  .cp-gleam-tour__items {
    grid-template-columns: 1fr;
    gap: 2px;
  }

  .cp-gleam-tour__item {
    padding: 7px 10px;
  }

  .cp-gleam-tour__stage {
    height: 600px;
  }
}
</style>
