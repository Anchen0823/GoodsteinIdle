<script setup lang="ts">
import { computed } from 'vue'
import { ChartNoAxesCombined, ChevronsUp, CircleHelp, Cpu, Gauge, Gem, Lightbulb, Orbit, Sparkles } from '@lucide/vue'
import { balance, capacity, frequency, production, velocity, foldRate, foldWidth } from '../core/economy.ts'
import { digits, ENGINE, group, ordinal, resolved, SECOND, stage } from '../core/math.ts'
import { short, timeText } from '../core/format.ts'
import { secondsToLastOmega, type Game } from '../core/game.ts'
import { nextTask, type Panel } from './content.ts'
import Formula from './Formula.vue'

const props = defineProps<{ g: Game }>()
defineEmits<{ open: [id: Panel] }>()
const task = computed(() => nextTask(props.g))
const engine = computed(() => props.g.b === ENGINE)
const bars = computed(() => {
  const g = props.g
  if (!g.levels.analysis || engine.value) return []
  const { a, c, d } = digits(g.b)
  const peak = g.b > SECOND ? SECOND : (g.b <= 47 ? 23 : 48 * 2 ** (22 - c) - 1)
  return [
    { title: '二阶项', symbol: 'ω²', count: a, total: 2 },
    { title: '一阶项', symbol: 'ω', count: c, total: g.b > SECOND ? SECOND : 23 },
    { title: '有限项', symbol: '1', count: d, total: peak },
  ]
})
const remaining = computed(() => Math.max(0, SECOND - props.g.folded))
const cpRate = computed(() => props.g.b < 23 && !props.g.auto.run ? 0 : production(props.g))
const eta = computed(() => secondsToLastOmega(props.g))
const scale = [
  { name: '年', seconds: 31557600 },
  { name: '天', seconds: 86400 },
  { name: '时', seconds: 3600 },
  { name: '分', seconds: 60 },
  { name: '秒', seconds: 1 },
]
const etaIndex = computed(() => {
  const i = scale.findIndex(x => eta.value >= x.seconds)
  return i === -1 ? scale.length - 1 : i
})
</script>
<template>
  <section class="panel state-panel">
    <div class="resources">
      <div class="resource">
        <span><Cpu :size="17"/>算力 <small>CP</small></span>
        <div><b>{{ short(Math.floor(g.cp)) }}</b><small>+{{ short(cpRate) }}/秒</small></div>
      </div>
      <div v-if="g.levels.analysis" class="resource insight">
        <span><Gem :size="17"/>洞察</span>
        <div><b>{{ short(balance(g)) }}</b><small v-if="!engine">{{ resolved(g.b) }} / 23 ω</small></div>
      </div>
    </div>
    <div v-if="g.levels.analysis" class="ordinal">
      <button class="row-heading" @click="$emit('open','theory')"><span><Orbit :size="17"/>剩余序数</span><CircleHelp :size="15"/></button>
      <Formula :text="ordinal(g)" class="ordinal-value"/>
      <div v-for="bar of bars" :key="bar.title" class="bar">
        <div><span>{{ bar.title }} <i>{{ bar.symbol }}</i></span><b>{{ group(bar.count) }}</b></div>
        <div class="track"><span :style="{width:(100 * bar.count / bar.total) + '%'}"></span></div>
      </div>
      <template v-if="engine">
        <div class="track"><span :style="{width:(100 * remaining / SECOND) + '%'}"></span></div>
        <div class="eta"><small>按当前速度还需</small><strong>{{ g.auto.run && g.auto.fold ? timeText(eta) : '已暂停' }}</strong></div>
        <div class="eta-scale" aria-hidden="true">
          <span v-for="(point,i) in scale" :key="point.name" :class="{past:i < etaIndex, here:i === etaIndex}">{{ point.name }}</span>
        </div>
      </template>
    </div>
    <div class="computing">
      <div v-if="!engine"><span><Gauge :size="15"/>演算速度</span><b>{{ short(frequency(g)) }} 次/秒</b></div>
      <div v-if="g.levels.analysis && !engine"><span><ChevronsUp :size="15"/>每轮压缩</span><b>{{ capacity(g) === Infinity ? '全部有限项' : short(capacity(g)) + ' 项' }}</b></div>
      <template v-if="engine">
        <div><span><Gauge :size="15"/>折叠速度</span><b>{{ short(velocity(g)) }} ω/秒</b></div>
        <div><span><ChartNoAxesCombined :size="15"/>单轮宽度</span><b>{{ short(foldWidth(g)) }} ω</b></div>
        <div><span><Sparkles :size="15"/>执行频率</span><b>{{ short(foldRate(g)) }} 次/秒</b></div>
      </template>
    </div>
    <div class="task">
      <h3><Lightbulb :size="17"/>{{ task[0] }}</h3>
      <p><Formula :text="task[1]" prose/></p>
      <button v-if="stage(g) === 'walk'" class="link" @click="$emit('open', 'log')">查看前几步 →</button>
      <button v-if="engine" class="link" @click="$emit('open', 'log')">查看每秒等效步数 →</button>
    </div>
  </section>
</template>

<style scoped>
.resources, .ordinal, .computing, .task { padding: 18px 21px; }
.resources { display: grid; gap: 14px; }
.resources > div + div { padding-top: 12px; border-top: 1px solid var(--line); }
.resource > span,.row-heading span,.computing span,h3 { display: flex; gap: 7px; align-items: center; font-size: 14px; line-height: 1.4; font-weight: 500; color: var(--pale); }
.resource > span { color: var(--gold); }
.resource span small { font-size: 11px; opacity: .84; }
.resource > div, .row-heading, .bar > div:first-child, .computing > div { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
.resource > div { align-items: baseline; margin-top: 5px; }
.resource b, .ordinal-value, .eta strong { font-family: var(--math); font-weight: 400; font-size: 28px; color: var(--paper); line-height: 1.25; }
.resource small { font-size: 13px; color: var(--muted); }
.resource > div small { color: #bcdfda; }
.insight > span { color: #adceff; }
.insight b { color: #d5e6ff; font-size: 23px; }
.insight > div small { color: var(--muted); }
.ordinal, .computing, .task { border-top: 1px solid var(--line); }
.row-heading { width: 100%; color: var(--muted); }
.ordinal-value { display: block; color: #d8e6ff; font-size: clamp(19px,1.5vw,25px); margin: 8px 0 13px; overflow-wrap: anywhere; }
.bar + .bar { margin-top: 10px; }
.bar b, .computing b { color: var(--pale); font-weight: 500; font-variant-numeric: tabular-nums; }
.bar, .computing > div { font-size: 13px; color: var(--muted); }
.bar i { font-family: var(--math); font-style: normal; margin-left: 3px; }
.track { height: 4px; background: #d7e7ff17; overflow: hidden; margin-top: 6px; border-radius: 6px; }
.track span { display: block; height: 100%; border-radius: 6px; background: #97b9ed; transition: width .16s linear; }
.bar:last-child .track span { background: var(--gold); }
.eta { margin-top: 14px; }
.eta small { color: var(--muted); font-size: 13px; }
.eta strong { display: block; font-size: 25px; color: var(--gold); margin-top: 4px; }
.eta-scale { display: flex; justify-content: space-between; padding: 5px 0 0; color: #8799b8; }
.eta-scale span { display: grid; justify-items: center; position: relative; width: 20%; font-size: 12px; }
.eta-scale span::before { content:''; width: 6px; height: 6px; border: 1px solid currentColor; background: #101f39; transform: rotate(45deg); margin: 6px 0; z-index: 1; }
.eta-scale span:not(:last-child)::after { content:''; position: absolute; top: 9.5px; height: 1px; background: #839cc166; width: 100%; left: 50%; }
.eta-scale span.past::before, .eta-scale span.here::before { background: var(--gold); border-color: var(--gold); }
.eta-scale span.past::after { background: var(--amber); }
.eta-scale .past { color: #c5ae82; }
.eta-scale .here { color: #ffe9bb; }
.eta-scale .here::before { box-shadow: 0 0 10px #f9d896c2, 0 0 0 3px #f1d39828; }
.computing { display: grid; gap: 10px; }
.computing span { color: var(--muted); font-size: 13px; }
.task { background: linear-gradient(135deg, #d1a45a0c, transparent); }
.task h3 { color: var(--gold); }
.task p { line-height: 1.85; font-size: 13px; color: #c7d2e6; margin-top: 8px; }
.task button { margin-top: 10px; }
@media(max-height: 780px) and (min-width: 1061px) {
  .resources,.ordinal,.computing,.task { padding: 12px 18px; }
  .resources { gap: 8px; }
  .resource > div { margin-top: 0; }
  .insight { padding-top: 8px !important; }
  .bar + .bar { margin-top: 6px; }
  .ordinal-value { margin: 5px 0 9px; }
}
</style>
