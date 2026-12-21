<script setup lang="ts">
import { computed } from 'vue'
import { useData, useRoute, withBase } from 'vitepress'
import { getEditionCounterpart } from '../edition-map'

const { frontmatter } = useData()
const route = useRoute()

const source = computed(() =>
  typeof frontmatter.value.source === 'string' ? frontmatter.value.source : '',
)

const sourceTitle = computed(() =>
  typeof frontmatter.value.sourceTitle === 'string' && frontmatter.value.sourceTitle
    ? frontmatter.value.sourceTitle
    : source.value,
)

const counterpart = computed(() => getEditionCounterpart(route.path))
</script>

<template>
  <div v-if="source || counterpart" class="cp-source-link">
    <span v-if="source">
      原文：<a :href="source" target="_blank" rel="noreferrer">{{ sourceTitle }}</a>
    </span>
    <a
      v-if="counterpart"
      class="cp-edition-switch"
      :class="`is-${counterpart.edition}`"
      :href="withBase(counterpart.path)"
    >
      {{ counterpart.label }} →
    </a>
  </div>
</template>
