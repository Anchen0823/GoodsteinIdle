import { initial, SWITCHES, SPEEDS, DURATION, BOOST_CYCLE, unlockMilestone, type Game, type Entry } from './game.ts'
import { ENGINE, SECOND, SUMMIT, type Position } from './math.ts'
import { balance, chargeCost, focuses, item, keys, starters } from './economy.ts'

export const STORAGE = 'goodstein-idle:chapter1:v1'
export const BACKUP = STORAGE + ':backup'
export const LIMIT = 200_000
const validNum = (x: unknown, max = 1e100): x is number => typeof x === 'number' && Number.isFinite(x) && x >= 0 && x <= max
function check(ok: unknown): asserts ok {
  if (!ok) throw new Error('存档不完整，或数据不属于第一章。')
}

function position(p: Position) {
  check(p && Number.isSafeInteger(p.b) && p.b >= 2 && p.b <= ENGINE)
  check(Number.isSafeInteger(p.folded) && p.folded >= 0 && p.folded < SECOND)
  check(p.b === ENGINE || p.folded === 0)
  check(['open', 'finite', 'fading', 'zero'].includes(p.end))
  check(p.end === 'open' || p.folded === SECOND - 1)
}
/** Parse into a fresh, whitelisted state. Invalid files never modify the running game. */
export function decode(raw: string): Game {
  check(raw.length <= LIMIT)
  const obj = JSON.parse(raw)
  check(obj && [1, 2, 3].includes(obj.version) && obj.levels && obj.auto && Array.isArray(obj.logs))
  position(obj)
  // Keep the site key and every completed Goodstein step from the first release.
  // A running first-release save already had its free automatic calculation.
  if (obj.version === 1) {
    for (const k of starters) obj.levels[k] = k === 'charger' && obj.b > 2 ? 1 : 0
    obj.charge = obj.b < SUMMIT ? chargeCost(obj) * obj.carry : 0
    if (obj.b < SUMMIT) obj.carry = 0
    obj.boost = 0
  }
  const g = initial()
  for (const k of ['b', 'folded', 'cp', 'lifetime', 'carry', 'charge', 'boost', 'reserve', 'elapsed', 'simulated', 'manual', 'purchases', 'flare', 'preview', 'savedAt'] as const) {
    check(validNum(obj[k]))
    g[k] = obj[k]
  }
  g.end = obj.end
  check(g.cp <= g.lifetime && g.carry < 1 && g.flare <= DURATION && g.savedAt <= 8.64e15)
  check(g.b < SUMMIT ? g.charge < chargeCost(g) : g.charge === 0)
  check(g.boost <= BOOST_CYCLE && (g.b > SUMMIT || !g.boost))
  check(g.reserve < 1e13 && g.elapsed < 1e13 && g.simulated < 1e13)
  check(Number.isInteger(g.preview) && g.preview <= 10 && (!g.preview || g.end === 'zero'))
  check(g.end === 'zero' || g.end === 'fading' || g.flare === 0)
  check(typeof obj.sound === 'boolean' && typeof obj.motion === 'boolean' && SPEEDS.includes(obj.speed))
  check(obj.autoInsight === undefined || typeof obj.autoInsight === 'boolean')
  g.autoInsight = obj.autoInsight ?? false
  check(obj.focus === undefined || (typeof obj.focus === 'string' && Object.hasOwn(focuses, obj.focus)))
  g.focus = obj.focus ?? 'balanced'
  g.motion = obj.motion
  g.sound = obj.sound
  g.speed = obj.speed
  for (const k of SWITCHES) {
    check(typeof obj.auto[k] === 'boolean')
    g.auto[k] = obj.auto[k]
  }
  // In v1 and v2 the default required a confirmation at the last ω.
  if (obj.version < 3) g.auto.finish = true
  for (const k of keys) {
    const level = obj.levels[k]
    const def = item(k)
    check(Number.isInteger(level) && level >= 0 && level <= def.max)
    if (level && def.needs) check(obj.levels[def.needs] >= 1)
    if (level && def.shop === '引擎') check(g.b === ENGINE)
    g.levels[k] = level
  }
  check(g.b <= SUMMIT || g.levels.analysis)
  check(g.b >= SUMMIT || !g.levels.analysis)
  check(g.b <= SECOND || g.levels.autoFold)
  check(balance(g) >= 0n)
  check(obj.logs.length <= 90)
  g.logs = obj.logs.map((l: Entry) => {
    position(l)
    check(validNum(l.at, 1e13) && typeof l.reason === 'string' && l.reason.length <= 80)
    const { b, folded, end, at, reason } = l
    return { b, folded, end, at, reason }
  })
  unlockMilestone(g)
  return g
}

export function encode(g: Game, now = Date.now()) {
  return JSON.stringify({ ...g, savedAt: now })
}
