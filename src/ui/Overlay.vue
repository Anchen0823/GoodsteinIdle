<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { X, Download, Upload, Save, ChevronRight, Check, RefreshCcw, ArrowLeft } from '@lucide/vue'
import { SWITCHES, SPEEDS, type Switch } from '../core/game.ts'
import { LIMIT, BACKUP } from '../core/save.ts'
import { clock, timeText } from '../core/format.ts'
import { exact, group, ordinal, readout, ENGINE, SECOND } from '../core/math.ts'
import { balance, totalInsight } from '../core/economy.ts'
import type { useSession } from './session.ts'
import type { Panel } from './content.ts'
import { play } from './sound.ts'
import { glossary } from './guide.ts'
const query = ref('')
const terms = computed(() => glossary.map(t => ({...t, list:t.list.filter(row => row.join(' ').toLowerCase().includes(query.value.trim().toLowerCase()))})).filter(t=>t.list.length))
import Formula from './Formula.vue'
import Archive from './Archive.vue'

const props = defineProps<{ id: Panel; session: ReturnType<typeof useSession> }>()
const emit = defineEmits<{ open: [id: Panel | null] }>()
const { g, local, message, notify, save, confirmReset, takeOver, exportSave, requestImport, restoreBackup, away, recent } = props.session
const box = ref<HTMLDialogElement>()
const scroll = ref<HTMLElement>()
const file = ref<HTMLInputElement>()
const titles: Record<Panel, string> = {
  theory: '定理树', awards: '成就', manual: '数学手册', settings: '设置', saved: '本地存档',
  log: '演算记录', auto: '自动化与时间', stats: '演算状态', shop: '研究升级', offline: '欢迎回来',
  next: '第二章 · 指数塔', reset: '重新开始', import: '载入存档', other: '另一页面正在演算',
  help: '玩法与词典',
}
const automation = computed<Record<Switch,[string, string, boolean]>>(() => ({
  run: ['自动运转', '自动充能和处理进度。遇到新教学会暂停。', !!g.levels.charger || g.b >= 23],
  compress: ['自动压缩', '把已有的有限项压缩能力用于自动演算。', !!(g.levels.compress || g.levels.efficient || g.levels.induction)],
  buy: ['自动购买', '按价格从低到高升级基础设备，不购买连点助手。', !!g.levels.autoBuy],
  fold: ['自动折叠', '用当前折叠宽度与执行频率消去一阶项。', !!g.levels.autoFold],
  research: ['自动研究', '算力和洞察足够时升级指数引擎。', !!g.levels.autoResearch],
  finish: ['自动归零', '允许最后一次借位和归纳自动进行，开启后无需确认。', !!g.levels.autoFold],
}))
const record = computed(() => exact(g))
const natural = computed(() => readout(g))
const backup = ref(false)
function close() {
  if (props.id !== 'other') emit('open', null)
}
function opened() {
  if (props.id === 'saved') {
    try { backup.value = !!localStorage.getItem(BACKUP) } catch { backup.value = false }
  }
  nextTick(() => {
    scroll.value?.scrollTo({ top: 0 })
    box.value?.focus({ preventScroll: true })
  })
}
onMounted(() => {
  box.value?.showModal()
  document.body.classList.add('overlay-open')
  opened()
})
watch(() => props.id, () => { query.value=''; opened() })
onUnmounted(() => {
  box.value?.close()
  document.body.classList.remove('overlay-open')
})
async function importFile() {
  const chosen = file.value?.files?.[0]
  if (!chosen) return
  if (file.value) file.value.value = ''
  if (chosen.size > LIMIT) return notify('文件过大，请选择本游戏导出的 JSON 文件。')
  try { requestImport(await chosen.text()) } catch { notify('读取文件失败，当前存档已保留。') }
}
function toggle(k: 'motion' | 'sound') {
  g[k] = !g[k]
  if (k === 'sound' && g.sound) play('buy')
  save()
}
function toggleAuto(k: Switch) {
  g.auto[k] = !g.auto[k]
  save()
}
const lockedText: Record<Switch, string> = {
  run: '购买自动充能后开放', compress: '研究压缩后开放', buy: '研究「自动购买」后开放',
  fold: '研究「自动折叠」后开放', research: '研究「自动研究」后开放', finish: '研究「自动折叠」后开放',
}
</script>

<template>
  <dialog ref="box" class="overlay" :class="[id, {wide: ['theory','awards','manual','log','next'].includes(id)}]" aria-labelledby="panel-title" tabindex="-1" @cancel.prevent="close" @click.self="close">
    <div class="sheet">
      <div class="dialog-title">
        <button v-if="['import','reset'].includes(id)" class="icon" aria-label="返回存档" @click="emit('open','saved')"><ArrowLeft :size="18"/></button>
        <img v-else src="/mark.svg" width="30" height="30" alt=""/>
        <h2 id="panel-title" class="song">{{ titles[id] }}</h2>
        <button v-if="id !== 'other'" class="icon close" aria-label="关闭" @click="close"><X :size="21"/></button>
      </div>
      <div ref="scroll" class="sheet-body">
        <slot v-if="id === 'stats' || id === 'shop'"/>
        <template v-else-if="id === 'help'">
          <div class="slab">
            <h3>从 4 到 0</h3>
            <p v-if="g.b < 23">点按或长按充能，攒到 8 点算力就买自动充能。每充满一圈，数字会变化一次。跑完 21 圈后会开启下一阶段。</p>
            <p v-else>先清点，再清组，最后清层。清完一组就能赚洞察。打开全部升级，把点按变成自动运转。</p>
            <p>数字开始会变大。看圆环里的进度就知道自己走了多远。</p>
          </div>
          <div class="actions handbook"><button class="secondary" @click="emit('open','manual')">数学手册</button><button class="secondary" @click="emit('open','theory')">定理树</button></div>
          <input class="search" v-model="query" type="search" aria-label="搜索词典" placeholder="查找算力、洞察、序数…"/>
          <div class="book">
            <section v-for="section in terms" :key="section.category">
              <h3>{{ section.category }}</h3>
              <details v-for="[name,meaning,example] in section.list" :key="name" :open="!!query.trim()">
                <summary>{{ name }}</summary>
                <p>{{ meaning }}</p><p class="term-example">{{ example }}</p>
              </details>
            </section>
            <p v-if="!terms.length" class="body-text">没找到这个词，试试更短的关键词。</p>
          </div>
        </template>
        <template v-else-if="id === 'settings'">
          <button class="option" @click="toggle('sound')" role="switch" :aria-checked="g.sound"><span>演算音效<small>点击、研究和归零时播放短音。</small></span><i class="toggle"></i></button>
          <button class="option" @click="toggle('motion')" role="switch" :aria-checked="g.motion"><span>动态效果<small>点击反馈与归零演出。关闭后可直接归零。</small></span><i class="toggle"></i></button>
          <button class="option" @click="emit('open','auto')"><span>自动化与时间<small>控制自动演算和离线储备。</small></span><ChevronRight :size="18"/></button>
          <button class="option" @click="emit('open','saved')"><span>存档管理<small>本地保存、导出、导入和重新开始。</small></span><ChevronRight :size="18"/></button>
          <div class="smallprint">Goodstein Idle · 第一章 · v2.0<br>可长按充能或按住空格键，按 Esc 关闭面板。</div>
        </template>
        <template v-else-if="id === 'auto'">
          <div class="slab">
            <h3>时间储备 · {{ timeText(Math.floor(g.reserve)) }}</h3>
            <p>离线期间按正常速度推进。遇到新发现或暂停时，未用的时间会自动存下。加速只在自动演算运行时消耗储备。</p>
            <div class="speed">
              <button v-for="x of SPEEDS" :key="x" :disabled="x !== 1 && g.reserve < .001" :aria-pressed="x === g.speed" @click="g.speed=x; save()">{{ x }}×</button>
            </div>
          </div>
          <button v-for="k of SWITCHES" :key="k" class="option" role="switch"
            :disabled="!automation[k][2]" :aria-checked="automation[k][2] && g.auto[k]" @click="toggleAuto(k)">
            <span>{{ automation[k][0] }}<small>{{ automation[k][2] ? automation[k][1] : lockedText[k] }}</small></span><i class="toggle"></i>
          </button>
        </template>
        <template v-else-if="id === 'saved'">
          <div class="slab">
            <h3>{{ local ? '进度保存在这台设备上' : '本机保存不可用' }}</h3>
            <p>{{ local ? '游戏每 5 秒自动保存。更换浏览器或清理网站数据前，请先导出存档。' : '请先导出存档，避免刷新页面后进度丢失。' }}</p>
          </div>
          <button class="option" @click="notify(save() ? '已保存到当前浏览器。' : '本机无法保存，请导出文件。')">立即保存<Save :size="18"/></button>
          <button class="option" @click="exportSave">导出存档<Download :size="18"/></button>
          <button class="option" @click="file?.click()">导入存档<Upload :size="18"/></button>
          <input hidden type="file" accept=".json,application/json" ref="file" @change="importFile"/>
          <button v-if="backup" class="option" @click="restoreBackup">恢复上一次覆盖前的进度<RefreshCcw :size="18"/></button>
          <button class="option danger" @click="emit('open','reset')">重新开始<ChevronRight :size="18"/></button>
        </template>
        <template v-else-if="id === 'reset' || id === 'import'">
          <p class="body-text">{{ id === 'reset' ? '将回到自然数 4，清除本章算力、洞察、定理和成就。' : '将用文件中的进度覆盖当前演算，从存档时刻继续。' }}建议先导出备份。</p>
          <div class="actions"><button class="secondary" @click="exportSave">先导出</button><button class="confirm" @click="confirmReset(id === 'reset')">{{ id === 'reset' ? '确认重新开始' : '确认载入' }}</button></div>
        </template>
        <template v-else-if="id === 'offline'">
          <div class="slab">
            <h3>离开了 {{ timeText(away.seconds) }}</h3>
            <p>自动推进 {{ timeText(away.progress) }}，新增时间储备 {{ timeText(away.banked) }}。</p>
          </div>
          <p class="body-text">当前时间储备为 {{ timeText(g.reserve) }}。可以在自动演算时使用 2×、10× 或 100× 加速。</p>
          <div class="actions"><button class="secondary" @click="emit('open','auto')">管理储备</button><button class="confirm" @click="close">继续演算</button></div>
        </template>
        <template v-else-if="id === 'other'">
          <p class="body-text">检测到另一标签页更新了存档。本页已暂停，避免覆盖进度。</p>
          <button class="confirm" @click="takeOver">在此页接续最新进度</button>
        </template>
        <template v-else-if="id === 'log'">
          <div class="slab exact">
            <h3>当前演算 · 精确值</h3>
            <dl>
              <dt>自然数 N</dt><dd><Formula :text="record.value"/></dd>
              <dt>进制 b</dt><dd><Formula :text="record.base"/></dd>
              <dt>表达式</dt><dd><Formula :text="record.expression"/></dd>
              <template v-if="g.levels.analysis"><dt>剩余序数</dt><dd><Formula :text="ordinal(g)"/></dd></template>
              <dt>等效步数</dt><dd><Formula :text="record.steps"/></dd>
            </dl>
            <p v-if="natural.approx">圆环上的 ≈ 表示近似值。当前自然数约有 {{ group(natural.size) }} 位，精确式保留在上方。</p>
          </div>
          <div v-if="recent" class="slab exact sample">
            <h3>指数引擎 · 上一秒</h3>
            <dl>
              <dt>消去一阶项</dt><dd><Formula :text="group(recent.count) + ' ω'"/></dd>
              <dt>新增十进制位数</dt><dd>+{{ group(recent.digits) }}</dd>
              <dt>等效普通演算</dt><dd><Formula :text="recent.steps"/> 步</dd>
              <dt>若每秒只走一步</dt><dd><Formula :text="recent.years"/> 年</dd>
            </dl>
          </div>
          <div class="log-grid">
            <div><small>现实耗时</small>{{ clock(g.elapsed) }}</div>
            <div><small>手动操作</small>{{ group(g.manual) }} 次</div>
            <div><small>累计算力</small>{{ group(Math.floor(g.lifetime)) }} CP</div>
            <div v-if="g.levels.analysis"><small>累计洞察 / 可用</small>{{ group(totalInsight(g)) }} / {{ group(balance(g)) }}</div>
            <div v-if="g.b === ENGINE"><small>指数引擎已折叠</small>{{ group(g.folded) }} / {{ group(SECOND-1) }} ω</div>
          </div>
          <h3 class="subhead">演算轨迹</h3>
          <p v-if="!g.logs.length" class="body-text">起点是 4 = 2²。每步把表达式中的进制加一，再从结果中减去 1。</p>
          <template v-else>
            <p class="body-text">前 21 步逐步记录，之后记录借位、折叠和研究等关键事件。</p>
            <div v-for="(row,i) in [...g.logs].reverse()" :key="i" class="log-row">
              <span>{{ row.reason }}<small>进制 <Formula :text="exact(row).base"/></small></span>
              <span><Formula :text="readout(row).approx ? '≈ ' + readout(row).text : exact(row).value"/></span>
            </div>
          </template>
          <div class="log-row"><span>起点<small>进制 2</small></span><span>4</span></div>
        </template>
        <Archive v-else :id="id" :g="g" @save="save()" @open="emit('open', $event)"/>
      </div>
      <div v-if="message" class="dialog-note" role="status"><Check :size="14"/>{{ message }}</div>
    </div>
  </dialog>
</template>
