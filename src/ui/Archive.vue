<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import {
  Activity, Aperture, ArrowDown, ArrowLeft, ArrowRight, Atom, BadgeCheck, Binary, Boxes, BrainCircuit,
  Check, ChevronLeft, ChevronRight, CircleDot, Compass, Crown, Download, Flame, Gem, Infinity, Layers,
  Lightbulb, LockKeyhole, Orbit, Rocket, RotateCcw, ScrollText, Sparkles, Star, Telescope, Timer, Zap,
} from '@lucide/vue'
import type { Game } from '../core/game.ts'
import { exact, group, natural, ordinal, origin } from '../core/math.ts'
import { badges, lessons, milestones, trial } from '../core/archive.ts'
import { exampleBase, type Panel } from './content.ts'
import Formula from './Formula.vue'

const props = defineProps<{ id: Panel; g: Game }>()
const emit = defineEmits<{ save: []; open: [id: Panel] }>()
const lit = computed(() => lessons.map(l => l.open(props.g)))
const selection = ref(Math.max(0, lit.value.lastIndexOf(true)))
const current = computed(() => lessons[selection.value])
const details = ref<HTMLElement>()
function select(i: number) {
  selection.value = i
  if (window.innerWidth <= 700) nextTick(() => details.value?.scrollIntoView({ block: 'nearest', behavior: props.g.motion ? 'smooth' : 'instant' }))
}
const icons = [Star, Activity, Zap, Timer, Telescope, Layers, Binary, Gem, Orbit, Compass, Rocket, Infinity, Lightbulb, Crown, Atom, Flame, Sparkles, Boxes, Aperture, CircleDot]
const won = computed(() => badges.map(b => b.open(props.g)))
const journal = ref(false)
const base = ref(exampleBase(props.g.b))
const p0 = computed(() => ({ ...origin(), b: base.value }))
const p1 = computed(() => ({ ...origin(), b: base.value + 1 }))
const newBase = computed(() => {
  if (base.value === 2) return '3³'
  const b = base.value + 1
  const terms: string[] = ['2·' + b + '²']
  if (base.value <= 5) terms.push('2·' + b)
  else if (base.value <= 11) terms.push(String(b))
  const rest = (base.value <= 5 ? 5 : base.value <= 11 ? 11 : 23) - base.value
  if (rest) terms.push(String(rest))
  return terms.join(' + ')
})
const row = computed(() => trial[props.g.preview] ?? trial[0])
function preview(delta: number) {
  props.g.preview = Math.max(0, Math.min(props.g.preview + delta, trial.length - 1))
  emit('save')
}
</script>

<template>
  <article v-if="id === 'theory'">
    <div class="book-title"><span>随演算解锁，永久保留</span><b>{{ lit.filter(Boolean).length }} / {{ lessons.length }} 已习得</b></div>
    <div class="theory-layout">
      <div class="tree">
        <svg class="paths" viewBox="0 0 320 460" preserveAspectRatio="none" aria-hidden="true">
          <path d="M160 28V94 M160 94V123H78V161 M160 123H242V161 M78 161V194H242V161 M160 194V429"/>
          <path v-if="lit[1]" d="M160 28V94" class="connected"/>
          <path v-if="lit[2]" d="M160 94V123H78V161" class="connected"/>
          <path v-if="lit[3]" d="M160 94V123H242V161" class="connected"/>
          <path v-if="lit[4]" d="M78 161V194H242V161 M160 194V229" class="connected"/>
          <path v-if="lit[5]" d="M160 229V295" class="connected"/>
          <path v-if="lit[6]" d="M160 295V363" class="connected"/>
          <path v-if="lit[7]" d="M160 363V429" class="connected"/>
        </svg>
        <button v-for="(lesson,i) in lessons" :key="lesson.name" :class="{known:lit[i], branched:i===2||i===3}"
          :aria-pressed="selection===i" @click="select(i)">
          <span class="glyph">{{ lesson.glyph }}</span>
          {{ lesson.name }}
          <Check v-if="lit[i]" :size="13"/><LockKeyhole v-else :size="12"/>
        </button>
      </div>
      <div class="theorem-panel" ref="details" :key="selection">
        <div class="page-meta"><span>定理 {{ String(selection + 1).padStart(2,'0') }}</span><span>{{ lit[selection] ? '已习得' : '待解锁' }}</span></div>
        <h3 class="song">{{ current.name }}</h3>
        <div class="theorem"><Formula :text="current.formula"/></div>
        <p class="body-text">{{ current.effect }}</p>
        <template v-if="lit[selection]">
          <p class="body-text">{{ current.why }}</p>
          <details>
            <summary>推导过程</summary>
            <p><Formula :text="current.proof" prose/></p>
          </details>
          <a v-if="current.lemma" class="proof" href="./proofs/Folds.lean" download><Download :size="15"/> Lean 4 · {{ current.lemma }}</a>
        </template>
        <div v-else class="unmet"><LockKeyhole :size="17"/>{{ current.require }}</div>
      </div>
    </div>
  </article>

  <article v-else-if="id === 'awards'">
    <div class="book-title">
      <div class="subtabs">
        <button :aria-pressed="!journal" @click="journal=false">成就</button>
        <button :aria-pressed="journal" @click="journal=true">里程碑</button>
      </div>
      <b v-if="journal">{{ milestones.filter(i => won[i]).length }} / {{ milestones.length }} 已抵达</b>
      <b v-else>{{ won.filter(Boolean).length }} / {{ badges.length }} 已获得</b>
    </div>
    <div v-if="journal" class="timeline">
      <div v-for="(id,i) in milestones" :key="id" :class="{ known:won[id] }">
        <div class="sign"><component :is="icons[id]" :size="20"/></div>
        <span><small>{{ String(i+1).padStart(2,'0') }}</small> {{ badges[id].name }}</span>
        <span>{{ badges[id].goal }}</span>
        <Check v-if="won[id]" :size="16"/><LockKeyhole v-else :size="14"/>
      </div>
    </div>
    <div v-else class="badges">
      <div v-for="(badge,i) in badges" :key="badge.name" :class="{known:won[i]}">
        <span class="sign"><component :is="icons[i]" :size="23"/></span>
        <span>{{ badge.name }}</span>
        <small>{{ badge.goal }}</small>
        <BadgeCheck v-if="won[i]" class="earned" :size="16"/><LockKeyhole v-else class="earned" :size="13"/>
      </div>
    </div>
  </article>

  <article v-else-if="id === 'manual'">
    <div class="book-title"><span>试算前 21 步 · 不影响进度</span><b>第 {{ base - 1 }} 步</b></div>
    <section class="experiment">
      <div class="pairs">
        <div>
          <small>进制 {{ base }}</small>
          <b>{{ group(natural(base)) }}</b>
          <Formula :text="exact(p0).expression"/>
          <span v-if="g.levels.analysis"><Formula :text="ordinal(p0)"/></span>
        </div>
        <div class="transformation"><small>换底，减一</small><ArrowRight :size="24"/></div>
        <div>
          <small>进制 {{ base + 1 }}</small>
          <b>{{ group(natural(base+1)) }}</b>
          <Formula :text="exact(p1).expression"/>
          <span v-if="g.levels.analysis"><Formula :text="ordinal(p1)"/></span>
        </div>
      </div>
      <div class="calculation"><span><ArrowDown :size="15"/>换底后</span><Formula :text="newBase + ' − 1 = ' + group(natural(base+1))"/></div>
      <div class="step-selector">
        <button class="icon" aria-label="上一步" :disabled="base <= 2" @click="base--"><ChevronLeft :size="19"/></button>
        <input type="range" aria-label="试算步数" min="2" max="22" v-model.number="base"/>
        <button class="icon" aria-label="下一步" :disabled="base >= 22" @click="base++"><ChevronRight :size="19"/></button>
      </div>
    </section>
    <div class="book">
      <details :open="!g.levels.analysis">
        <summary>为什么 4 的下一步是 26？</summary>
        <p>把 4 写成遗传二进制 2²。每次把所有代表进制的 2 换成 3，包括指数里的 2，最后减去 1。于是第一步得到 3³ − 1 = 26。</p>
        <p>第二步先把 26 写成 2·3² + 2·3 + 2，再把 3 换成 4。这里的 2 比进制小，保持不变，所以得到 2·4² + 2·4 + 2 − 1 = 41。</p>
      </details>
      <details>
        <summary>我该先做什么？</summary>
        <p>先点按或长按充能，攒到 8 点算力就能购买自动充能。第 21 步会自动解锁序数视角。</p>
        <p>升级页里，亮起的项目可以购买。花费算力不会扣除已充好的进度。阅读时游戏会继续运转。</p>
      </details>
      <details :open="!!g.levels.analysis">
        <summary>自然数越变越大，为什么能归零？</summary>
        <p>遗传表示中的进制可以一直变大。若用 ω 代替所有进制，换底本身就不再改变表达式，而每次减一都会严格降低这个序数。没有无限严格递减的序数列，所以最后只能到达零。</p>
        <p>本章在第一步之后只剩三位。先看二阶系数，再看一阶系数，最后看有限项。比如 ω² + ω·23 + 23 比 ω²·2 小，无论尾数有多大，都补不回失去的那个 ω²。</p>
      </details>
      <details>
        <summary>算力、洞察和折叠速度怎样计算？</summary>
        <p>第一阶段每次点击赚算力，升级能提高点击和自动收入。完成第 21 步后，时钟和加速模块提高运转速度，并行和阵列放大每轮产出。研究额外收益后再乘以 1 + min(log₁₀(b + 1), 9) / 4。</p>
        <p>借出首个二阶项后，每清完一个 ω 及其尾数，按结束进制 b 获得 1 + ⌊log₂((b + 1) / 24)⌋ 点洞察。引擎会把一整批奖励求和。</p>
        <p>若折叠宽度为 K，频率为 f，每秒可消去 fK 个 ω。预计时间按当前速度计算，后续升级会缩短时间。折叠宽度每 4 级额外翻倍，引擎转速每 3 级额外乘 1.5。洞察增幅每级将频率乘以 1 + log₁₀(累计洞察 + 1) / 20。</p>
        <p>引擎启动后，进制每次翻倍都提高算力。额外倍率为 <Formula text="(1 + x / 35)^{0.41}"/>，其中 x 是 log₁₀(b + 1) 自引擎启动后的增量。算力增压每级再乘 1.7。累计折叠 128 个 ω 时，引擎产量增加 10%，此后折叠总数每翻倍就再加 10%。这些加成不作用于自动充能。</p>
      </details>
      <details>
        <summary>哪些数值是精确的？</summary>
        <p>点击「记录」查看精确整数和符号式。大数在圆环中用 ≈ 标出近似量级。末尾动画是压缩归零的示意。算力属于游戏资源，使用浮点数。洞察奖励按整数结算，万、亿和科学计数法是显示缩写。</p>
      </details>
      <details>
        <summary>查看 Lean 验证和证明范围</summary>
        <p>文件使用 Lean 4.36.0 标准库，核验第一步、三位借位规则、压缩与折叠的路径、从 4 归零的等效步数。下载后用 lean Folds.lean 检查。通用古德斯坦定理和网页程序不在此证明范围内。</p>
        <a class="proof" href="./proofs/Folds.lean" download><Download :size="15"/>下载 Folds.lean</a>
      </details>
    </div>
    <button class="link" @click="emit('open','theory')"><ScrollText :size="16"/>查看定理与推导 →</button>
  </article>

  <article v-else-if="id === 'next' && g.end === 'zero'">
    <div class="book-title"><span>试玩 · 已继承第一章定理</span><b>{{ g.preview }} / {{ trial.length - 1 }}</b></div>
    <div class="trial">
      <BrainCircuit :size="30"/>
      <div class="trial-base">进制 b = <Formula :text="row.b"/></div>
      <Formula :text="row.n" class="trial-n"/>
      <div class="trial-ordinal">当前序数 <Formula :text="row.alpha"/></div>
    </div>
    <p class="body-text"><Formula :text="row.note" prose/></p>
    <div class="actions">
      <button v-if="g.preview" class="secondary" @click="preview(-1)"><ArrowLeft :size="16"/>上一步</button>
      <button class="confirm" @click="preview(g.preview === trial.length-1 ? -g.preview : 1)">
        <RotateCcw v-if="g.preview === trial.length-1" :size="16"/>{{ row.action }}</button>
    </div>
    <div class="smallprint">本次试算到三阶借位为止。第一章进度与成就会完整保留。</div>
  </article>
</template>
