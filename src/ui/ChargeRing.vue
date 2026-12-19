<script setup lang="ts">
import { computed } from 'vue'
import { type Readout } from '../core/math.ts'
import Formula from './Formula.vue'
const props = defineProps<{ number: Readout; progress: number; caption: string; segments: number; filled: number; pulse: number; motion: boolean; fresh: boolean; final: boolean }>()
const parts = computed(() => props.number.text.split(' × '))
const percentage = computed(() => Math.max(0, Math.min(1, props.progress)))
const font = computed(() => Math.min(35, 126 / props.number.text.length))
</script>

<template>
  <div class="reactor" :class="{fresh,final}">
    <svg viewBox="0 0 300 300" class="dial" aria-hidden="true">
      <defs>
        <linearGradient id="energy" x1="0" x2="1" y1="1" y2="0">
          <stop stop-color="var(--accent2)"/><stop offset="1" stop-color="var(--accent)"/>
        </linearGradient>
        <radialGradient id="bowl"><stop stop-color="var(--accent)" stop-opacity=".082"/><stop offset="1" stop-color="var(--accent)" stop-opacity=".01"/></radialGradient>
      </defs>
      <circle cx="150" cy="150" r="126" fill="url(#bowl)" />
      <circle cx="150" cy="150" r="125" fill="none" stroke="var(--accent)" opacity=".13" stroke-width="10"/>
      <circle v-for="i in segments" :key="i" cx="150" cy="150" r="141" pathLength="100" fill="none" stroke-width="3.2" stroke-linecap="round"
        :stroke="i <= filled ? 'var(--accent)' : '#353c46'" :stroke-dasharray="(85/segments) + ' 100'" :transform="'rotate(' + (-90 + ((i-1)*360+27)/segments) + ' 150 150)'"/>
      <circle v-if="fresh || percentage > 0" class="energy" cx="150" cy="150" r="125" fill="none" stroke="url(#energy)" stroke-width="10" stroke-linecap="round"
        pathLength="100" :stroke-dasharray="100 * (fresh ? 1 : percentage) + ' 101'" transform="rotate(-90 150 150)"/>
      <circle class="tip" cx="150" cy="25" r="5.5" fill="var(--accent)" :transform="'rotate(' + percentage*360 + ' 150 150)'"/>
      <circle v-if="pulse && motion" :key="pulse" class="wave" cx="150" cy="150" r="123" fill="none" stroke="var(--accent)" stroke-width="2"/>
    </svg>
    <div class="cycler">
      <span>{{ final ? '已归零' : '当前数字' }}</span>
      <div v-if="parts.length > 1" class="magnitude sci"><span>≈ {{ parts[0] }}</span><Formula :text="'× ' + parts[1]"/></div>
      <div v-else class="magnitude" :style="{fontSize: font + 'cqw'}"><Formula :text="number.text"/></div>
      <strong>{{ caption }}</strong>
    </div>
  </div>
</template>
<style scoped>
.reactor { position: relative; width: var(--ring); height: var(--ring); container-type: inline-size; isolation: isolate; user-select: none; }
.reactor::before { content:''; position:absolute; inset: -12%; border-radius:50%; background: radial-gradient(circle, transparent 45%, color-mix(in srgb,var(--accent) 3%,transparent) 55%, transparent 70%); pointer-events:none; }
.dial { width: 100%; overflow: visible; display:block; }
.energy { filter: drop-shadow(0 0 7px color-mix(in srgb, var(--accent) 30%, transparent)); }
.tip { filter: drop-shadow(0 0 6px var(--accent)); }
.wave { transform-origin: center; animation: wave .45s ease-out both; }
@keyframes wave { from { transform:scale(.85); opacity:.45 } to { transform:scale(1.19); opacity:0 } }
.cycler { position:absolute; inset:0; display:grid; grid-template-rows:1fr 39% 1fr; align-items:center; justify-items:center; pointer-events:none; }
.cycler>span { align-self:end; letter-spacing:.075em; color:var(--muted); font-size:clamp(12px,4.6cqw,16px); }
.cycler>strong { align-self:start; color:var(--accent); font-size:clamp(12px,5cqw,18px); font-weight:550; }
.magnitude { font-weight:610; color:#f6f9fb; line-height:1; letter-spacing:-.045em; }
.magnitude .formula { font-family:inherit; }
.sci { display:grid; justify-items:center; gap: 1.5cqw; font-size: 15.5cqw; font-weight:560; }
.sci .formula { font-size: 8.8cqw; letter-spacing:0; }
.final .energy { filter:drop-shadow(0 0 13px var(--accent)); }
</style>
