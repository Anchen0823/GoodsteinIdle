<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { ArrowRight, BookOpen, Check, CircleHelp, CirclePause, Clock3, Flag, Gem, History, Pause, Play, Rocket, RotateCcw, Save, Settings, SlidersHorizontal, Trophy, Zap } from '@lucide/vue'
import { autoFactor, boostTime, BOOST_CYCLE, discovery, DURATION, running, secondsToLastOmega } from './core/game.ts'
import { balance, capacity, chargeCost, frequency, production, velocity } from './core/economy.ts'
import { clock, decreasing, short, timeText } from './core/format.ts'
import { digits, group, readout, resolved, SECOND, SUMMIT } from './core/math.ts'
import { useSession } from './ui/session.ts'
import { actionGain, actionName, hint, type Panel } from './ui/content.ts'
import { currentNote } from './ui/guide.ts'
import ChargeRing from './ui/ChargeRing.vue'
import UpgradePanel from './ui/UpgradePanel.vue'
import Overlay from './ui/Overlay.vue'

const session = useSession()
const {g, panel, state, message, local, pulse, save, click, purchase, boost, continuePlay} = session
const lesson = computed(() => discovery(g))
const warm = computed(() => g.b < SUMMIT)
const mid = computed(() => state.value === 'descent')
const engine = computed(() => state.value === 'engine')
const replay = ref<number|null>(null)
const movie = computed(() => state.value === 'fading' || replay.value !== null)
const won = computed(() => state.value === 'zero' && !movie.value)
const normal = computed(() => !lesson.value && (warm.value || mid.value || engine.value))
const note = computed(() => currentNote(g))
const count = computed(() => resolved(g.b))
const data = computed(() => mid.value ? digits(g.b) : null)
const number = computed(() => movie.value ? decreasing((replay.value ?? g.flare)/DURATION) : readout(g))
const automatic = computed(()=> running(g))
const factor = computed(()=> autoFactor(g))
const income = computed(()=> !g.auto.run && warm.value ? 0 : production(g) * factor.value)
const speed = computed(()=> engine.value ? velocity(g) * factor.value : frequency(g) * factor.value)
const caption = computed(() => {
  if (movie.value) return '正在归零'
  if (won.value) return '第一章完成'
  if (warm.value) return (g.b-2)+' / 21 圈'
  if (state.value === 'summit') return '21 / 21 圈'
  if (mid.value) return '已清 ' + count.value + ' / 23 组'
  if (engine.value) return automatic.value ? '还需 ' + timeText(secondsToLastOmega(g)) : '已暂停'
  if (state.value === 'second') return '第一层完成'
  if (state.value === 'tail') return '第二层'
  return state.value === 'one' ? '剩 1 组' : '剩 0 组'
})
const progress = computed(() => {
  if (warm.value) return g.charge / chargeCost(g)
  if (mid.value && data.value) {
    const total = g.b<=47 ? 23 : 48*2**(22-data.value.c)-1
    return 1 - data.value.d / total
  }
  if (engine.value) return g.folded/(SECOND-1)
  if (movie.value) return Math.max(0,1-(replay.value??g.flare)/DURATION)
  return 1
})
const subline = computed(()=>{
  if(warm.value) {
    if(!g.levels.charger) return '点击或长按，充满一圈数字就会变化'
    return '本圈充能  ' + short(g.charge) + ' / ' + group(chargeCost(g))
  }
  if(mid.value && data.value) {
    if(g.levels.autoFold) return '每秒自动消除 ' + factor.value + ' 组'
    if(g.levels.induction) return '已解锁一键清空'
    return '还剩 ' + short(data.value.d) + ' 点  ·  每秒处理 ' + short(speed.value * (g.auto.compress ? capacity(g):1)) + ' 点'
  }
  return '剩余 ' + short(SECOND-g.folded) + ' 组  ·  ' + short(speed.value) + ' 组/秒'
})
const busy = computed(()=>g.boost>0 && boostTime(g)>0)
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
  if(g.motion && gain && normal.value){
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
  else if(lesson.value)continuePlay()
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
  <div class="game" :class="{ accelerated: busy, later:engine, cleared:won, still:!g.motion }">
    <header>
      <div class="topbar">
        <div class="wordmark"><img src="/mark.svg" width="31" height="31" alt="">Goodstein <b>Idle</b></div>
        <nav>
          <button aria-label="成就" title="成就" @click="open('awards')"><Trophy/><span>成就</span></button>
          <button aria-label="玩法与词典" title="玩法与词典" @click="open('help')"><BookOpen/><span>玩法与词典</span></button>
          <button aria-label="设置" title="设置" @click="open('settings')"><Settings/><span>设置</span></button>
        </nav>
      </div>
    </header>
    <main :class="{ending:movie || won}">
      <div class="play">
        <div v-if="!movie && !won" class="phase">{{ warm ? '第一章  ·  从 4 到 0' : engine ? '第二层  ·  指数引擎' : mid ? '第一层  ·  清除 23 组' : '第一章  ·  从 4 到 0' }}</div>
        <div class="ring-zone" :class="{playable: normal}" @pointerdown="begin" @click="tap" @contextmenu.prevent>
          <ChargeRing :number="number" :progress="progress" :caption="caption" :segments="mid?23:21" :filled="warm?g.b-2:mid?count:engine?Math.floor(progress*21):21" :motion="g.motion" :fresh="g.b===2" :pulse="pulse" :final="won"/>
          <b v-for="f in floaters" :key="f.id" class="floating" :style="{right: (6+(f.id%3)*6)+'%'}">{{ f.text }}</b>
        </div>
        <template v-if="normal">
          <div class="control">
            <button class="primary tap" data-action="advance" @pointerdown="begin" @click="tap" @contextmenu.prevent>
              <Zap :size="19" fill="currentColor"/>{{ actionName(g) }} <strong v-if="actionGain(g)">{{ actionGain(g) }}</strong>
            </button>
            <button v-if="!warm" class="boost" :class="{on:busy}" :disabled="g.boost>0 || !automatic" title="8 秒内自动推进和产出都变为 3 倍，每 90 秒可用一次" @click="boost">
              <Rocket :size="17"/>{{ busy ? '3× · '+Math.ceil(boostTime(g))+'s' : g.boost>0 ? Math.ceil(g.boost)+' 秒' : '超频 ×3' }}
              <i :style="{width:(1-g.boost/BOOST_CYCLE)*100+'%'}"></i>
            </button>
          </div>
          <p class="under">{{ subline }}</p>
        </template>
        <template v-if="movie">
          <button class="quiet" @click="next">跳过演出</button>
        </template>
        <template v-else-if="won">
          <h1>从 4 到 0，用了 {{ timeText(g.elapsed) }}</h1>
          <p>已掌握二阶折叠，可以带到下一章。</p>
          <button class="primary" @click="next">从 5 开始 <ArrowRight :size="18"/></button>
          <div class="more"><button @click="open('log')">回顾进度</button><button @click="open('theory')">查看新能力</button><button @click="replayEnding"><RotateCcw :size="14"/>重播</button></div>
        </template>
      </div>
      <div v-if="normal" class="dashboard">
        <div class="balances">
          <button @click="open('help')" aria-label="算力说明">
            <span><Zap :size="17" fill="currentColor"/>算力</span>
            <div class="amount">{{ short(Math.floor(g.cp)) }}<small v-if="income">+{{ short(income,2) }}/秒</small></div>
          </button>
          <button class="insight" v-if="count>0" @click="open('help')" aria-label="洞察说明">
            <span><Gem :size="16"/>洞察</span>
            <div class="amount">{{ short(balance(g)) }}</div>
          </button>
          <button v-if="g.levels.charger || !warm" class="mini" :title="g.auto.run?'暂停自动运转':'恢复自动运转'" :aria-label="g.auto.run?'暂停自动运转':'恢复自动运转'" @click="toggle">
            <Pause v-if="g.auto.run"/><Play v-else/>
          </button>
        </div>
        <p class="objective"><Flag :size="16"/>{{ hint(g) }}</p>
        <UpgradePanel :g="g" @buy="purchase" @expand="open('shop')"/>
        <div v-if="!warm" class="aux">
          <button @click="open('auto')"><SlidersHorizontal/>自动化</button>
          <button @click="open('stats')"><CircleHelp/>进度详情</button>
        </div>
      </div>
      <section v-else-if="!movie&&!won" class="discovery" aria-live="polite">
        <span><CirclePause :size="16"/>{{ note.badge }}</span>
        <h1>{{ note.title }}</h1>
        <p>{{ note.text }}</p>
        <div class="example" v-if="note.example">{{ note.example }}</div>
        <button class="primary" data-action="next" @click="next">{{ note.action || actionName(g) }}<ArrowRight :size="18"/></button>
        <small>进度已停在这里，准备好再继续。</small>
      </section>
    </main>
    <footer>
      <button @click="open('saved')" :class="{warn: !local}" aria-label="管理存档"><Save v-if="!local"/><Check v-else/>{{ local ? '已保存' : '未保存' }}</button>
      <button v-if="g.reserve>=1 && !won" @click="open('auto')" class="reserve"><Clock3/>储备 {{ timeText(g.reserve) }} · {{ g.speed }}×</button>
      <button v-else @click="open('log')"><History/>记录</button>
      <button class="clock" @click="open('log')">{{ clock(g.elapsed) }}</button>
    </footer>
    <div class="toast" role="status" v-if="message&&!panel"><Check :size="15"/>{{ message }}</div>
    <Overlay v-if="panel" :id="panel" :session="session" @open="open">
      <UpgradePanel v-if="panel==='shop'" full :g="g" @buy="purchase"/>
      <div v-if="panel==='stats'" class="slab">
        <h3>{{ engine ? '第二层' : '第一层' }} · {{ automatic ? '自动运转中' : '等待操作' }}</h3>
        <p v-if="data">剩余 {{ data.c }} 组和 {{ group(data.d) }} 点。每清空一组，就会赚到洞察。</p>
        <p v-if="engine">剩余 {{ group(SECOND-g.folded) }} 组。按当前速度每秒能消除 {{ short(speed) }} 组。</p>
        <p>超频会让自动推进和产出变成 3 倍，持续 8 秒。每运转 90 秒可用一次。</p>
        <div class="actions"><button class="secondary" @click="open('log')">演算记录</button><button class="secondary" @click="open('theory')">定理树</button></div>
      </div>
    </Overlay>
  </div>
</template>
