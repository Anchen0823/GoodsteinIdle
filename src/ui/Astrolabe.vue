<script setup lang="ts">
import { computed } from 'vue'
import Formula from './Formula.vue'
import type { Readout } from '../core/math.ts'

const props = defineProps<{
  value: Readout
  focus: string
  motion: boolean
  pulse: number
  phase: number
  final: boolean
}>()

const scientific = computed(() => props.value.text.split(' × '))
const typeSize = computed(() => {
  if (props.value.approx) return props.value.size < 1000 ? 0.185 : 0.119
  return [0.4, 0.42, 0.35, 0.315, 0.252, 0.209, 0.188, 0.151, 0.139, 0.117][props.value.size] ?? 0.124
})
const ticks = Array.from({ length: 144 }, (_, i) => {
  const start = i * Math.PI / 72
  const r = i % 12 === 0 ? 171 : i % 3 === 0 ? 176 : 180
  const point = (d: number) => (d * Math.cos(start)).toFixed(3) + ' ' + (d * Math.sin(start)).toFixed(3)
  return 'M' + point(r) + 'L' + point(184)
})
const long = ticks.filter((_, i) => i % 3 === 0).join(' ')
const short = ticks.filter((_, i) => i % 3 !== 0).join(' ')
</script>

<template>
  <div class="astrolabe" :class="{ final }">
    <svg class="instrument" viewBox="-340 -220 680 440" aria-hidden="true">
      <defs>
        <linearGradient id="rim" x1="0" y1="0" x2="0.86" y2="1">
          <stop stop-color="#c49654"/><stop offset=".22" stop-color="#fff2cd"/>
          <stop offset=".48" stop-color="#b79962"/><stop offset=".7" stop-color="#f4d292"/>
          <stop offset="1" stop-color="#ab7740"/>
        </linearGradient>
        <radialGradient id="light">
          <stop stop-color="#fffce4"/><stop offset=".09" stop-color="#ffdc87" stop-opacity=".86"/>
          <stop offset=".26" stop-color="#e5a244" stop-opacity=".3"/><stop offset="1" stop-color="#ffc352" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="sphere" cx=".5" cy=".5" r=".5">
          <stop stop-color="#294f80" stop-opacity=".5"/>
          <stop offset=".6" stop-color="#142d54" stop-opacity=".29"/>
          <stop offset=".88" stop-color="#3260a2" stop-opacity=".22"/>
          <stop offset="1" stop-color="#102041" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="moon" cx=".23" cy=".8" r=".87">
          <stop stop-color="#fff5d1"/><stop offset=".46" stop-color="#f2cf8f"/>
          <stop offset=".68" stop-color="#9e7648"/><stop offset=".8" stop-color="#564431"/>
          <stop offset="1" stop-color="#1c2334"/>
        </radialGradient>
        <radialGradient id="blueMoon" cx=".9" cy=".2" r=".89">
          <stop stop-color="#f1f2ed"/><stop offset=".32" stop-color="#a8c5e6"/>
          <stop offset=".63" stop-color="#506991"/><stop offset="1" stop-color="#131e3d"/>
        </radialGradient>
        <radialGradient id="obscure">
          <stop offset=".35" stop-color="#000"/><stop offset=".72" stop-color="#fff"/>
        </radialGradient>
        <mask id="planetEdge"><circle r="340" fill="url(#obscure)"/></mask>
        <path id="spark" d="M0-15Q1-2 9 0Q1 2 0 15Q-1 2-9 0Q-1-2 0-15Z" fill="#ffeab0"/>
        <g id="north">
          <path d="M0-216 9-190 0-164-9-190Z" fill="#17233a" stroke="url(#rim)" stroke-width="1.2"/>
          <path d="M0-211 3-190 0-169-3-190Z" fill="#f6d59b"/>
          <path d="M-21-190 0-194 21-190 0-186Z" fill="#f6d59b"/>
          <circle cy="-190" r="3.3" fill="#ffedc0"/>
          <circle cy="-190" r="21" fill="url(#light)" opacity=".64"/>
        </g>
      </defs>

      <circle r="214" fill="url(#sphere)"/>
      <g fill="none">
        <circle r="202" stroke="#ccd6f7" stroke-width=".65" opacity=".28" stroke-dasharray="1.5 5"/>
        <circle r="190" stroke="url(#rim)" stroke-width="1.25"/>
        <circle r="186" stroke="#dfba76" stroke-width=".5" opacity=".64"/>
        <path :d="short" stroke="#f4cd83" opacity=".63" stroke-width=".85"/>
        <path :d="long" stroke="#f6d99f" opacity=".88" stroke-width="1"/>
        <circle r="164" stroke="#e7c07a" stroke-width=".8" opacity=".68"/>
        <circle r="161" stroke="#c6d5f8" stroke-width=".6" opacity=".27"/>
        <circle r="135" stroke="#9db7dc" stroke-width=".65" opacity=".39" stroke-dasharray="1 6"/>
        <g :transform="'rotate(' + phase + ')'" class="phase-mark">
          <path d="M-182-87A202 202 0 0 1-58-193" stroke="url(#rim)" stroke-width="1"/>
          <path d="M182 87A202 202 0 0 1 58 193" stroke="url(#rim)" stroke-width="1"/>
          <circle cx="-182" cy="-87" r="3" fill="#fee3a8"/>
          <circle cx="182" cy="87" r="3" fill="#fee3a8"/>
        </g>
      </g>

      <g v-for="i in 4" :key="i" :transform="'rotate(' + (i * 90) + ')'">
        <use href="#north" />
        <g transform="rotate(45)">
          <path d="M0-198 4-190 0-182-4-190Z" fill="#ebce96"/>
          <circle cy="-164" r="2" fill="#ead9ad"/>
        </g>
      </g>

      <g mask="url(#planetEdge)">
        <g transform="rotate(-19)">
          <ellipse rx="289" ry="87" fill="none" stroke="url(#rim)" stroke-width="1.1" opacity=".86"/>
          <ellipse rx="297" ry="92" fill="none" stroke="#e2c58b" stroke-dasharray="2 5" stroke-width=".6" opacity=".55"/>
          <g :class="{ orbit: motion }">
            <circle r="4" fill="#f8d494"/>
            <circle r="24" fill="url(#light)"/>
          </g>
          <g transform="translate(248 -44.67)">
            <circle r="39" fill="url(#light)" opacity=".65"/>
            <circle r="12.6" fill="url(#moon)" stroke="#f1cb86" stroke-width=".6"/>
            <path d="M-12.6 0 A12.6 12.6 0 0 0 7 10.45" stroke="#fff4be" fill="none" stroke-width="1.2"/>
          </g>
          <circle cx="-254" cy="41.5" r="7.6" fill="url(#blueMoon)" stroke="#b3ccea" stroke-width=".62"/>
          <circle cx="-277" cy="-24.8" r="3" fill="#ffdf99"/>
          <circle cx="211" cy="59.3" r="2.7" fill="#ffedc4"/>
        </g>
      </g>

      <g fill="none" stroke="#adc4e5" stroke-width=".75" opacity=".44">
        <path d="M-309-78-265-60-231-98-204-96M-265-60-251-28"/>
        <path d="M216 99 243 63 302 77 324 49M243 63 258 112"/>
      </g>
      <g fill="#d1dff9">
        <circle cx="-309" cy="-78" r="1.6"/><circle cx="-231" cy="-98" r="2.4"/>
        <circle cx="-204" cy="-96" r="1.3"/><circle cx="-251" cy="-28" r="1.2"/>
        <circle cx="216" cy="99" r="1.4"/><circle cx="302" cy="77" r="2.4"/>
        <circle cx="324" cy="49" r="1.5"/><circle cx="258" cy="112" r="1.7"/>
      </g>
      <g v-for="(t,i) of ['translate(-265 -60) scale(.87)','translate(243 63) scale(.85)','translate(124 -91) scale(.5)','translate(-113 80) scale(.48)']" :key="t" :transform="t">
        <circle r="22" fill="url(#light)" :class="{ twinkle: motion }" :style="{ animationDelay: (-i*1.32)+'s' }"/>
        <use href="#spark"/>
      </g>
      <circle v-if="motion && pulse" :key="pulse" class="ring-pulse" r="130" fill="none" stroke="#ffecc0" stroke-width="1.6"/>
    </svg>
    <div class="orbital-data">
      <p class="orbit-label song">{{ focus }}</p>
      <div v-if="scientific.length === 2" class="magnitude scientific" :aria-label="'约 ' + value.text.replace('^', ' 的 ') + ' 次方'">
        <div class="mantissa"><span class="approx">≈</span><Formula :text="scientific[0]"/></div>
        <Formula class="exponent" :text="'× ' + scientific[1]"/>
      </div>
      <div v-else class="magnitude" :style="{ fontSize: typeSize * 100 + 'cqw' }">
        <span v-if="value.approx" class="approx">≈</span><Formula :text="value.text" />
      </div>
      <p class="goal song"><span></span>{{ final ? '已抵达零' : '目标 · 归零' }}<span></span></p>
    </div>
  </div>
</template>

<style scoped>
.astrolabe {
  position: relative;
  width: var(--diameter);
  height: var(--diameter);
  flex-shrink: 0;
  container-type: inline-size;
  isolation: isolate;
}
.instrument { position: absolute; width: 154.55%; height: 100%; left: -27.275%; top: 0; overflow: visible; }
.orbital-data { position: absolute; inset: 0; text-align: center; display: grid; place-items: center; color: var(--paper); }
.orbit-label, .goal {
  margin: 0;
  position: absolute;
  font-size: clamp(13px, 4cqw, 19px);
  line-height: 1.5;
  font-weight: 500;
  letter-spacing: .28em;
  padding-left: .28em;
  text-shadow: 0 1px 6px #061025;
}
.orbit-label { top: 23.5%; color: #e4d7bc; }
.goal { bottom: 23.4%; font-size: clamp(12px, 3.48cqw, 17px); color: #e5cf9f; display: flex; gap: .68em; align-items: center; }
.goal span { width: 1.5em; height: 1px; background: linear-gradient(90deg, transparent, #ceac72); position: relative; }
.goal span::after { content: ''; position: absolute; right: 0; width: 4px; height: 4px; transform: translateY(-40%) rotate(45deg); background: #e7c488; }
.goal span:last-child { transform: rotate(180deg); margin-left: -.28em; }
.magnitude {
  font-family: var(--math);
  line-height: 1;
  color: #fff4d8;
  text-shadow: 0 0 .12em #ffd68066, 0 0 .38em #edbf7040, 0 2px 18px #10172b;
  transform: translateY(.059em);
  white-space: nowrap;
  letter-spacing: -.025em;
}
.magnitude :deep(sup) { font-size: .57em; margin-left: .04em; }
.scientific { font-size: 19.5cqw; text-align: center; display: flex; align-items: center; flex-direction: column; line-height: .98; }
.scientific .mantissa { padding-right: .25em; }
.scientific .exponent { color: #efd8aa; font-size: 10.75cqw; display: block; }
.scientific .exponent :deep(sup) { font-size: .645em; }
.approx { font-size: .61em; display: inline-block; margin-right: .2em; opacity: .83; }
.phase-mark { transition: transform 1.1s cubic-bezier(.2,.6,.1,1); }
.orbit { offset-path: ellipse(289px 87px at 0 0); animation: revolution 54s linear infinite; animation-delay: -20s; }
.ring-pulse { transform-origin: 0 0; animation: expand .85s ease-out forwards; }
.twinkle { animation: twinkle 4.5s ease-in-out infinite alternate; }
.final .instrument { filter: drop-shadow(0 0 8px #ffd89175); }
@keyframes revolution { to { offset-distance: 100%; } }
@keyframes expand { from { opacity: .82; } to { transform: scale(1.7); opacity: 0; } }
@keyframes twinkle { to { opacity: .35; } }
</style>
