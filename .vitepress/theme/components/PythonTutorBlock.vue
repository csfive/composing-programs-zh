<script setup lang="ts">
import { computed } from 'vue'
import { buildPythonTutorUrl, buildPythonTutorViewUrl } from '../../markdown/pytutor-fence'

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

const iframeUrl = computed(() =>
  buildPythonTutorUrl({
    code: props.code,
    step: props.step,
    cumulative: props.cumulative,
  }),
)

const viewUrl = computed(() =>
  buildPythonTutorViewUrl({
    code: props.code,
    step: props.step,
    cumulative: props.cumulative,
  }),
)
</script>

<template>
  <div class="pytutor-block">
    <div class="pytutor-block__bar">
      <span class="pytutor-block__label">Python Tutor</span>
      <a class="pytutor-block__open" :href="viewUrl" target="_blank" rel="noreferrer">
        在新窗口打开 ↗
      </a>
    </div>
    <iframe
      loading="lazy"
      title="Python Tutor 可视化"
      width="100%"
      :height="height"
      frameborder="0"
      :src="iframeUrl"
    />
  </div>
</template>
