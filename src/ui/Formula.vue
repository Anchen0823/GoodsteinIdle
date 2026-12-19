<script setup lang="ts">
// Render grouped exponents and one level of nested math without raw HTML.
import { computed } from 'vue'
const props = defineProps<{ text: string; prose?: boolean }>()
const parts = computed(() => props.text.split(/\^(\{[^{}]*\}|[0-9,]+|ω)/))
</script>

<template>
  <span :class="prose ? 'with-exponent' : 'formula'">
    <template v-for="(part, i) in parts" :key="i">
      <template v-if="i % 2 === 0">{{ part }}</template>
      <sup v-else-if="part.startsWith('{')"><Formula :text="part.slice(1,-1)"/></sup>
      <sup v-else>{{ part }}</sup>
    </template>
  </span>
</template>
