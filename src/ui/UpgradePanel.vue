<script setup lang="ts">
import { computed } from 'vue'
import { Activity, ArrowUp, Check, Cpu, Gem, Gauge, Hand, Layers, LockKeyhole, Sparkles, Zap, Orbit, Bot, Radio } from '@lucide/vue'
import {
  affordable, balance, capacity, clickPower, departments, focusOf, focuses, foldRate, foldWidth, frequency,
  item, lock, nextPower, passivePower, powerRank, price, production, quote, ranks, stock, usesInsight, velocity,
  type Amount, type Department, type Key,
} from '../core/economy.ts'
import { autoFactor, type Game } from '../core/game.ts'
import { ENGINE, group, resolved, SECOND, SUMMIT } from '../core/math.ts'
import { short, timeText } from '../core/format.ts'
import { focusUpgrades, label, nextTech } from './content.ts'

const props = defineProps<{ g: Game; full?: boolean; income?: number }>()
defineEmits<{ buy: [key: Key, amount: Amount]; batch: [tab: Department]; save: [] }>()
const s = props.g
const stageTab = computed<Department>(() => s.b < SUMMIT ? '充能' : s.b < ENGINE ? '基础' : '引擎')
const choice = defineModel<Department|null>('choice', {default:null})
const amount = defineModel<Amount>('amount', {default:1})
const defaultTab = stageTab.value === '基础' && nextTech(s) ? '洞察' : stageTab.value
const initialStage = stageTab.value
const tab = computed(() => choice.value ?? (stageTab.value===initialStage ? defaultTab : stageTab.value))
const archived = computed(() => s.end==='zero' || (tab.value==='基础' && s.b>=SECOND))
const amounts = [1,5,'max'] as const
const groups = computed(() => departments.filter(d => {
  if (d==='充能') return s.b<SUMMIT
  if (d==='引擎') return s.b===ENGINE
  return s.b>=SUMMIT
}))
const list = computed(() => props.full ? stock(tab.value) : focusUpgrades(s))
const cash = computed(() => balance(s))
const ready = (d: Department) => stock(d).some(k=>affordable(s,k))
const icon = (k: Key) => {
  switch(k) {
    case 'tap': return Hand
    case 'charger': case 'parallel': case 'cores': return Cpu
    case 'amplifier': case 'generator': return Sparkles
    case 'frequency': case 'clock': return Gauge
    case 'width': case 'compress': return Layers
    case 'autoBuy': case 'autoFold': case 'autoResearch': return Bot
    case 'resonance': return Radio
    default: return usesInsight(k) ? Gem : Activity
  }
}
const done = (k: Key) => s.levels[k] === item(k).max
const goal = computed(() => nextPower(s.folded))
const origin = computed(() => powerRank(s.folded) ? goal.value/2 : 0)
const progress = computed(() => {
  if(s.b<SUMMIT) return (s.b-2)/21
  if(s.b<ENGINE) return resolved(s.b)/23
  return (s.folded-origin.value)/(Math.min(SECOND-1,goal.value)-origin.value)
})
function effect(k: Key, count: number) {
  const n = s.levels[k]
  const preview = !done(k) && (!lock(s,k) || s.b===2 || (s.b<SUMMIT && !s.levels.charger))
  const next = { b:s.b, folded:s.folded, end:s.end, cp:s.cp, lifetime:s.lifetime, focus:s.focus, levels: { ...s.levels, [k]: preview ? n+Math.max(1,count) : n } }
  const change = (a:number,b:number) => short(a,2) + (a===b ? '' : ' → ' + short(b,2))
  const gain = (g:typeof next) => production(g)*autoFactor(s)
  if(s.end==='zero') {
    if(k==='generator') return '引擎产量 ×'+short(1.7**n,2)
    if(k==='power') return '基础产量 ×'+short(1.35**n,2)
    if(k==='parallel') return '每轮算力 ×'+short(n ? 2*1.25**(n-1) : 1,2)
    if(k==='feedback') return n ? '每轮算力 ×3.25' : '随进制提高收入'
  }
  switch(k) {
    case 'charger': return change(passivePower(s), passivePower(next)) + ' 算力 / 秒'
    case 'tap': return change(clickPower(s),clickPower(next)) + ' 算力 / 次'
    case 'amplifier': return '手动和自动 ×' + change(1.5**n,1.5**next.levels.amplifier)
    case 'clock': case 'cache': return change(frequency(s), frequency(next)) + ' 轮 / 秒'
    case 'parallel': case 'power': case 'feedback': case 'generator':
      return change(gain(s),gain(next)) + ' 算力 / 秒'
    case 'efficient': case 'batch': case 'compress':
      return s.levels.induction ? '已由归纳法替代' : '每轮消去 ' + change(capacity(s),capacity(next))
    case 'relay': return '手动执行 ' + change(1+n,1+next.levels.relay) + ' 轮'
    case 'autoBuy': return '自动升级基础设备'
    case 'induction': return '一步消去全部有限项'
    case 'fold': return '一步消去一个 ω'
    case 'autoFold': return '每秒折叠 1 个 ω'
    case 'width': case 'cores': return change(foldWidth(s),foldWidth(next)) + ' ω / 轮'
    case 'frequency': case 'echo': return change(foldRate(s),foldRate(next)) + ' 轮 / 秒'
    case 'resonance': return '每级宽度 ×' + change(2+n*.08,2+next.levels.resonance*.08)
    case 'autoResearch': return '自动升级引擎'
    default: return item(k).description
  }
}
function rankNote(k: Key) {
  const rank = ranks[k]
  if (!rank || lock(s,k)) return ''
  const next = (Math.floor(s.levels[k]/rank.every)+1)*rank.every
  return next<=item(k).max ? next+' 级额外 ×'+rank.factor : ''
}
const rows = computed(() => list.value.map(k => {
  const {count,cost} = quote(s,k,amount.value)
  const funds = usesInsight(k) ? Number(cash.value) : s.cp
  const missing = lock(s,k)
  const blocked = s.b===2 ? (k==='charger' ? '' : k==='tap' ? '需要自动充能' : '第 9 步解锁') : missing
  const costNow = count ? cost : price(s,k)
  const wait = !count && !missing && !usesInsight(k) && props.income ? (costNow-funds)/props.income : 0
  const target = item(k).needs
  return {
    k, count, cost:costNow, effect:effect(k,count), wait,
    reason: target && !s.levels[target] && s.b>2 ? '需要'+label(target) : blocked,
    progress:Math.min(100,100*funds/costNow)+'%',
  }
}))
</script>

<template>
  <template v-if="full">
    <div class="target-line">
      <Orbit :size="17"/>
      <template v-if="s.end==='zero'">{{ timeText(s.elapsed) }} 归零 · 共升级 {{ s.purchases }} 次</template>
      <template v-else-if="s.b<SUMMIT">第 21 步解锁序数视角</template>
      <template v-else-if="s.b<ENGINE">已消去 {{ resolved(s.b) }} / 23 个 ω</template>
      <template v-else-if="goal<SECOND">折叠 {{ group(goal) }} 个 ω · 引擎增产 10%</template>
      <template v-else>向最后一个 ω 前进</template>
      <span class="target-track"><i :style="{width:(100*progress)+'%'}"></i></span>
      <span v-if="s.b===ENGINE && s.end==='open'">{{ s.auto.run && s.auto.fold ? short(velocity(s)*autoFactor(s)) : 0 }} ω / 秒</span>
    </div>
    <div v-if="s.b===ENGINE && s.levels.width>=4 && s.end==='open'" class="engine-tuning">
      <span>引擎调节</span>
      <div class="segments">
        <button v-for="(mode,key) in focuses" :key="key" :aria-pressed="s.focus===key" @click="s.focus=key;$emit('save')">{{ mode.name }}</button>
      </div>
      <small>算力 ×{{ focusOf(s).income }}　转速 ×{{ focusOf(s).rate }}</small>
    </div>
    <div class="store-tools">
      <div v-if="groups.length>1" class="departments" aria-label="升级类别">
        <button v-for="d in groups" :key="d" :aria-pressed="tab===d" @click="choice=d">{{ d }}<i v-if="ready(d)"></i></button>
      </div>
      <span v-else class="early-label">充能</span>
      <div v-if="!archived" class="bulk">
        <div class="segments" aria-label="单项购买数量">
          <button v-for="n in amounts" :key="n" :aria-pressed="amount===n" @click="amount=n">{{ n==='max' ? '最大' : '×'+n }}</button>
        </div>
        <button class="buy-all" :disabled="!ready(tab)" title="从最便宜的开始，购买本栏可负担的所有升级" @click="$emit('batch',tab)">本栏买满</button>
      </div>
    </div>
  </template>
  <section class="upgrades" :class="{ full, archived:full && archived }" :aria-label="full ? tab+'升级' : '快捷升级'">
    <button v-for="row of rows" :key="row.k" class="upgrade" :data-upgrade="row.k"
      :aria-label="label(row.k)" :title="label(row.k)+' · '+row.effect+' · '+(row.reason || group(row.cost)+(usesInsight(row.k)?' 洞察':' 算力'))"
      :class="{ins:usesInsight(row.k),ready:row.count,done:done(row.k)}" :disabled="!row.count" @click="$emit('buy',row.k,amount)">
      <span v-if="full" class="module-icon"><component :is="icon(row.k)" :size="22" /></span>
      <span class="upgrade-text">
        <b>{{ label(row.k) }} <small v-if="full && item(row.k).max>1">{{ s.levels[row.k] }} / {{ item(row.k).max }}</small></b>
        <span>{{ row.effect }}</span>
        <small v-if="full && rankNote(row.k)" class="rank-note">{{ rankNote(row.k) }}</small>
      </span>
      <span v-if="full && archived" class="done-text">{{ s.levels[row.k] ? (done(row.k) ? '已完成' : '') : '未研究' }}<Check v-if="done(row.k)" :size="15"/></span>
      <span v-else-if="done(row.k)" class="done-text"><Check :size="15"/>{{ item(row.k).max===1 ? '已习得' : '满级' }}</span>
      <span v-else-if="row.reason" class="locked"><LockKeyhole :size="12"/>{{ row.reason }}</span>
      <span v-else class="price">
        <span v-if="full && row.count>1" class="buy-count">+{{ row.count }} 级</span>
        <component :is="usesInsight(row.k) ? Gem : Zap" :size="14"/>{{ short(row.cost) }}
        <ArrowUp v-if="row.count && row.count===1" :size="14"/>
        <small v-if="full && row.wait>0 && row.wait<3600">约 {{ timeText(row.wait) }}</small>
        <i v-if="full && !row.count" :style="{width:row.progress}"></i>
      </span>
      <i v-if="!full && !done(row.k) && !row.reason" :style="{width:row.progress}"></i>
    </button>
  </section>
  <p v-if="full && tab==='引擎' && s.end==='open'" class="smallprint">
    {{ s.levels.width<4 ? '折叠宽度到 4 级后，可在增产和冲刺间切换。' : '可随时调节引擎。' }} 本栏买满会同时使用算力和洞察。
  </p>
</template>
