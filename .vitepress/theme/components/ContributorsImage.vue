<script setup lang="ts">
import { onMounted, ref } from 'vue'

const imgRef = ref<HTMLImageElement | null>(null)
const failed = ref(false)

onMounted(() => {
  const img = imgRef.value
  if (img && img.complete && img.naturalWidth === 0) {
    failed.value = true
  }
})
</script>

<template>
  <a
    href="https://github.com/csfive/composing-programs-zh/graphs/contributors"
    target="_blank"
    rel="noreferrer"
  >
    <img
      v-if="!failed"
      ref="imgRef"
      src="https://contrib.rocks/image?repo=csfive/composing-programs-zh"
      alt="贡献者列表"
      loading="lazy"
      decoding="async"
      @error="failed = true"
    />
    <span v-else>在 GitHub 查看贡献者列表 ↗</span>
  </a>
</template>
