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
        <span class="cp-video-embed__tag">视频</span>
        <span class="cp-video-embed__title">{{ title }}</span>
      </span>

      <span class="cp-video-embed__actions">
        <span class="cp-video-embed__toggle">{{ expanded ? '收起' : '展开播放' }}</span>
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
      </span>
    </div>

    <div v-if="expanded" class="cp-video-embed__stage">
      <iframe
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
</template>

<style scoped>
.cp-video-embed {
  margin: 14px 0;
  border: 1px solid var(--vp-c-divider);
  border-radius: 10px;
  overflow: hidden;
  background: var(--vp-c-bg);
  transition: border-color 0.15s ease;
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
    color 0.15s ease;
}

.cp-video-embed__bar:hover .cp-video-embed__play {
  background: var(--vp-c-brand-1);
  color: #fff;
}

.cp-video-embed__tag {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
  height: 20px;
  padding: 0 6px;
  border-radius: 5px;
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg);
  color: var(--vp-c-text-2);
  font-size: 11px;
  font-weight: 500;
  line-height: 1;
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

.cp-video-embed__actions {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
  font-size: 12px;
}

.cp-video-embed__toggle {
  color: var(--vp-c-text-2);
  font-weight: 500;
  white-space: nowrap;
  transition: color 0.15s ease;
}

.cp-video-embed__bar:hover .cp-video-embed__toggle {
  color: var(--vp-c-brand-1);
}

.cp-video-embed__ext {
  color: var(--vp-c-text-3);
  text-decoration: none;
  font-weight: 500;
  white-space: nowrap;
  transition: color 0.15s ease;
}

.cp-video-embed__ext:hover {
  color: var(--vp-c-brand-1);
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

  .cp-video-embed__toggle {
    display: none;
  }
}
</style>
