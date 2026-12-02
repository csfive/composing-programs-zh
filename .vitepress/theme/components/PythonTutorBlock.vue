<script setup lang="ts">
import { computed } from 'vue'
import { buildPythonTutorUrl } from '../../markdown/pytutor-fence'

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
</script>

<template>
  <div class="pytutor-block">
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
