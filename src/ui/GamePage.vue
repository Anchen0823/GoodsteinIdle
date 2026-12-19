<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { Download, Upload, Save, ChevronRight, RefreshCcw, ArrowLeft } from '@lucide/vue'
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
const { g, local, message, notify, save, confirmReset, takeOver, exportSave, requestImport, restoreBackup, recent } = props.session
const file = ref<HTMLInputElement>()
const titles: Record<Panel, string> = {
  theory: '定理树', awards: '成就', manual: '数学手册', settings: '设置', saved: '本地存档',
  log: '演算记录', auto: '自动化', stats: '序数视角', shop: '升级',
  next: '第二章 · 指数塔', reset: '重新开始', import: '载入存档', other: '另一页面正在演算',
  help: '玩法与词典',
}
const automation = computed<Record<Switch,[string, string, boolean]>>(() => ({
  run: ['自动运转', '控制自动演算和所有自动购买。', !!g.levels.charger || g.b >= 23],
  compress: ['自动压缩', '把已有的有限项压缩能力用于自动演算。', !!(g.levels.compress || g.levels.efficient || g.levels.induction)],
  buy: ['自动购买', '从便宜的基础设备开始买，保留手动技能。', !!g.levels.autoBuy],
  fold: ['自动折叠', '用当前折叠宽度与执行频率消去一阶项。', !!g.levels.autoFold],
  research: ['自动研究', '自动用算力和洞察升级引擎。', !!g.levels.autoResearch],
  finish: ['自动归零', '关闭后，最后一个 ω 会留给你。', !!g.levels.autoFold],
}))
const record = computed(() => exact(g))
const natural = computed(() => readout(g))
const backup = ref(false)
onMounted(() => {
  if (props.id === 'saved') {
    try { backup.value = !!localStorage.getItem(BACKUP) } catch { backup.value = false }
  }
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
  <div class="page-heading">
    <button v-if="['import','reset'].includes(id)" class="icon" aria-label="返回存档" @click="emit('open','saved')"><ArrowLeft :size="19"/></button>
    <h1>{{ titles[id] }}</h1>
    <div v-if="id!=='other'" class="page-actions">
      <slot name="status"/>
      <button v-if="!['auto','shop','reset','import'].includes(id) && g.end==='open'" class="return-link" @click="emit('open',null)">
        <ArrowLeft :size="15"/> 返回星盘
      </button>
    </div>
  </div>
  <slot name="readings"/>
  <div v-if="(['shop','auto'].includes(id) && g.end==='open') || (message && ['saved','settings','help'].includes(id))" class="page-note" role="status">
    {{ message || (id==='shop' && !g.levels.charger && g.b<23 ? '长按充能，攒够 8 算力就能让星盘自己转。' : '') }}
  </div>
  <div class="page-body">
    <slot v-if="id === 'stats' || id === 'shop'"/>
    <template v-else-if="id === 'help'">
      <div class="slab">
        <h3>从 4 到 0</h3>
        <p v-if="g.b < 23">长按星盘，攒够 8 算力买自动充能。每满一圈走一步，进制加一，换底后减一。</p>
        <p v-else>先看 ω²，再看 ω，最后看末尾的整数。第一处变小，整个序数就变小了。每消去一个 ω，都能赚取洞察。</p>
        <p v-if="!g.levels.analysis">4 = 2²。把两个 2 都换成 3，再减一，就是 26。数字越走越大？第 21 步会出现另一把刻度尺。</p>
      </div>
      <div class="actions handbook"><button class="secondary" @click="emit('open','manual')">数学手册</button><button class="secondary" @click="emit('open','theory')">定理树</button></div>
      <input class="search" v-model="query" type="search" aria-label="搜索词典" placeholder="搜索序数、折叠、算力…"/>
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
      <div class="smallprint">Goodstein Idle · 第一章 · v3.1<br>长按充能或按住空格键，按 Esc 回到星盘。</div>
    </template>
    <template v-else-if="id === 'auto'">
      <div class="automation-grid">
        <section>
          <h3>演算控制</h3>
          <button v-for="k of SWITCHES" :key="k" class="option" role="switch"
            :disabled="!automation[k][2]" :aria-checked="automation[k][2] && g.auto[k]" @click="toggleAuto(k)">
            <span>{{ automation[k][0] }}<small>{{ automation[k][2] ? automation[k][1] : lockedText[k] }}</small></span><i class="toggle"></i>
          </button>
          <button class="option" role="switch" :aria-checked="g.autoInsight" :disabled="!g.levels.autoBuy" @click="g.autoInsight=!g.autoInsight; save()">
            <span>自动使用洞察<small>{{ g.levels.autoBuy ? '自动用洞察解锁压缩、归纳与折叠。' : '研究「自动购买」后开放' }}</small></span><i class="toggle"></i>
          </button>
        </section>
        <section>
          <div class="slab time-bank">
            <h3>时间储备</h3>
            <b>{{ timeText(Math.floor(g.reserve)) }}</b>
            <div class="speed">
              <button v-for="x of SPEEDS" :key="x" :disabled="x !== 1 && g.reserve < .001" :aria-pressed="x === g.speed" @click="g.speed=x; save()">{{ x }}×</button>
            </div>
            <p>离线时继续演算，暂停期间的离线时间会存进储备。选择倍率即可消耗储备加速。</p>
          </div>
          <button class="option" @click="emit('open','shop')">前往升级<ChevronRight :size="18"/></button>
        </section>
      </div>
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
          <template v-if="g.levels.analysis"><dt>当前序数</dt><dd><Formula :text="ordinal(g)"/></dd></template>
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
</template>
