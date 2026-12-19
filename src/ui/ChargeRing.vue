<script setup lang="ts">
import { computed } from 'vue'
import type { Readout } from '../core/math.ts'
import Formula from './Formula.vue'

const props = defineProps<{
  number: Readout
  progress: number
  fraction: number
  caption: string
  segments: number
  pulse: number
  motion: boolean
  final: boolean
}>()
const parts = computed(() => props.number.text.split(' × '))
const amount = computed(() => Math.max(0, Math.min(1, props.progress)))
const size = computed(() => Math.min(36, 112 / props.number.text.length))
</script>

<template>
  <div class="reactor">
    <svg viewBox="-180 -180 360 360" class="dial" aria-hidden="true">
      <defs>
        <radialGradient id="sky">
          <stop stop-color="#1e365e" stop-opacity=".28"/>
          <stop offset=".83" stop-color="#07132d" stop-opacity=".52"/>
          <stop offset="1" stop-color="#253654" stop-opacity=".46"/>
        </radialGradient>
        <linearGradient id="brass" x1="0" x2=".75" y1="0" y2="1">
          <stop stop-color="#ffedd1"/><stop offset=".35" stop-color="#9e825f"/>
          <stop offset=".65" stop-color="#eed4a3"/><stop offset="1" stop-color="#927d5d"/>
        </linearGradient>
        <path id="beam" d="M0 -13 Q.8 -1.4 8 0 Q1 .8 0 13 Q-.8 1 -8 0 Q-1 -1 0 -13Z"/>
        <path id="point" d="M0 -6L3 0 0 6 -3 0Z"/>
      </defs>
      <g fill="none" stroke="url(#brass)">
        <circle r="158" stroke-width=".6" opacity=".59"/>
        <circle r="146" stroke-width=".8" opacity=".52" stroke-dasharray="1 3"/>
        <circle r="135" stroke-width="1.1"/>
        <circle r="129" fill="url(#sky)" stroke-width=".65" opacity=".85"/>
        <g v-for="i in 4" :key="i" :transform="'rotate('+i*90+')'">
          <path d="M-24 -156L0 -165 24 -156" stroke-width=".85"/>
          <path d="M-7 -158L0 -169 7 -158 0 -147Z" stroke-width=".6"/>
          <use href="#beam" y="-158" fill="var(--accent)" stroke="none"/>
        </g>
      </g>
      <g stroke="currentColor" stroke-width=".7">
        <path v-for="i in 120" :key="i" :d="i%5 ? 'M0 -140v2.3' : 'M0 -143v6'"
          :opacity="i%5 ? .38 : .83" :transform="'rotate('+i*3+')'"/>
      </g>
      <g v-for="i in segments" :key="i" :transform="'rotate('+(i-.5)*360/segments+')'">
        <circle cy="-151.5" :r="i <= fraction*segments+.0001 ? 2.8 : 1.4" fill="currentColor"
          :opacity="i <= fraction*segments+.0001 ? 1 : .48"/>
      </g>
      <g class="orbit" fill="none" stroke="currentColor" stroke-width=".65" transform="rotate(-23)">
        <ellipse rx="188" ry="65" opacity=".44" stroke-dasharray="55 294 112 294 56"/>
        <circle cx="-188" r="3" fill="#142744"/><circle cx="188" r="2" fill="currentColor"/>
      </g>
      <g fill="currentColor">
        <use v-for="deg in [45,135,225,315]" :key="deg" href="#point" y="-158" :transform="'rotate('+deg+')'"/>
      </g>
      <circle v-if="amount>0" class="lit" r="129" pathLength="100" stroke-width="3" fill="none"
        stroke="currentColor" stroke-linecap="round" :stroke-dasharray="100*amount+' 101'" transform="rotate(-90)"/>
      <g :transform="'rotate(' + amount * 360 + ')'" class="lit">
        <circle cy="-129" r="4" fill="currentColor"/>
        <use href="#beam" y="-129" fill="#fffbe5"/>
      </g>
      <circle v-if="motion && pulse" :key="pulse" class="wave" r="129" fill="none" stroke="currentColor"/>
    </svg>
    <div class="cycler">
      <span>{{ final ? '已归零' : '自然数' }}</span>
      <div v-if="parts.length > 1" class="magnitude sci"><span>≈ {{ parts[0] }}</span><Formula :text="'× ' + parts[1]"/></div>
      <div v-else class="magnitude" :style="{fontSize: size + 'cqw'}"><Formula :text="number.text"/></div>
      <strong>{{ caption }}</strong>
    </div>
  </div>
</template>
<style scoped>
.reactor { color:var(--accent); width:var(--ring); aspect-ratio:1; container-type:inline-size; position:relative;
  filter:drop-shadow(0 3px 16px #02091a55); }
.dial { width:100%; overflow:visible; display:block }
.lit { filter:drop-shadow(0 0 4px currentColor) }
.wave { transform-origin:center; animation:wave .57s ease-out both }
@keyframes wave { from {transform:scale(.86);opacity:.76} to {transform:scale(1.17);opacity:0} }
.cycler { position:absolute; inset:0; display:grid; grid-template-rows:1fr 33% 1fr; place-items:center; pointer-events:none }
.cycler>span { align-self:end; margin-bottom:1.4cqw; padding-left:.28em; color:#c2d1e7; font-size:clamp(12px,4cqw,15px); letter-spacing:.28em }
.cycler>strong { align-self:start; margin-top:2.6cqw; font-size:clamp(12px,4.3cqw,17px); letter-spacing:.08em; font-weight:400; font-variant-numeric:tabular-nums }
.magnitude { color:#fff7e4; line-height:1; text-shadow:0 0 30px #fbdb9a52; font-family:var(--math); padding-top:2cqw; white-space:nowrap }
.sci { font-size:12.3cqw; display:grid; place-items:center; gap:1cqw }
.sci .formula { font-size:7.3cqw }
</style>
