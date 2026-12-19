import { digits, earned, ENGINE, origin, resolved, SECOND, stage, SUMMIT, type Position } from './math.ts'
import {
  affordable, capacity, chargeCost, clickPower, emptyLevels, foldRate, foldWidth, frequency,
  item, keys, passivePower, price, production, usesInsight, type Key, type Wallet,
} from './economy.ts'

export const SWITCHES = ['run', 'compress', 'buy', 'fold', 'research', 'finish'] as const
export type Switch = typeof SWITCHES[number]
export const SPEEDS = [1, 2, 10, 100] as const
export type Speed = typeof SPEEDS[number]
export const DURATION = 14
export const TICK_MS = 100
export const BOOST_TIME = 8
export const BOOST_CYCLE = 90
export const BOOST_POWER = 3
export type Entry = Position & { at: number; reason: string }
export interface Game extends Wallet {
  version: 2
  auto: Record<Switch, boolean>
  carry: number
  charge: number
  boost: number
  learned: number
  reserve: number
  speed: Speed
  elapsed: number
  simulated: number
  manual: number
  purchases: number
  flare: number
  sound: boolean
  motion: boolean
  preview: number
  logs: Entry[]
  savedAt: number
}

export function initial(): Game {
  return {
    ...origin(), version: 2, levels: emptyLevels(), cp: 0, lifetime: 0,
    auto: { run: true, compress: true, buy: true, fold: true, research: true, finish: false },
    carry: 0, charge: 0, boost: 0, learned: 0, reserve: 0, speed: 1, elapsed: 0, simulated: 0, manual: 0, purchases: 0,
    flare: 0, sound: false, motion: true, preview: 0, logs: [], savedAt: Date.now(),
  }
}

function record(s: Game, reason: string) {
  const { b, folded, end } = s
  s.logs.push({ b, folded, end, at: s.simulated, reason })
  if (s.logs.length > 90) s.logs.splice(21, s.logs.length - 90)
}

function gain(s: Game, amount: number) {
  s.cp += amount
  s.lifetime += amount
}

export function buy(s: Game, key: Key) {
  if (!affordable(s, key)) return false
  const cost = price(s, key)
  if (!usesInsight(key)) s.cp -= cost
  s.levels[key]++
  s.purchases++
  if (item(key).max === 1) record(s, '习得' + item(key).name)
  return true
}

const baseKeys: Key[] = ['compress', 'clock', 'parallel', 'cache', 'power']
const engineKeys = keys.filter(k => item(k).shop === '引擎' && k !== 'autoResearch')
export function autoPurchase(s: Game) {
  if (s.end !== 'open' || !s.auto.run) return
  const active = s.b >= ENGINE
    ? (s.levels.autoResearch && s.auto.research ? engineKeys : [])
    : (s.levels.autoBuy && s.auto.buy ? baseKeys : [])
  if (!active.length) return
  for (;;) {
    let best: Key | null = null
    for (const k of active) {
      if (affordable(s, k) && (!best || price(s, k) < price(s, best))) best = k
    }
    if (!best || !buy(s, best)) break
  }
}

/** The next manual action at a discovery always remains reachable. */
export function studyNeeded(s: Game): Key | null {
  if (s.b === SUMMIT && !s.levels.analysis) return 'analysis'
  if (s.b === SECOND) {
    if (!s.levels.induction) return 'induction'
    if (!s.levels.fold) return 'fold'
    if (!s.levels.autoFold) return 'autoFold'
  }
  return null
}

export function collapse(s: Game) {
  if (s.end !== 'fading') return
  s.flare = DURATION
  s.end = 'zero'
  s.speed = 1
  s.carry = 0
  record(s, '归零')
}

function reach(s: Game, b: number, note?: string) {
  const reward = earned(b) - earned(s.b)
  s.b = b
  if (b === SUMMIT || b === SECOND || b === ENGINE) s.carry = 0
  if (b === SECOND) record(s, '只剩最后的 ω²')
  else if (b === ENGINE) record(s, '指数引擎启动')
  else if (reward > 0) record(s, '消去 ω · 洞察 +' + reward)
  else if (note) record(s, note)
}

function charge(s: Game, energy: number, manual: boolean) {
  gain(s, energy)
  s.charge += energy
  while (s.b < SUMMIT && s.charge >= chargeCost(s) - 1e-8) {
    s.charge = Math.max(0, s.charge - chargeCost(s))
    reach(s, s.b + 1, manual ? '点击充能' : '自动充能')
  }
  if (s.b === SUMMIT) s.charge = 0
}

function fold(s: Game, cycles: number) {
  const count = Math.min(SECOND - 1 - s.folded, cycles * foldWidth(s))
  if (count <= 0) return
  const previous = s.folded
  s.folded += count
  if (s.folded === SECOND - 1) {
    s.carry = 0
    record(s, '最后一个 ω')
  } else if (previous === 0 || Math.floor(Math.log2(previous)) < Math.floor(Math.log2(s.folded))) {
    record(s, '指数折叠')
  }
}

function finiteRun(s: Game, cycles: number, manual: boolean) {
  const { d } = digits(s.b)
  const size = manual || s.auto.compress ? capacity(s) : 1
  const rounds = manual ? 1 + s.levels.relay : cycles
  reach(s, s.b + Math.min(d, size * rounds), size === Infinity ? '有限归纳' : undefined)
}

function borrowLast(s: Game) {
  s.end = 'finite'
  s.carry = 0
  record(s, '无限已经耗尽')
}

/** These boundaries are also stops for offline runs and held buttons.
 * Progress remains at the discovery until the player chooses to continue. */
export function lessonNumber(b: number) {
  const n = resolved(b)
  return n >= 20 ? 5 : n >= 12 ? 4 : n >= 4 ? 3 : n >= 1 ? 2 : b >= 11 ? 1 : 0
}
export function discovery(s: Game) {
  if (s.b >= SECOND || s.b === SUMMIT || s.b < 11) return 0
  const num = lessonNumber(s.b)
  return num > s.learned ? num : 0
}
export function acknowledge(s: Game) {
  const num = discovery(s)
  if (!num) return false
  s.learned = num
  return true
}

export function act(s: Game): boolean {
  if (discovery(s)) return false
  const key = studyNeeded(s)
  if (key) {
    if (key === 'analysis' && !affordable(s, key)) {
      gain(s, clickPower(s))
      s.manual++
      return true
    }
    return buy(s, key)
  }
  switch (stage(s)) {
    case 'origin':
    case 'walk':
      charge(s, clickPower(s), true)
      break
    case 'summit':
      reach(s, 24, '首次二阶借位')
      break
    case 'descent':
      gain(s, clickPower(s))
      if (digits(s.b).d > 0) finiteRun(s, 1, true)
      else if (s.levels.fold) reach(s, 2 * s.b + 1)
      else reach(s, s.b + 1, '一阶借位')
      break
    case 'second':
      reach(s, SECOND + 1, '第二次二阶借位')
      break
    case 'tail':
      reach(s, ENGINE)
      break
    case 'engine':
      gain(s, clickPower(s))
      fold(s, 1)
      break
    case 'one':
      borrowLast(s)
      break
    case 'finite':
      s.end = 'fading'
      s.flare = 0
      if (!s.motion) collapse(s)
      break
    case 'fading':
      collapse(s)
      break
    case 'zero':
      return false
  }
  s.manual++
  return true
}

export function running(s: Game) {
  if (!s.auto.run || s.end === 'zero' || discovery(s)) return false
  switch (stage(s)) {
    case 'walk': return !!s.levels.charger
    case 'descent':
      if (digits(s.b).d) return true
      return !s.levels.induction || (s.auto.fold && !!s.levels.autoFold)
    case 'engine': return s.auto.fold && !!s.levels.autoFold
    case 'one':
    case 'finite': return s.auto.finish
    default: return false
  }
}

export function boostTime(s: Game) {
  return Math.max(0, s.boost - (BOOST_CYCLE - BOOST_TIME))
}
export function autoFactor(s: Game) {
  return boostTime(s) > 0 ? BOOST_POWER : 1
}
export function startBoost(s: Game) {
  if (s.boost > 0 || !running(s) || !['descent','engine'].includes(stage(s))) return false
  s.boost = BOOST_CYCLE
  return true
}

/** Project to the last ω at current equipment levels. Only the time that
 * fits into the bank may be spent faster than real time. */
export function secondsToLastOmega(s: Game) {
  const cycles = Math.ceil((SECOND - 1 - s.folded) / foldWidth(s))
  if (!cycles) return 0
  const unboosted = (cycles - s.carry) / foldRate(s)
  const time = Math.max(unboosted / BOOST_POWER, unboosted - boostTime(s) * (BOOST_POWER - 1))
  return Math.max(time / s.speed, time - s.reserve)
}

/** One batch stops at the next meaningful coefficient boundary. */
function batch(s: Game, cycles: number) {
  if (s.b === ENGINE) {
    fold(s, cycles)
  } else if (digits(s.b).d) {
    finiteRun(s, cycles, false)
  } else if (s.levels.autoFold) {
    reach(s, 2 * s.b + 1)
  } else {
    reach(s, s.b + 1, '一阶借位')
  }
}

function rate(s: Game) {
  if (s.b >= ENGINE || (s.b > SUMMIT && s.levels.autoFold && !digits(s.b).d)) return foldRate(s)
  return frequency(s)
}

/** Real seconds and simulated seconds are deliberately separate.
 * Long absences are integrated in bounded chunks; at an unvisited discovery
 * the unused part becomes a reserve instead of a discarded time cap.
 */
function simulate(s: Game, seconds: number, toBank: boolean) {
  // Count upward in milliseconds. Subtracting a small fraction of a second
  // repeatedly from a multi-year balance would lose time to cancellation.
  const start = s.simulated
  let consumed = 0
  let left = seconds
  function spend(dt: number) {
    consumed += dt * 1000
    left = seconds - consumed / 1000
    s.simulated = start + consumed / 1000
  }
  let ticks = 0
  let tickLeft = 0
  while (left > 1e-8 && s.end !== 'zero') {
    if (s.end === 'fading') {
      const t = Math.min(left, DURATION - s.flare)
      s.flare += t
      spend(t)
      if (s.flare >= DURATION - 1e-8) collapse(s)
      continue
    }
    if (!running(s)) {
      if (toBank) break
      if (discovery(s)) break
      if (s.b >= SUMMIT) gain(s, production(s) * left)
      spend(left)
      autoPurchase(s)
      left = 0
      break
    }
    if (stage(s) === 'one' || s.end === 'finite') {
      act(s)
      s.manual--
      continue
    }
    if (s.b < SUMMIT) {
      const perSecond = passivePower(s)
      const t = Math.min(left, (chargeCost(s) - s.charge) / perSecond)
      spend(t)
      charge(s, t * perSecond, false)
      continue
    }
    // Match the live 100 ms clock, even across a borrow part way through a
    // tick. An unattended run lasting over an hour uses larger batches but
    // still stops at each change of coefficient and never drops wall time.
    autoPurchase(s)
    const factor = autoFactor(s)
    const hz = rate(s) * factor
    if (tickLeft < 1e-8) {
      tickLeft = ticks++ < 40000 ? TICK_MS / 1000 : Math.max(1, Math.floor(left / 64))
    }
    let t = Math.min(left, tickLeft, boostTime(s) || Infinity)
    let toBoundary = 1
    if (s.b === ENGINE) toBoundary = Math.ceil((SECOND - 1 - s.folded) / foldWidth(s))
    else if (digits(s.b).d) toBoundary = Math.max(1, Math.ceil(digits(s.b).d / (s.auto.compress ? capacity(s) : 1)))
    t = Math.min(t, (toBoundary - s.carry) / hz)
    gain(s, production(s) * t * factor)
    s.boost = Math.max(0, s.boost - t)
    spend(t)
    tickLeft -= t
    s.carry += t * hz
    const cycles = Math.floor(s.carry + 1e-8)
    const before = resolved(s.b)
    if (cycles) {
      s.carry = Math.max(0, s.carry - cycles)
      batch(s, cycles)
    }
    autoPurchase(s)
    if (toBank && before !== resolved(s.b) && [1, 12, 20].includes(resolved(s.b))) break
  }
  return left > 1e-8 ? left : 0
}

export function advance(s: Game, dt: number, offline = false) {
  if (!Number.isFinite(dt) || dt <= 0 || s.b === 2 || s.end === 'zero') return
  const remaining = simulate(s, dt, offline)
  s.elapsed += dt - (stage(s) === 'zero' ? remaining : 0)
  if (offline) {
    if (stage(s) !== 'zero') s.reserve += remaining
    return
  }
  if (s.speed > 1 && s.reserve > 0 && running(s)) {
    const bonus = Math.min(s.reserve, (s.speed - 1) * dt)
    s.reserve = Math.max(0, s.reserve - (bonus - simulate(s, bonus, true)))
  }
  if (s.reserve < 1e-6) s.speed = 1
}
