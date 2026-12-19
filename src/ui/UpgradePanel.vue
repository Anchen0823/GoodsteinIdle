<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import {
  AlarmClock, ArrowUp, Binary, Blocks, BrainCircuit, Boxes, Check, ChevronsUp, CircleDollarSign,
  Cpu, FoldHorizontal, Gauge, Gem, GitMerge, HardDrive, Infinity, Lightbulb, LockKeyhole, Microscope,
  RadioTower, RefreshCw, Rocket, Sigma, Sparkles, Timer, WandSparkles, Zap,
} from '@lucide/vue'
import { affordable, balance, GROUPS, item, keys, lock, price, usesInsight, type Key, type Shop } from '../core/economy.ts'
import type { Game } from '../core/game.ts'
import { ENGINE, group, SECOND } from '../core/math.ts'
import { short } from '../core/format.ts'

const shop = defineModel<Shop>('shop', { required: true })
const props = defineProps<{ g: Game; recommended: Key | null }>()
defineEmits<{ buy: [key: Key] }>()
const feed = ref<HTMLElement>()
const icons = {
  clock: Timer, parallel: Blocks, cache: HardDrive, analysis: Microscope, compress: FoldHorizontal,
  power: RadioTower, relay: Zap, efficient: ChevronsUp, feedback: RefreshCw, autoBuy: CircleDollarSign,
  batch: Boxes, induction: Infinity, fold: Sigma, autoFold: AlarmClock, width: GitMerge,
  frequency: Gauge, resonance: Sparkles, echo: Lightbulb, cores: Cpu, generator: Rocket, autoResearch: BrainCircuit,
}
const visible = computed(() => {
  const choices = keys.filter(k => item(k).shop === shop.value && (props.g.levels.analysis || !item(k).needs))
  const priority = (k: Key) => {
    if (props.g.levels[k] >= item(k).max || (['compress','relay'].includes(k) && props.g.levels.induction)) return 2
    if (k === 'autoResearch' && affordable(props.g, k)) return -1
    if (lock(props.g, k)) return 1
    return 0
  }
  return choices.sort((a, b) => priority(a) - priority(b))
})
const available = (cat: Shop) => cat === '基础' || (cat === '洞察' ? !!props.g.levels.analysis : props.g.b >= ENGINE)
const unlock = (cat: Shop) => cat === '洞察' ? '研究结构分析后开放' : '第二次二阶借位后开放'
const done = (key: Key) => props.g.levels[key] >= item(key).max
const cash = computed(() => balance(props.g))
const maxed = computed(() => (shop.value === '基础' && props.g.b >= SECOND))
watch(shop, () => nextTick(() => feed.value?.scrollTo({ top: 0 })))
</script>

<template>
  <section class="panel upgrade-panel">
    <div class="panel-title">
      <h2 class="song"><WandSparkles :size="19"/>研究升级</h2>
      <span class="income" v-if="shop === '洞察'"><Gem :size="15"/>{{ short(cash) }}</span>
      <span class="income" v-else><Cpu :size="15"/>{{ short(Math.floor(g.cp)) }} CP</span>
    </div>
    <div class="shop-tabs">
      <button v-for="cat in GROUPS" :key="cat" :disabled="!available(cat)" :aria-pressed="shop === cat"
        :title="available(cat) ? cat : unlock(cat)" @click="shop = cat">
        <LockKeyhole v-if="!available(cat)" :size="12"/>{{ cat }}
        <i v-if="recommended && item(recommended).shop === cat && affordable(g, recommended)"></i>
      </button>
    </div>
    <div ref="feed" class="upgrade-list">
      <div v-if="shop === '引擎'" class="inline-note"><Binary :size="15"/><span>每轮直接计算 (b + 1)·2ᴷ − 1</span></div>
      <div v-if="maxed" class="inline-note"><Check :size="14"/>基础研究已结束，设备保持运转。</div>
      <button v-for="key of visible" :key="key" :data-upgrade="key" class="upgrade"
        :class="{ affordable: affordable(g, key), done: done(key), sealed: !done(key) && !!lock(g, key), focused: recommended === key && affordable(g, key) }"
        :disabled="!affordable(g, key)" :title="lock(g, key) || ('需要 ' + group(price(g, key)) + (usesInsight(key) ? ' 洞察' : ' CP'))"
        @click="$emit('buy', key)">
        <span class="seal"><component :is="icons[key]" :size="18"/></span>
        <span class="upgrade-content">
          <span class="upgrade-head"><strong>{{ item(key).name }}</strong>
            <span v-if="item(key).max > 1 && g.levels[key]" class="level">Lv.{{ g.levels[key] }}</span>
          </span>
          <span class="description">{{ item(key).description }}</span>
          <span v-if="done(key)" class="cost"><Check :size="13"/>已习得</span>
          <span v-else-if="lock(g, key)" class="cost"><LockKeyhole :size="12"/>{{ lock(g, key) }}</span>
          <span v-else class="cost"><component :is="usesInsight(key) ? Gem : Cpu" :size="13"/>
            {{ short(price(g, key)) }} {{ usesInsight(key) ? '洞察' : 'CP' }}
            <ArrowUp v-if="affordable(g, key)" class="buy-mark" :size="16"/>
          </span>
        </span>
      </button>
    </div>
  </section>
</template>

<style scoped>
.upgrade-panel { display: flex; flex-direction: column; max-height: inherit; }
.panel-title, h2, .shop-tabs, .shop-tabs button, .upgrade, .upgrade-head, .cost, .income, .inline-note { display: flex; align-items: center; }
.panel-title { justify-content: space-between; padding: 19px 19px 12px; gap: 10px; }
h2 { font-size: 17px; color: var(--paper); gap: 9px; letter-spacing: .08em; }
h2 svg { color: var(--gold); }
.income { gap: 6px; font-size: 13px; color: var(--gold); }
.shop-tabs { margin: 0 11px; padding: 0 4px; border-bottom: 1px solid var(--line); }
.shop-tabs button {
  position: relative;
  justify-content: center; gap: 4px; flex: 1;
  font-size: 13.5px; letter-spacing: .06em;
  padding: 10px 0 12px; color: #c3cee2;
  border-bottom: 2px solid transparent;
}
.shop-tabs button:disabled { color: #8292ac; }
.shop-tabs button[aria-pressed=true] { border-bottom-color: var(--gold); color: var(--gold); }
.shop-tabs i { width: 5px; height: 5px; border-radius: 50%; background: var(--gold); position: absolute; right: 11%; top: 8px; box-shadow: 0 0 6px #ffe3ad; }
.upgrade-list { overflow-y: auto; overscroll-behavior: contain; padding: 12px; min-height: 0; }
.upgrade {
  background: linear-gradient(120deg,#1729448c,#10203b61);
  border: 1px solid #a4bee227;
  width: 100%;
  gap: 12px;
  text-align: left;
  position: relative;
  border-radius: 7px;
  padding: 12px 12px 10px;
  align-items: flex-start;
  color: #c8d5ec;
}
.upgrade + .upgrade { margin-top: 8px; }
.seal {
  width: 32px; height: 32px;
  flex-shrink: 0;
  display: grid; place-items: center;
  border: 1px solid #aac7ed40; border-radius: 50%;
  color: #adc5ed;
  background: #0e1d33;
}
.upgrade-head { gap: 6px; line-height: 1.4; }
.upgrade-content { flex: 1; }
.upgrade strong { font-weight: 500; font-size: 14px; letter-spacing: .06em; }
.level { font-size: 11px; color: var(--muted); }
.description { display: block; color: #abbbd4; font-size: 12.5px; line-height: 1.6; margin: 4px 0 6px; }
.cost { gap: 6px; font-size: 12px; color: #a8bad4; min-height: 17px; }
.affordable { background: linear-gradient(115deg,#423a2f8f,#15243bd9); border-color: #e3c18066; }
.affordable .seal, .affordable .cost { color: var(--gold); border-color: #ebc78369; }
.affordable strong { color: var(--paper); }
.affordable:hover { background: linear-gradient(125deg,#53432dc7,#16253b); border-color: var(--gold); }
.affordable .description { color: #d1d8e6; }
.focused { border-color: var(--amber); box-shadow: inset 0 0 20px #eec8860c; }
.done { border-color: transparent; background: transparent; }
.done .cost { color: #99cdbb; }
.done .description { display: none; }
.buy-mark { margin-left: auto; }
.inline-note { padding: 2px 2px 12px; font-size: 12px; gap: 6px; color: var(--muted); }
@media (max-height: 768px) {
  .upgrade { padding: 9px 10px; gap: 9px; }
  .description { margin: 2px 0 4px; }
  .panel-title { padding: 15px 16px 8px; }
}
</style>
