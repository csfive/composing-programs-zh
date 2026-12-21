<script setup lang="ts">
import type { DefaultTheme } from 'vitepress'
import { useData, useRoute, withBase } from 'vitepress'
import { computed } from 'vue'
import { detectEdition } from '../composables/useReadingHistory'
import { getOppositeEditionTarget } from '../edition-map'

const props = defineProps<{
  item: DefaultTheme.NavItemWithLink
}>()

const { page } = useData()
const route = useRoute()

const is3ed = computed(() => detectEdition(route.path) === '3ed')

const isActiveLink = computed(() => {
  if (page.value.isNotFound) return false
  if (props.item.link === '/3ed/') return is3ed.value
  if (props.item.link === '/') return !is3ed.value
  return route.path === props.item.link
})

const resolvedHref = computed(() => {
  const target = getOppositeEditionTarget(route.path)
  if (!is3ed.value && props.item.link === '/3ed/') {
    return withBase(target.path)
  }
  if (is3ed.value && props.item.link === '/') {
    return withBase(target.path)
  }
  return withBase(props.item.link)
})
</script>

<template>
  <a
    class="VPLink link VPNavBarMenuLink"
    :class="{ active: isActiveLink }"
    :href="resolvedHref"
    :target="item.target"
    :rel="item.rel"
    tabindex="0"
  >
    <span>{{ item.text }}</span>
  </a>
</template>
