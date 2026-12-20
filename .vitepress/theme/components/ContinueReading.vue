<script setup lang="ts">
import { useRoute, withBase } from 'vitepress'
import { computed, onMounted, ref } from 'vue'
import { normalizeRoutePath, useReadingHistory } from '../composables/useReadingHistory'

const route = useRoute()
const mounted = ref(false)
const { getLastRead } = useReadingHistory()

onMounted(() => {
  mounted.value = true
})

const landingEdition = computed<'classic' | '3ed' | null>(() => {
  const norm = normalizeRoutePath(route.path)
  if (norm === '/') return 'classic'
  if (norm === '/3ed') return '3ed'
  return null
})

const entry = computed(() => {
  if (!mounted.value || !landingEdition.value) return null
  return getLastRead(landingEdition.value)
})
</script>

<template>
  <div v-if="entry" class="cp-continue-reading">
    <a class="cp-continue-reading__link" :href="withBase(entry.path)">
      <span class="cp-continue-reading__label">继续阅读</span>
      <span class="cp-continue-reading__title">{{ entry.title }}</span>
      <span class="cp-continue-reading__arrow" aria-hidden="true">→</span>
    </a>
  </div>
</template>
