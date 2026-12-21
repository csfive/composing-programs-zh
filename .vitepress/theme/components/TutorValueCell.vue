<script setup lang="ts">
import { computed } from 'vue'
import type { TutorValue } from '../../pytutor/types'
import { formatPrimitive, isTutorRef } from '../../pytutor/utils'

const props = defineProps<{
  value: TutorValue
  srcKey: string
  active: boolean
  hovered: boolean
}>()

const emit = defineEmits<{
  hover: [srcKey: string | null]
}>()

const refId = computed(() => (isTutorRef(props.value) ? props.value.ref : null))

const primitiveDisplay = computed(() => {
  if (isTutorRef(props.value)) return null
  const formatted = formatPrimitive(props.value)
  const className =
    props.value === null
      ? 'pytutor-val pytutor-val--none'
      : `pytutor-val pytutor-val--${formatted.kind}`
  return { text: formatted.text, className }
})
</script>

<template>
  <span
    v-if="refId"
    class="pytutor-ptr-dot"
    :class="{
      'pytutor-ptr-dot--active': active,
      'pytutor-ptr-dot--hovered': hovered,
    }"
    :data-pt-src="srcKey"
    :data-pt-target="refId"
    @mouseenter="emit('hover', srcKey)"
    @mouseleave="emit('hover', null)"
  />
  <span v-else-if="primitiveDisplay" :class="primitiveDisplay.className">
    {{ primitiveDisplay.text }}
  </span>
</template>
