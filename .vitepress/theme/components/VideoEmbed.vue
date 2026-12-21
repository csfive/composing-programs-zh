<script setup lang="ts">
import { computed, ref } from 'vue'

const props = defineProps<{
  videoId: string
  title: string
  url: string
}>()

const expanded = ref(false)

const embedUrl = computed(
  () => `https://www.youtube-nocookie.com/embed/${props.videoId}?autoplay=1&rel=0`,
)

function toggle() {
  expanded.value = !expanded.value
}
</script>

<template>
  <div class="cp-video-embed" :class="{ 'is-expanded': expanded }">
    <div
      class="cp-video-embed__bar"
      role="button"
      tabindex="0"
      :aria-expanded="expanded"
      :aria-label="expanded ? `收起视频：${title}` : `展开播放视频：${title}`"
      @click="toggle"
      @keydown.enter.prevent="toggle"
      @keydown.space.prevent="toggle"
    >
      <span class="cp-video-embed__left">
        <span class="cp-video-embed__play" aria-hidden="true">
          <svg v-if="!expanded" viewBox="0 0 16 16" width="12" height="12" fill="currentColor">
            <path
              d="M4.5 3.25a.75.75 0 0 1 1.14-.64l7.25 4.75a.75.75 0 0 1 0 1.28l-7.25 4.75A.75.75 0 0 1 4.5 12.75v-9.5Z"
            />
          </svg>
          <svg
            v-else
            viewBox="0 0 16 16"
            width="12"
            height="12"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M4 10 8 6l4 4" />
          </svg>
        </span>
        <span class="cp-video-embed__title">{{ title }}</span>
      </span>

      <a
        class="cp-video-embed__ext"
        :href="url"
        target="_blank"
        rel="noopener noreferrer"
        title="在 YouTube 中打开"
        @click.stop
      >
        YouTube ↗
      </a>
    </div>

    <div class="cp-video-embed__collapse" :aria-hidden="!expanded">
      <div class="cp-video-embed__collapse-inner">
        <div class="cp-video-embed__stage">
          <iframe
            v-if="expanded"
            :src="embedUrl"
            :title="title"
            loading="lazy"
            allow="
              accelerometer;
              autoplay;
              clipboard-write;
              encrypted-media;
              gyroscope;
              picture-in-picture;
              web-share;
            "
            allowfullscreen
            referrerpolicy="strict-origin-when-cross-origin"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.cp-video-embed {
  margin: 14px -24px;
  border-top: 1px solid var(--vp-c-divider);
  border-bottom: 1px solid var(--vp-c-divider);
  border-left: none;
  border-right: none;
  border-radius: 0;
  overflow: hidden;
  background: var(--vp-c-bg);
  transition: border-color 0.15s ease;
}

@media (min-width: 640px) {
  .cp-video-embed {
    margin: 14px 0;
    border: 1px solid var(--vp-c-divider);
    border-radius: 10px;
  }
}

.cp-video-embed:hover {
  border-color: var(--vp-c-border);
}

.cp-video-embed__bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 40px;
  padding: 7px 12px;
  background: var(--vp-c-bg-soft);
  cursor: pointer;
  user-select: none;
  outline: none;
  transition: background-color 0.15s ease;
}

.cp-video-embed__bar:focus-visible {
  box-shadow: inset 0 0 0 2px color-mix(in srgb, var(--vp-c-brand-1) 35%, transparent);
}

.cp-video-embed__left {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.cp-video-embed__play {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 22px;
  height: 22px;
  border-radius: 9999px;
  background: var(--vp-c-brand-soft);
  color: var(--vp-c-brand-1);
  transition:
    background-color 0.15s ease,
    color 0.15s ease,
    transform 0.1s ease;
}

.cp-video-embed__bar:hover .cp-video-embed__play {
  background: var(--vp-c-brand-1);
  color: #fff;
}

.cp-video-embed__bar:active .cp-video-embed__play {
  transform: scale(0.92);
}

.cp-video-embed__title {
  color: var(--vp-c-text-1);
  font-size: 13.5px;
  font-weight: 500;
  line-height: 1.4;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.cp-video-embed__ext {
  flex-shrink: 0;
  border-radius: 5px;
  font-size: 12px;
  color: var(--vp-c-text-3);
  text-decoration: none;
  font-weight: 500;
  white-space: nowrap;
  transition: color 0.15s ease;
}

.cp-video-embed__ext:hover {
  color: var(--vp-c-brand-1);
}

.cp-video-embed__ext:focus-visible {
  outline: var(--cp-focus-ring);
  outline-offset: 2px;
}

.cp-video-embed__collapse {
  display: grid;
  grid-template-rows: 0fr;
  opacity: 0;
  transition:
    grid-template-rows 0.24s cubic-bezier(0.16, 1, 0.3, 1),
    opacity 0.2s ease;
}

.cp-video-embed.is-expanded .cp-video-embed__collapse {
  grid-template-rows: 1fr;
  opacity: 1;
}

.cp-video-embed__collapse-inner {
  overflow: hidden;
  min-height: 0;
}

.cp-video-embed__stage {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  border-top: 1px solid var(--vp-c-divider);
  background: #0b0b0c;
}

.cp-video-embed__stage iframe {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  border: 0;
}

@media (max-width: 640px) {
  .cp-video-embed__title {
    white-space: normal;
  }
}
</style>
