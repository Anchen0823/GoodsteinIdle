<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import {
  ArrowRight, BookOpen, Check, ChevronUp, CircleAlert, CircleCheck, Gauge, History, Hourglass,
  Layers, Orbit, Pause, Play, Settings, SlidersHorizontal, Sparkles, Trophy, Volume2, VolumeX, Waypoints, X,
} from '@lucide/vue'
import { DURATION, running, secondsToLastOmega } from './core/game.ts'
import { balance, item, velocity, type Shop } from './core/economy.ts'
import { clock, decreasing, short, timeText } from './core/format.ts'
import { ENGINE, exact, group, ordinal, readout, SECOND } from './core/math.ts'
import { useSession } from './ui/session.ts'
import { nextTask, recommended, verb, type Panel } from './ui/content.ts'
import { play } from './ui/sound.ts'
import Astrolabe from './ui/Astrolabe.vue'
import Formula from './ui/Formula.vue'
import StarField from './ui/StarField.vue'
import StatePanel from './ui/StatePanel.vue'
import UpgradePanel from './ui/UpgradePanel.vue'
import Overlay from './ui/Overlay.vue'

const session = useSession()
const { g, panel, state, message, local, pulse, notify, save, click, purchase } = session
const shop = ref<Shop>('基础')
const nav = [
  { label: '演算台', icon: Orbit, id: null },
  { label: '定理树', icon: Waypoints, id: 'theory' },
  { label: '成就', icon: Trophy, id: 'awards' },
  { label: '数学手册', icon: BookOpen, id: 'manual' },
] as const
const intro = computed(() => state.value === 'origin')
const ending = computed(() => ['one', 'finite', 'fading', 'zero'].includes(state.value))
const active = computed(() => !intro.value && !ending.value)
const symbols = computed(() => exact(g))
const replay = ref<number | null>(null)
const movie = computed(() => state.value === 'fading' || replay.value !== null)
const completed = computed(() => state.value === 'zero' && !movie.value)
const progress = computed(() => (replay.value ?? g.flare) / DURATION)
const daylight = computed(() => completed.value ? 1 : Math.max(0, (progress.value - .59) / .41) ** 2)
const center = computed(() => movie.value ? decreasing(progress.value) : readout(g))
let movieTimer = 0
function stopReplay() {
  clearInterval(movieTimer)
  replay.value = null
}
function playAgain() {
  const start = performance.now()
  replay.value = 0
  movieTimer = window.setInterval(() => {
    replay.value = (performance.now() - start) / 1000
    if (replay.value >= DURATION) {
      stopReplay()
      if (g.sound) play('finish')
      pulse.value++
    }
  }, 60)
}
function next() {
  if (replay.value !== null) stopReplay()
  else click()
}
const base = computed(() => readout(g, true, 9))
const expression = computed(() => {
  if (g.b === ENGINE) return symbols.value.expression
  if (g.b === SECOND + 1) return group(SECOND) + '·(b + 1)'
  const full = symbols.value.expression
  if (full.length > 19) return ordinal(g).replaceAll('ω', 'b').replace(/(b²?)·([0-9,]+)/g, '$2·$1')
  return full
})
const target = computed(() => recommended(g))
const targetShop = computed(() => target.value ? item(target.value).shop : null)
const lines = computed(() => movie.value ? ['无限已经耗尽', '现在，只剩下有限。'] : nextTask(g))
const rotating = computed(() => Math.min(g.b - 2, 21) * 3 + Math.log2(Math.max(1, g.b / 23)) * 6 + Math.log2(g.folded + 1) * 5)
const currentTitle = computed(() => completed.value ? '第一章完成' :
  movie.value ? '有限归纳法' : '第一章 · 有限的尽头')
const pausedAtChoice = computed(() => !running(g))

function open(id: Panel | null) {
  if (panel.value === 'other') return
  if (replay.value !== null) stopReplay()
  if (id === 'shop' && targetShop.value) shop.value = targetShop.value
  panel.value = id
}
function toggleSound() {
  g.sound = !g.sound
  if (g.sound) play('buy')
  notify(g.sound ? '音效已开启' : '音效已关闭')
  save()
}
function toggleRun() {
  g.auto.run = !g.auto.run
  save()
}
function keyboard(e: KeyboardEvent) {
  if (panel.value || e.ctrlKey || e.altKey || e.metaKey || e.repeat) return
  if (e.code === 'Space' && !(e.target instanceof HTMLElement && e.target.matches('input, textarea, select, a, button:focus-visible'))) {
    e.preventDefault()
    next()
  }
}
watch(state, n => {
  if (n === 'engine') shop.value = '引擎'
  if (n === 'origin') shop.value = '基础'
}, { immediate: true })
watch(targetShop, (n, was) => {
  if ((n === '洞察' && was !== '洞察') || n === '引擎') shop.value = n
})
onMounted(() => window.addEventListener('keydown', keyboard))
onUnmounted(() => {
  stopReplay()
  window.removeEventListener('keydown', keyboard)
})
</script>

<template>
  <div class="tableau" :class="{ active, ending, intro, still: !g.motion, fading: movie, summit: state === 'second', completed }">
    <div class="landscape" aria-hidden="true"></div>
    <div v-if="ending" class="dawn" :style="{opacity: daylight}" aria-hidden="true"></div>
    <StarField :motion="g.motion" :intense="state === 'engine' && g.folded > 100000" :fading="movie ? progress : 0"/>
    <header class="masthead">
      <button class="wordmark" aria-label="Goodstein Idle 演算台" @click="open(null)">
        <img src="/mark.svg" alt="" width="45" height="45" /><span>Goodstein Idle</span>
      </button>
      <nav aria-label="主导航">
        <button v-for="entry in nav" :key="entry.label" :class="{ chosen: panel === entry.id }" :aria-current="panel === entry.id ? 'page' : undefined" @click="open(entry.id)">
          <component :is="entry.icon" :size="19"/><span>{{ entry.label }}</span>
        </button>
      </nav>
      <div class="utilities">
        <button class="saved" aria-label="管理存档" title="管理存档" @click="open('saved')">
          <CircleCheck v-if="local" :size="16"/><CircleAlert v-else :size="16"/><span>{{ local ? '已保存' : '未保存' }}</span>
        </button>
        <i></i>
        <button class="icon" :aria-label="g.sound ? '关闭音效' : '开启音效'" :title="g.sound ? '关闭音效' : '开启音效'" @click="toggleSound">
          <Volume2 v-if="g.sound" :size="21"/><VolumeX v-else :size="21"/>
        </button>
        <button class="icon" aria-label="设置" title="设置" @click="open('settings')"><Settings :size="21"/></button>
      </div>
    </header>

    <div class="stage">
      <aside v-if="active" class="wing left-wing">
        <StatePanel :g="g" @open="open"/>
      </aside>
      <main>
        <div class="chapter"><i></i><h1 class="song">{{ currentTitle }}</h1><i></i></div>
        <button v-if="active" class="mobile-resources" @click="open('stats')">
          <Gauge :size="15"/>{{ short(Math.floor(g.cp)) }} CP
          <template v-if="g.levels.analysis"><span>·</span><Sparkles :size="15"/>{{ short(balance(g)) }} 洞察</template>
        </button>
        <Astrolabe :value="center" :focus="movie ? '归零演示' : '当前自然数'" :pulse="pulse" :phase="rotating" :motion="g.motion" :final="completed"/>
        <template v-if="ending">
          <div class="ending-script">
            <h2 class="song">{{ lines[0] }}</h2>
            <p v-if="completed">共 <Formula :text="symbols.steps"/> 步，历时 {{ timeText(g.elapsed) }}</p>
            <p v-else>{{ lines[1] }}</p>
            <p v-if="completed" class="learned"><Check :size="15"/> 永久习得 · 二阶折叠</p>
          </div>
        </template>
        <template v-else>
          <button class="readings" title="查看精确表达式与演算记录" aria-label="当前进制与表达式，查看演算记录" @click="open('log')">
            <span class="reading" :class="{ extended: base.approx }">
              <small>当前进制</small><span class="value"><i v-if="base.approx">≈ </i><Formula :text="base.text"/></span>
            </span>
            <span class="split"></span>
            <span class="reading" :class="{ lengthy: expression.length > 10 }">
              <small>当前表达式</small><span class="value"><Formula :text="expression"/></span>
            </span>
          </button>
          <button v-if="active" class="mobile-hint" @click="open('stats')">
            <template v-if="state === 'engine'">{{ short(velocity(g)) }} ω/秒 · {{ running(g) ? '预计 ' + timeText(secondsToLastOmega(g)) : '已暂停' }}</template>
            <template v-else-if="!g.levels.analysis || state === 'tail'">{{ lines[0] }}</template>
            <template v-else>剩余序数 <Formula :text="ordinal(g)"/></template>
          </button>
        </template>

        <div class="primary-block">
          <button class="primary" data-action="advance" :class="{ skip: movie }" @click="next">
            <span class="primary-inner"><span class="song">{{ movie ? '跳过演出' : verb(g) }}</span><ArrowRight :size="22" stroke-width="1.6"/></span>
          </button>
          <div v-if="active" class="control-row">
            <button class="autorun" :class="{ on: g.auto.run }" :aria-pressed="g.auto.run" @click="toggleRun">
              <Pause v-if="g.auto.run" :size="13" fill="currentColor"/><Play v-else :size="13" fill="currentColor"/>
              {{ g.auto.run ? (pausedAtChoice ? '等待操作' : '自动演算中') : '恢复自动演算' }}
            </button>
            <span></span>
            <button class="auto-settings" @click="open('auto')"><SlidersHorizontal :size="15"/>自动化</button>
          </div>
          <div v-else-if="completed" class="control-row">
            <button @click="open('theory')">查看新定理</button><span></span><button @click="open('log')">回顾演算</button><span></span><button @click="playAgain">重看归零</button>
          </div>
          <div v-else-if="intro" class="key-hint">或按下 <kbd>Space</kbd> 键</div>
        </div>
        <div v-if="active" class="mobile-bar">
          <button @click="open('stats')"><Layers :size="17"/>演算状态</button>
          <button :class="{ ready: targetShop }" @click="open('shop')"><Sparkles :size="17"/>{{ targetShop === '洞察' ? '洞察升级' : targetShop === '引擎' ? '指数引擎' : '研究升级' }}<i v-if="targetShop"></i></button>
        </div>
      </main>
      <aside v-if="active" class="wing right-wing">
        <UpgradePanel v-model:shop="shop" :g="g" :recommended="target" @buy="purchase"/>
      </aside>
    </div>

    <footer>
      <button class="history-link" @click="open('log')"><History :size="17"/>演算记录<ChevronUp :size="14"/></button>
      <button v-if="g.reserve >= 1 && active" class="bank-link" @click="open('auto')"><Hourglass :size="15"/>时间储备 {{ timeText(g.reserve) }} · {{ g.speed }}×</button>
      <p v-else-if="intro" class="motto song">万物皆有终点，哪怕它看起来正在走向无穷。</p>
      <p v-else-if="active" class="foot-note">{{ state === 'engine' ? '自然数约 ' + group(center.size) + ' 位' : '已执行 ' + symbols.steps + ' 步' }}</p>
      <button class="clock" @click="open('log')" title="现实耗时"><Hourglass :size="16"/>{{ clock(g.elapsed) }}</button>
    </footer>

    <Transition name="toast"><div v-if="message && !panel" role="status" class="toast"><Sparkles :size="17"/>{{ message }}<button aria-label="关闭通知" @click="message = ''"><X :size="14"/></button></div></Transition>
    <Overlay v-if="panel" :id="panel" :session="session" @open="open">
      <StatePanel v-if="panel === 'stats'" :g="g" @open="open"/>
      <UpgradePanel v-if="panel === 'shop'" v-model:shop="shop" :g="g" :recommended="target" @buy="purchase"/>
    </Overlay>
  </div>
</template>
