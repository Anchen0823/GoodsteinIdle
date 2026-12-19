<script setup lang="ts">
import { computed, ref } from 'vue'
import { Activity, ArrowUp, Check, ChevronRight, Cpu, Gem, Gauge, Hand, Layers, LockKeyhole, Sparkles, Zap } from '@lucide/vue'
import { affordable, balance, clickPower, foldWidth, frequency, item, keys, lock, passivePower, price, starters, usesInsight, type Key, type Shop } from '../core/economy.ts'
import type { Game } from '../core/game.ts'
import { ENGINE, SUMMIT } from '../core/math.ts'
import { short } from '../core/format.ts'
import { focusUpgrades, label, nextTech } from './content.ts'

const props = defineProps<{ g: Game; full?: boolean }>()
defineEmits<{ buy: [key: Key]; expand: [] }>()
const tab = ref<Shop>(props.g.b === ENGINE ? '引擎' : nextTech(props.g) ? '洞察' : '基础')
const groups = computed<Shop[]>(() => props.g.b === ENGINE ? ['引擎','洞察','基础'] : ['基础','洞察'])
const list = computed(() => !props.full ? focusUpgrades(props.g) : keys.filter(k=>item(k).shop===tab.value && !starters.includes(k) && k!=='analysis'))
const cash = computed(() => balance(props.g))
const icon = (k: Key) => k === 'tap' ? Hand : k === 'charger' ? Cpu : k === 'amplifier' ? Sparkles : usesInsight(k) ? Gem : k === 'frequency' || k === 'clock' ? Gauge : k === 'width' || k === 'compress' ? Layers : Activity
const done = (k: Key) => props.g.levels[k] === item(k).max
function effect(k: Key) {
  const s = props.g
  const n = s.levels[k]
  const next = { ...s, levels: { ...s.levels, [k]: n+1 } }
  const change = (a:number,b:number) => short(a,2) + (done(k) ? '' : ' → ' + short(b,2))
  switch(k) {
    case 'charger': return '每秒 ' + change(passivePower(s), passivePower(next)) + ' 算力'
    case 'tap': return '每次 ' + change(clickPower(s),clickPower(next)) + ' 算力'
    case 'amplifier': return '点击和自动收入都提高 50%'
    case 'clock': case 'cache': return '每秒处理 ' + change(frequency(s), frequency(next)) + ' 次'
    case 'parallel': return !n ? '基础算力产出 ×2' : '基础算力产出 +25%'
    case 'power': return '基础算力产出 +35%'
    case 'efficient': return '每次处理的点数 ×8'
    case 'compress': return '每次处理的点数 ×2'
    case 'relay': return '每次点击再处理一轮'
    case 'autoBuy': return '用算力自动升级基础设备'
    case 'feedback': return '随着进度提高算力收入'
    case 'batch': return '每次处理的点数 ×64'
    case 'induction': return '一次清空全部剩余点数'
    case 'fold': return '一次直接消除一整组'
    case 'autoFold': return '每秒自动消除 1 组'
    case 'width': return '每次 ' + change(foldWidth(s),foldWidth(next)) + ' 组'
    case 'frequency': return '每秒处理次数 +50%'
    case 'resonance': return '提高每级批量折叠的效果'
    case 'echo': return '赚过的洞察越多，速度越快'
    case 'cores': return '每次额外处理一批'
    case 'autoResearch': return '自动购买引擎升级'
    case 'generator': return '引擎算力收入 +70%'
    default: return item(k).description
  }
}
function reason(k:Key) {
  const s=props.g
  if(k==='charger'&&s.b===2) return ''
  if(k==='compress'&&s.levels.induction || k==='relay'&&s.levels.induction) return '已有一键清空'
  if(item(k).needs && !s.levels[item(k).needs!]) return '需要' + label(item(k).needs!)
  if(item(k).after && lock(s,k)) return '完成 '+item(k).after+' 组解锁'
  if(item(k).shop==='洞察'&&!cash.value&&s.b<95) return '完成第 1 组解锁'
  return lock(s,k)
}
function ratio(k:Key) {
  const have=usesInsight(k)? Number(cash.value) : props.g.cp
  return Math.min(100,100*have/price(props.g,k)) + '%'
}
</script>
<template>
  <section class="upgrades">
    <div v-if="full" class="all-cash"><span><Zap :size="16"/>{{ short(Math.floor(g.cp)) }} 算力</span><span><Gem :size="15"/>{{ short(cash) }} 洞察</span></div>
    <div v-if="full" class="subtabs">
      <button v-for="k in groups" :key="k" :aria-pressed="tab===k" @click="tab=k">{{ k }}</button>
    </div>
    <div v-else-if="g.b > SUMMIT" class="shop-head">
      <span>升级</span>
      <button @click="$emit('expand')">全部升级 <ChevronRight :size="15"/></button>
    </div>
    <button v-for="key in list" :key="key" class="upgrade" :data-upgrade="key" :aria-label="label(key)"
      :class="{ins:usesInsight(key),ready:affordable(g,key),done:done(key)}" :disabled="!affordable(g,key)"
      @click="$emit('buy',key)">
      <span class="module-icon"><component :is="icon(key)" :size="21" /></span>
      <span class="upgrade-text"><b>{{ label(key) }} <small v-if="g.levels[key]&& item(key).max>1">Lv.{{ g.levels[key] }}</small></b>
        <span>{{ effect(key) }}</span></span>
      <span v-if="done(key)" class="done-text"><Check :size="15"/>满级</span>
      <span v-else-if="reason(key)" class="locked"><LockKeyhole :size="12"/>{{ reason(key) }}</span>
      <span v-else class="price"><component :is="usesInsight(key) ? Gem : Zap" :size="14"/>{{ short(price(g,key)) }}<ArrowUp v-if="affordable(g,key)" :size="14"/></span>
      <i v-if="!done(key) && !reason(key)" :style="{width:ratio(key)}"></i>
    </button>
  </section>
</template>
