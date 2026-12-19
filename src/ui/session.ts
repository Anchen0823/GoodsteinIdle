import { computed, onMounted, onUnmounted, reactive, ref, toRaw, watch } from 'vue'
import { act, advance, buyMany, buyPage, initial, startBoost, TICK_MS, type Game } from '../core/game.ts'
import { BACKUP, decode, encode, STORAGE } from '../core/save.ts'
import { item, POWER_GAIN, powerRank, ranks, type Amount, type Department, type Key } from '../core/economy.ts'
import { foldStats, stage } from '../core/math.ts'
import { play } from './sound.ts'
import { discoveryText } from './guide.ts'
import { timeText } from '../core/format.ts'
import { label, type Panel } from './content.ts'
import { pageFor, pathFor } from './navigation.ts'

export function useSession() {
  const model = initial()
  model.motion = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const g = reactive<Game>(model)
  const panel = ref<Panel | null>(null)
  const message = ref('')
  const local = ref(true)
  const secondary = ref(false)
  const pulse = ref(0)
  const recent = ref<ReturnType<typeof foldStats> | null>(null)
  let sample: { time: number; folded: number } | null = null
  function resetSample() {
    sample = recent.value = null
  }
  function sampleEngine() {
    if (state.value !== 'engine') return
    const dt = sample ? g.elapsed - sample.time : 0
    if (sample && dt < 1 - 1e-8) return
    recent.value = sample && dt < 1.05 ? foldStats(sample.folded, g.folded) : null
    sample = { time: g.elapsed, folded: g.folded }
  }
  let last = Date.now()
  let saved = 0
  let noteTimeout = 0
  let timer = 0
  let pending: Game | null = null
  let untrusted = false
  const state = computed(() => stage(g))

  function notify(text: string, duration = 2600) {
    message.value = text
    window.clearTimeout(noteTimeout)
    noteTimeout = window.setTimeout(() => { message.value = '' }, duration)
  }

  function save(backup = false) {
    if (secondary.value || untrusted) return false
    const now = Date.now()
    try {
      const data = encode(g, now)
      if (backup) {
        const prev = localStorage.getItem(STORAGE)
        if (prev) localStorage.setItem(BACKUP, prev)
      }
      localStorage.setItem(STORAGE, data)
      saved = g.savedAt = now
      local.value = true
      return true
    } catch {
      local.value = false
      return false
    }
  }

  function resume(seconds: number) {
    if (g.b === 2 || g.end === 'zero' || seconds <= 0) return
    const bank = g.reserve
    const before = g.simulated
    if (seconds > 2) {
      // Long idle runs do not need to notify Vue for every simulated tick.
      const raw = toRaw(g)
      const next = { ...raw, levels: { ...raw.levels }, auto: { ...raw.auto }, logs: raw.logs.slice() }
      advance(next, seconds, true)
      Object.assign(g, next)
    } else advance(g, seconds)
    if (seconds >= 15) {
      const stored = g.reserve - bank
      notify('离线演算 ' + timeText(g.simulated - before) + (stored >= 1 ? ' · 储备 +' + timeText(stored) : ''), 4200)
    }
  }

  function restore() {
    resetSample()
    last = Date.now()
    untrusted = false
    let data = ''
    try {
      data = localStorage.getItem(STORAGE) || ''
    } catch {
      local.value = false
      return
    }
    if (!data) return
    try {
      Object.assign(g, decode(data))
    } catch {
      try {
        Object.assign(g, decode(localStorage.getItem(BACKUP) || ''))
        notify('最近一次存档有误，已恢复上次备份。')
      } catch {
        untrusted = true
        local.value = false
        notify('本机存档无法读取，已保留原文件。可在存档中导入备份。')
        return
      }
    }
    resume((last - g.savedAt) / 1000)
    save()
  }
  restore()

  // Hash addresses work on GitHub Pages, from an offline cache, and with
  // browser Back. Confirmations never perform an action on navigation.
  function syncRoute() {
    if (secondary.value) return
    const hash = window.location?.hash || ''
    const next = pageFor(hash, g, !!pending)
    if (next !== 'import') pending = null
    if (hash && hash !== pathFor(next)) window.history.replaceState(null, '', pathFor(next))
    panel.value = next
  }
  function open(id: Panel | null, replace = false) {
    if (secondary.value || id === 'other') return
    const path = pathFor(id)
    if (path !== window.location.hash) {
      if (replace) window.history.replaceState(null, '', path)
      else window.history.pushState(null, '', path)
    }
    syncRoute()
  }
  syncRoute()

  function tick() {
    if (secondary.value || document.hidden) return
    const now = Date.now()
    if (now < last) last = now
    const millis = Math.floor((now - last) / TICK_MS) * TICK_MS
    last += millis
    if (millis > 10000) resume(millis / 1000)
    else advance(g, millis / 1000)
    sampleEngine()
    if (now - saved >= 5000 && g.b > 2 && g.end !== 'zero') save()
  }
  function visibility() {
    resetSample()
    if (secondary.value) return
    const now = Date.now()
    if (document.hidden) {
      advance(g, (now - last) / 1000)
      last = now
      save()
    } else {
      resume((now - last) / 1000)
      last = now
      save()
    }
  }
  function onPageHide() {
    if (!secondary.value && !document.hidden) save()
  }
  function onStorage(e: StorageEvent) {
    if (e.key !== STORAGE || !e.newValue) return
    secondary.value = true
    panel.value = 'other'
  }
  function takeOver() {
    secondary.value = false
    restore()
    open(null, true)
    save()
  }
  function click() {
    if (secondary.value) return
    if (g.end === 'zero') {
      open('next')
      return
    }
    const before = state.value
    tick()
    if (state.value !== before) return
    if (g.b === 2) last = Date.now()
    if (act(g)) {
      pulse.value++
      if (g.sound) play('step', g.manual)
      save()
    }
  }

  function purchase(k: Key, amount: Amount = 1) {
    if (secondary.value) return
    tick()
    if (buyMany(g, k, amount)) {
      if (g.sound) play('buy')
      notify(label(k) + (item(k).max > 1 ? ' · Lv.' + g.levels[k] : ' 已解锁'))
      save()
    }
  }
  function purchasePage(tab: Department) {
    if (secondary.value) return
    tick()
    const count = buyPage(g, tab)
    if (count) {
      if (g.sound) play('buy')
      notify(tab + ' · 已购 ' + count + ' 级')
      save()
    }
  }
  function boost() {
    if (secondary.value) return
    tick()
    if (startBoost(g)) {
      if (g.sound) play('event')
      save()
    }
  }
  function exportSave() {
    const uri = URL.createObjectURL(new Blob([encode(g)], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = uri
    link.download = 'Goodstein-' + new Date().toISOString().slice(0, 10) + '.json'
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(uri), 3000)
  }
  function requestImport(data: string) {
    try {
      pending = decode(data)
      open('import')
    } catch {
      notify('无法识别这个存档，当前进度已保留。')
    }
  }
  function confirmReset(reset: boolean) {
    if ((!reset && !pending) || secondary.value) return
    const next = reset ? { ...initial(), sound: g.sound, motion: g.motion } : pending!
    resetSample()
    save()
    Object.assign(g, next)
    pending = null
    untrusted = false
    last = Date.now()
    open(null, true)
    save(true)
    notify(reset ? '已回到第一步。' : '已载入存档。')
  }
  function restoreBackup() {
    try { requestImport(localStorage.getItem(BACKUP) || '') } catch { notify('此浏览器未开放本地存储。') }
  }

  watch(state, now => {
    resetSample()
    if (secondary.value) return
    if (['summit','second','tail','engine','one','zero'].includes(now)) {
      pulse.value++
      if (g.sound) play(now === 'zero' ? 'finish' : 'event')
      save()
    }
    if (now === 'zero') notify('第一章已完成 · 前往星盘查看', 6000)
  })
  watch(() => discoveryText(g.b), text => {
    if (!text || g.end === 'zero') return
    notify(text, 4800)
    if (g.sound) play('event')
  })
  watch(() => powerRank(g.folded), (rank, was) => {
    if (rank > was && state.value === 'engine' && !secondary.value) {
      notify('引擎增幅 · 第 ' + rank + ' 阶  ×' + (POWER_GAIN ** rank).toFixed(2))
    }
  })
  for (const k of Object.keys(ranks) as Key[]) {
    const rank = ranks[k]!
    watch(() => Math.floor(g.levels[k] / rank.every), (step, was) => {
      if (step <= was || g.end !== 'open' || secondary.value) return
      notify(k === 'width' && step === 1
        ? '折叠宽度额外翻倍 · 升级页已开放引擎调节'
        : label(k) + '达到 ' + step * rank.every + ' 级 · 额外 ×' + rank.factor)
      if (g.sound) play('event')
    })
  }
  onMounted(() => {
    timer = window.setInterval(tick, TICK_MS)
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener('pagehide', onPageHide)
    window.addEventListener('storage', onStorage)
    window.addEventListener('hashchange', syncRoute)
  })
  onUnmounted(() => {
    window.clearInterval(timer)
    window.clearTimeout(noteTimeout)
    document.removeEventListener('visibilitychange', visibility)
    window.removeEventListener('pagehide', onPageHide)
    window.removeEventListener('storage', onStorage)
    window.removeEventListener('hashchange', syncRoute)
  })
  return { g, panel, state, message, local, recent, pulse, notify, save, open, click, purchase, purchasePage, boost, takeOver, exportSave, requestImport, confirmReset, restoreBackup }
}
