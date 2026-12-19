import { computed, onMounted, onUnmounted, reactive, ref, toRaw, watch } from 'vue'
import { act, advance, buy, initial, TICK_MS, type Game } from '../core/game.ts'
import { BACKUP, decode, encode, STORAGE } from '../core/save.ts'
import { item, type Key } from '../core/economy.ts'
import { foldStats, resolved, stage } from '../core/math.ts'
import { play } from './sound.ts'
import type { Panel } from './content.ts'

export function useSession() {
  const model = initial()
  model.motion = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const g = reactive<Game>(model)
  const panel = ref<Panel | null>(null)
  const message = ref('')
  const local = ref(true)
  const secondary = ref(false)
  const away = ref({ seconds: 0, banked: 0, progress: 0 })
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

  function notify(text: string) {
    message.value = text
    window.clearTimeout(noteTimeout)
    noteTimeout = window.setTimeout(() => { message.value = '' }, 3200)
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
      away.value = { seconds, banked: g.reserve - bank, progress: g.simulated - before }
      panel.value = 'offline'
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
    panel.value = null
    restore()
    save()
  }
  function click() {
    if (secondary.value) return
    if (g.end === 'zero') {
      panel.value = 'next'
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

  function purchase(k: Key) {
    if (secondary.value) return
    tick()
    if (buy(g, k)) {
      if (g.sound) play('buy')
      notify(item(k).name + (item(k).max > 1 ? ' · 等级 ' + g.levels[k] : ' 已解锁'))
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
      panel.value = 'import'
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
    panel.value = null
    save(true)
    notify(reset ? '已回到第一步。' : '已载入存档。')
  }
  function restoreBackup() {
    try { requestImport(localStorage.getItem(BACKUP) || '') } catch { notify('此浏览器未开放本地存储。') }
  }

  watch(state, (now, was) => {
    resetSample()
    if (secondary.value) return
    if (['summit','second','tail','engine','one','zero'].includes(now)) {
      pulse.value++
      if (g.sound) play(now === 'zero' ? 'finish' : 'event')
      if (panel.value === 'shop' && now !== 'engine') panel.value = null
      save()
    }
    if (now === 'zero' && was === 'fading') panel.value = null
    if (now === 'tail' && was === 'second') panel.value = 'years'
  })
  watch(() => g.levels.analysis, (n, previous) => {
    if (n && !previous && g.b === 23) {
      message.value = ''
      panel.value = 'reveal'
    }
  })
  watch(() => resolved(g.b), (n, old) => {
    if (n === old + 1 && [1, 4, 12, 20].includes(n) && !panel.value) {
      notify(({ 1: '获得洞察 · 可研究高效压缩', 4: '洞察已足够解锁自动购买', 12: '批量计算已开放 · 压缩能力 ×64', 20: '有限归纳法已开放' } as Record<number, string>)[n])
    }
  })
  onMounted(() => {
    timer = window.setInterval(tick, TICK_MS)
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener('pagehide', onPageHide)
    window.addEventListener('storage', onStorage)
  })
  onUnmounted(() => {
    window.clearInterval(timer)
    window.clearTimeout(noteTimeout)
    document.removeEventListener('visibilitychange', visibility)
    window.removeEventListener('pagehide', onPageHide)
    window.removeEventListener('storage', onStorage)
  })
  return { g, panel, state, message, local, away, recent, pulse, notify, save, click, purchase, takeOver, exportSave, requestImport, confirmReset, restoreBackup }
}
