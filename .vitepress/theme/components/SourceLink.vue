<script setup lang="ts">
import { computed } from 'vue'
import { useData, useRoute } from 'vitepress'
import { getCounterpartEdition } from '../editionMap'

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

const counterpart = computed(() => (source.value ? getCounterpartEdition(route.path) : null))
</script>

<template>
  <p v-if="source" class="cp-source-link">
    <span class="cp-source-link__item">
      原文：<a :href="source" target="_blank" rel="noreferrer">{{ sourceTitle }}</a>
    </span>
    <template v-if="counterpart">
      <span class="cp-source-link__sep" aria-hidden="true">·</span>
      <span class="cp-source-link__item">
        对照：<a :href="counterpart.link">{{ counterpart.label }} →</a>
      </span>
    </template>
  </p>
</template>
