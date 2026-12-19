<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { ArrowRight, BookOpen, Check, ChevronRight, CircleHelp, Clock3, FastForward, Gem, History, Pause, Play, RotateCcw, Save, Settings, SlidersHorizontal, Telescope, Trophy, Zap } from '@lucide/vue'
import { autoFactor, boostTime, BOOST_CYCLE, DURATION, running, secondsToLastOmega } from './core/game.ts'
import { balance, chargeCost, production, velocity } from './core/economy.ts'
import { clock, decreasing, short, timeText } from './core/format.ts'
import { digits, ENGINE, group, ordinal, readout, resolved, SECOND, SUMMIT } from './core/math.ts'
import { useSession } from './ui/session.ts'
import { actionGain, actionName, example, hint, type Panel } from './ui/content.ts'
import ChargeRing from './ui/ChargeRing.vue'
import Formula from './ui/Formula.vue'
import UpgradePanel from './ui/UpgradePanel.vue'
import Overlay from './ui/Overlay.vue'

const session = useSession()
const {g, panel, state, message, local, pulse, save, click, purchase, boost} = session
const warm = computed(() => g.b < SUMMIT)
const mid = computed(() => state.value === 'descent')
const engine = computed(() => state.value === 'engine')
const replay = ref<number|null>(null)
const movie = computed(() => state.value === 'fading' || replay.value !== null)
const won = computed(() => state.value === 'zero' && !movie.value)
const normal = computed(() => !movie.value && !won.value)
const count = computed(() => resolved(g.b))
const number = computed(() => movie.value ? decreasing((replay.value ?? g.flare)/DURATION) : readout(g))
const automatic = computed(() => running(g))
const factor = computed(() => autoFactor(g))
const income = computed(() => !g.auto.run ? 0 : production(g) * factor.value)
const speed = computed(() => velocity(g) * factor.value)
const caption = computed(() => {
  if (movie.value) return '正在归零'
  if (won.value) return '第一章完成'
  if (warm.value) return (g.b-2) + ' / 21 步'
  if (engine.value) return automatic.value ? '还需约 ' + timeText(secondsToLastOmega(g)) : '手动折叠'
  if (g.b >= SECOND) return g.b === ENGINE ? '最后一步' : '二阶借位'
  return '进制 ' + group(g.b)
})
const progress = computed(() => {
  if (movie.value) return Math.max(0,1-(replay.value ?? g.flare)/DURATION)
  if (warm.value) return g.charge / chargeCost(g)
  if (mid.value) {
    const { c,d } = digits(g.b)
    const total = g.b <= 47 ? 23 : 48*2**(22-c)-1
    return 1 - d / total
  }
  // Two different readings. The inner arc responds at every order of
  // magnitude, while the outer divisions represent the exact proportion.
  if (engine.value) return Math.log1p(g.folded) / Math.log(SECOND)
  return 1
})
const fraction = computed(() => warm.value ? (g.b - 2) / 21 :
  mid.value ? count.value / 23 : engine.value ? g.folded / (SECOND - 1) : 1)
const busy = computed(() => boostTime(g) > 0)
const line = computed(() => {
  if (message.value) return message.value
  return hint(g) || (short(speed.value) + ' ω / 秒  ·  已折叠 ' + short(g.folded) + ' ω')
})
const floaters = ref<{id:number;text:string}[]>([])
let nextId = 0
let replayTimer = 0
let holdTimer = 0
let repeatTimer = 0
let didRepeat = false
function stopHold(){
  clearTimeout(holdTimer)
  clearInterval(repeatTimer)
  holdTimer=repeatTimer=0
}
function stopReplay(){
  clearInterval(replayTimer)
  replay.value = null
}
function replayEnding(){
  const start=performance.now()
  replay.value=0
  replayTimer=window.setInterval(()=>{
    replay.value=(performance.now()-start)/1000
    if(replay.value>=DURATION) stopReplay()
  },60)
}
function open(id:Panel|null){
  if(panel.value==='other')return
  stopHold()
  stopReplay()
  panel.value=id
}
function push(){
  if(panel.value || !normal.value) return
  const gain=actionGain(g)
  click()
  if(g.motion && gain && normal.value && gain.length < 12){
    const id=nextId++
    floaters.value.push({id,text:gain})
    setTimeout(()=>{floaters.value=floaters.value.filter(f=>f.id!==id)},670)
  }
}
function begin(){
  if(!normal.value || panel.value || holdTimer)return
  didRepeat=false
  holdTimer=window.setTimeout(()=>{
    didRepeat=true
    push()
    if(normal.value) repeatTimer=window.setInterval(push,300)
  },330)
}
function tap(e:MouseEvent){
  if(!didRepeat || !e.detail)push()
  didRepeat=false
}
function keydown(e:KeyboardEvent){
  if(e.code!=='Space'||e.altKey||e.ctrlKey||e.metaKey||panel.value||!normal.value)return
  if(e.target instanceof HTMLElement && e.target.matches('input, select, a, button:focus-visible'))return
  e.preventDefault()
  if(!e.repeat){push();begin()}
}
function next(){
  if(replay.value!==null)stopReplay()
  else click()
}
function toggle(){
  g.auto.run=!g.auto.run
  save()
}
watch(normal,()=>{stopHold();floaters.value=[]})
onMounted(()=>{
  window.addEventListener('pointerup',stopHold)
  window.addEventListener('pointercancel',stopHold)
  window.addEventListener('blur',stopHold)
  window.addEventListener('keydown',keydown)
  window.addEventListener('keyup',stopHold)
  document.addEventListener('visibilitychange',stopHold)
})
onUnmounted(()=>{
  stopReplay()
  stopHold()
  window.removeEventListener('pointerup',stopHold)
  window.removeEventListener('pointercancel',stopHold)
  window.removeEventListener('blur',stopHold)
  window.removeEventListener('keydown',keydown)
  window.removeEventListener('keyup',stopHold)
  document.removeEventListener('visibilitychange',stopHold)
})
</script>

<template>
  <div class="game" :class="{ accelerated:busy, later:engine, cleared:won, sunrise:movie, still:!g.motion }">
    <header class="topbar">
      <div class="wordmark"><img src="/mark.svg" width="36" height="36" alt=""/>Goodstein <i>Idle</i></div>
      <nav aria-label="游戏菜单">
        <button aria-label="定理树" title="定理树" @click="open('theory')"><Telescope/></button>
        <button aria-label="成就" title="成就" @click="open('awards')"><Trophy/></button>
        <button aria-label="玩法与词典" title="玩法与词典" @click="open('help')"><BookOpen/></button>
        <button aria-label="设置" title="设置" @click="open('settings')"><Settings/></button>
      </nav>
    </header>
    <main :class="{ending:movie || won}">
      <section class="play" aria-label="演算">
        <div class="phase">{{ won ? '第一章 · 有限的尽头' : engine ? '第一章 · 指数引擎' : '第一章 · 从 4 到 0' }}</div>
        <div class="ring-zone" :class="{playable: normal}" @pointerdown="begin" @click="tap" @contextmenu.prevent>
          <ChargeRing :number="number" :progress="progress" :fraction="fraction" :caption="caption"
            :segments="warm ? 21 : mid ? 23 : 48" :pulse="pulse" :motion="g.motion" :final="won"/>
          <b v-for="f in floaters" :key="f.id" class="floating" :style="{right: (7+(f.id%3)*5)+'%'}">{{ f.text }}</b>
        </div>
        <button v-if="g.levels.analysis" class="reading ordinal" :class="{long:ordinal(g).length>20}" title="序数是怎样下降的？" @click="open('stats')">
          <span>{{ movie ? '归零演示' : '当前序数' }}</span><Formula :text="movie ? number.text : ordinal(g)"/><CircleHelp :size="15"/>
        </button>
        <button v-else-if="warm" class="reading" aria-label="查看换底过程" @click="open('manual')">
          <Formula :text="example(g.b)"/><CircleHelp :size="15"/>
        </button>
        <template v-if="normal">
          <div class="control">
            <button class="primary tap" data-action="advance" @pointerdown="begin" @click="tap" @contextmenu.prevent>
              <span>{{ actionName(g) }}</span><strong v-if="actionGain(g)">{{ actionGain(g) }}</strong>
            </button>
            <button v-if="mid || engine" class="boost" :class="{on:busy}" :disabled="g.boost>0 || !automatic" title="8 秒内自动推进和产出变为 3 倍，每 90 秒可用一次" @click="boost">
              <FastForward :size="15"/>{{ busy ? '3× · '+Math.ceil(boostTime(g))+'s' : g.boost>0 ? Math.ceil(g.boost)+' 秒' : '超频 ×3' }}
              <i :style="{width:(1-g.boost/BOOST_CYCLE)*100+'%'}"></i>
            </button>
          </div>
          <p class="under" :class="{notice:message}">{{ line }}</p>
          <span class="sr-only" role="status">{{ message }}</span>
        </template>
        <template v-else-if="movie">
          <button class="quiet" @click="next">跳过演出</button>
        </template>
        <template v-else>
          <h1>从 4 到 0 · {{ timeText(g.elapsed) }}</h1>
          <p>已掌握二阶折叠</p>
          <button class="primary" @click="next">从 5 开始 <ArrowRight :size="18"/></button>
          <div class="more"><button @click="open('log')">演算记录</button><button @click="open('theory')">查看定理</button><button @click="replayEnding"><RotateCcw :size="14"/>重播</button></div>
        </template>
      </section>
      <section v-if="normal" class="dashboard" :class="{first:warm && !g.levels.charger}" aria-label="算力与升级">
        <div class="balances">
          <button @click="open('help')" aria-label="算力说明">
            <Zap/>算力 <b>{{ short(Math.floor(g.cp)) }}</b><small v-if="income">+{{ short(income,2) }}/秒</small>
          </button>
          <button v-if="count>0" class="insight" @click="open('help')" aria-label="洞察说明">
            <Gem/>洞察 <b>{{ short(balance(g)) }}</b>
          </button>
          <div class="tools">
            <button v-if="g.levels.charger || !warm" :title="g.auto.run?'暂停自动运转':'恢复自动运转'" :aria-label="g.auto.run?'暂停自动运转':'恢复自动运转'" @click="toggle">
              <Pause v-if="g.auto.run"/><Play v-else/>
            </button>
            <button v-if="!warm" title="自动化" aria-label="自动化" @click="open('auto')"><SlidersHorizontal/></button>
            <button v-if="!warm" @click="open('shop')">全部升级<ChevronRight/></button>
          </div>
        </div>
        <UpgradePanel v-if="g.b < SECOND || engine" :g="g" @buy="purchase"/>
      </section>
    </main>
    <footer>
      <button @click="open('saved')" :class="{warn: !local}" aria-label="管理存档"><Save v-if="!local"/><Check v-else/>{{ local ? '已保存' : '未保存' }}</button>
      <button v-if="g.reserve>=1 && !won" @click="open('auto')" class="reserve"><Clock3/>储备 {{ timeText(g.reserve) }} · {{ g.speed }}×</button>
      <button @click="open('log')" class="clock" aria-label="演算记录"><History/>记录 · {{ clock(g.elapsed) }}</button>
    </footer>
    <Overlay v-if="panel" :id="panel" :session="session" @open="open">
      <UpgradePanel v-if="panel==='shop'" full :g="g" @buy="purchase"/>
      <template v-if="panel==='stats'">
        <div class="slab lesson">
          <h3>当前序数　<Formula :text="ordinal(g)"/></h3>
          <p v-if="won">序数和自然数一起抵达了零。</p>
          <p v-else-if="engine">每秒折叠 {{ automatic ? short(speed) : 0 }} 个 ω。内圈按数量级增长，外圈表示实际完成比例 {{ (fraction*100).toFixed(3) }}%。时间按当前速度估算。</p>
          <p v-else>把表示进制的数都换成同一个符号 ω。这样，换底不会再让它变大，每次减一却都会让它变小。</p>
        </div>
        <div class="lesson">
          <h3>数字在涨，为什么离零更近？</h3>
          <p>第 21 步之后，进制从 23 变为 24。</p>
          <div class="comparison"><span>自然数</span><Formula text="1,058 → 1,151"/><span>序数</span><Formula text="ω²·2 → ω² + ω·23 + 23"/></div>
          <p>从左往右比。ω² 的系数从 2 降到 1，后面再多的 ω 也补不回这一个 ω²。</p>
          <p>ω 读作欧米伽，比任何有限自然数都大。先减末尾的整数，减完再向左借位。序数不能一直严格下降，所以终会归零。</p>
        </div>
        <div class="actions"><button class="secondary" @click="open('manual')">逐步试算</button><button class="secondary" @click="open('log')">演算记录</button></div>
      </template>
    </Overlay>
  </div>
</template>
