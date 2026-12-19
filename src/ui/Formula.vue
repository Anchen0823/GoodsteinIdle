<script setup lang="ts">
// ^ followed by a grouped integer or omega is the only inline notation.
// Render all dynamic content as text, including imported save data.
import { computed } from 'vue'
const props = defineProps<{ text: string }>()
const parts = computed(() => props.text.split(/\^([0-9,]+|ω)/))
</script>

<template>
  <span class="formula"><template v-for="(part, i) in parts" :key="i"><sup v-if="i % 2">{{ part }}</sup><template v-else>{{ part }}</template></template></span>
</template>
