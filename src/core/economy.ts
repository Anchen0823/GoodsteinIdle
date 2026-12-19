import { baseLog, earned, ENGINE, resolved, SECOND, stage, SUMMIT, type Position } from './math.ts'

export const GROUPS = ['基础', '洞察', '引擎'] as const
export type Shop = typeof GROUPS[number]
type Item = {
  name: string
  shop: Shop
  description: string
  max: number
  price: number
  ratio?: number
  repeatPrice?: number
  after?: number
  needs?: Key
}

export const catalog = {
  charger: { name: '自动充能', shop: '基础', description: '每秒自动赚取算力', price: 8, ratio: 3.1, max: 5 },
  tap: { name: '点击增幅', shop: '基础', description: '每次点击多赚 1 点算力', price: 14, ratio: 3.5, max: 3, needs: 'charger' },
  amplifier: { name: '双路增幅', shop: '基础', description: '点击和自动充能都提升 50%', price: 135, ratio: 4, max: 2, needs: 'charger' },
  clock: { name: '时钟频率', shop: '基础', description: '运算速度 ×2，后续每级 ×1.15', price: 2, repeatPrice: 960, ratio: 3.4, max: 5 },
  parallel: { name: '并行计算', shop: '基础', description: '算力产出 ×2，后续每级 ×1.25', price: 5, repeatPrice: 1350, ratio: 4, max: 5 },
  cache: { name: '高速缓存', shop: '基础', description: '运算速度 ×3，后续每级 ×1.15', price: 10, repeatPrice: 1800, ratio: 3.8, max: 4 },
  analysis: { name: '序数视角', shop: '基础', description: '第 21 步自动解锁', price: 0, max: 1 },
  compress: { name: '有限项压缩', shop: '基础', description: '每次消去的有限项数量 ×2', price: 430, ratio: 1.7, max: 30, needs: 'analysis' },
  power: { name: '算力阵列', shop: '基础', description: '算力产出 ×1.35', price: 3200, ratio: 5, max: 4, needs: 'analysis' },
  relay: { name: '脉冲接力', shop: '基础', description: '每次手动额外执行 1 轮压缩', price: 500, ratio: 3, max: 5, needs: 'analysis' },
  efficient: { name: '高效压缩', shop: '洞察', description: '有限项压缩能力 ×8', price: 2, max: 1 },
  feedback: { name: '计算反馈', shop: '洞察', description: '随进制的对数提高算力产出', price: 5, max: 1 },
  autoBuy: { name: '自动购买', shop: '洞察', description: '自动升级时钟、并行、缓存与压缩设备', price: 10, max: 1 },
  batch: { name: '批量计算', shop: '洞察', description: '有限项压缩能力再 ×64', price: 20, max: 1, after: 12 },
  induction: { name: '有限归纳法', shop: '洞察', description: '一次清空任意长度的有限项', price: 35, max: 1, after: 20 },
  fold: { name: '一阶折叠', shop: '洞察', description: '一次消去一个完整的 ω', price: 60, max: 1, needs: 'induction' },
  autoFold: { name: '自动折叠', shop: '洞察', description: '每秒自动折叠 1 个 ω', price: 100, max: 1, needs: 'fold' },
  width: { name: '折叠宽度', shop: '引擎', description: '每轮折叠的 ω 数量 ×2', price: 3200, ratio: 3, max: 26 },
  frequency: { name: '执行频率', shop: '引擎', description: '每秒折叠轮数 ×1.5', price: 6500, ratio: 4, max: 15 },
  resonance: { name: '指数共振', shop: '引擎', description: '每级宽度的倍率提高 0.08', price: 83000, ratio: 11, max: 6 },
  echo: { name: '洞察回响', shop: '引擎', description: '每级按累计洞察提高折叠频率', price: 2000000, ratio: 500, max: 4 },
  cores: { name: '多核运算', shop: '引擎', description: '每次触发额外进行一轮折叠', price: 375000, ratio: 100, max: 4 },
  generator: { name: '指数反应堆', shop: '引擎', description: '引擎运行时算力产出 ×1.7', price: 510000, ratio: 30, max: 5 },
  autoResearch: { name: '自动研究', shop: '引擎', description: '自动购买价格最低的引擎升级', price: 12000, max: 1 },
} as const

export type Key = keyof typeof catalog
export const keys = Object.keys(catalog) as Key[]
export const starters: Key[] = ['charger','tap','amplifier']
export const item = (key: Key): Item => catalog[key]
// A rank bonus applies to the complete output of this device. Keeping it
// derived from levels makes bulk, offline and older saves identical.
export const ranks: Partial<Record<Key, { every: number; factor: number }>> = {
  compress: { every: 4, factor: 2 },
  width: { every: 4, factor: 2 },
  frequency: { every: 3, factor: 1.5 },
}
export function rankMultiplier(key: Key, level: number) {
  const rank = ranks[key]
  return rank ? rank.factor ** Math.floor(level / rank.every) : 1
}
// The engine already records every doubling. The first production reward
// is at 128 folds, followed by each power of two through 2^28.
export const FIRST_POWER = 7
export const POWER_GAIN = 1.1
export const powerRank = (folded: number) => Math.max(0, 32 - Math.clz32(folded) - FIRST_POWER)
export const nextPower = (folded: number) => 2 ** (FIRST_POWER + powerRank(folded))
export type Levels = Record<Key, number>
export const emptyLevels = () => Object.fromEntries(keys.map(k => [k, 0])) as Levels
export const focuses = {
  balanced: { name: '均衡', income: 1, rate: 1 },
  growth: { name: '增产', income: 1.35, rate: 0.75 },
  sprint: { name: '冲刺', income: 0.75, rate: 1.5 },
} as const
export type Focus = keyof typeof focuses
export function focusOf(s: Wallet) {
  return focuses[s.b === ENGINE && s.levels.width >= 4 ? s.focus : 'balanced']
}
export interface Wallet extends Position {
  focus: Focus
  levels: Levels
  cp: number
  lifetime: number
}

export function price(s: Wallet, key: Key, n = s.levels[key]) {
  const info = item(key)
  if (n === 0) return info.price
  return Math.ceil(info.repeatPrice
    ? info.repeatPrice * (info.ratio ?? 1) ** (n - 1)
    : info.price * (info.ratio ?? 1) ** n)
}

export function lock(s: Wallet, key: Key): string {
  const info = item(key)
  if (s.end === 'zero') return '本章已完成'
  if (s.levels[key] >= info.max) return '已完成'
  if (s.b === 2) return '先执行第一步'
  if (starters.includes(key)) {
    if (s.b >= SUMMIT) return '充能阶段已完成'
    if (key === 'amplifier' && s.b < 11) return '完成第 9 步解锁'
  } else if (s.b < SUMMIT) return '完成第 21 步解锁'
  if (info.shop === '引擎' && s.b < ENGINE) return '等待指数引擎'
  if (info.shop === '洞察' && !earned(s.b)) return '先消去第一个 ω'
  if (info.needs && !s.levels[info.needs]) return '需要' + item(info.needs).name
  if (info.after && resolved(s.b) < info.after) return '消去 ' + info.after + ' 个 ω 解锁'
  if (key === 'analysis' && s.b < SUMMIT) return '进制 23 时解锁'
  if (info.repeatPrice && s.levels[key] && !s.levels.analysis) return '需要序数视角'
  if (key === 'compress' && s.levels.induction) return '已由归纳法替代'
  if (key === 'relay' && s.levels.induction) return '已由归纳法替代'
  if (s.b >= SECOND && info.shop === '基础') return '基础研究已结束'
  if (info.shop === '引擎' && !s.levels.autoFold) return '需要自动折叠'
  if (s.end !== 'open' || stage(s) === 'one') return '演算接近尾声'
  return ''
}
export function usesInsight(key: Key) {
  return item(key).shop === '洞察' || key === 'echo'
}
export function totalInsight(s: Position) {
  const n = BigInt(s.folded + Number(s.end === 'zero'))
  // With b + 1 = 3 · 2^(28+i), ω number i pays 26 + i.
  return BigInt(earned(s.b)) + n * (n + 53n) / 2n
}
export function balance(s: Pick<Wallet, 'levels' | 'b' | 'folded' | 'end'>) {
  let left = totalInsight(s)
  for (const k of keys) {
    if (!usesInsight(k)) continue
    const info = item(k)
    for (let i = 0; i < s.levels[k]; i++) left -= BigInt(info.price) * BigInt(info.ratio ?? 1) ** BigInt(i)
  }
  return left
}
export function affordable(s: Wallet, key: Key) {
  return !lock(s, key) && (usesInsight(key) ? balance(s) : s.cp) >= price(s, key)
}

export type Amount = 1 | 5 | 'max'
export const departments = ['充能', ...GROUPS] as const
export type Department = typeof departments[number]
export const department = (k: Key): Department => starters.includes(k) ? '充能' : item(k).shop
export function stock(tab: Department) {
  return keys.filter(k => department(k) === tab && k !== 'analysis')
}

// Each price is individually rounded. A geometric sum would silently make
// the bundle cheaper. A locked item never becomes buyable via a quote.
export function quote(s: Wallet, key: Key, amount: Amount) {
  let count = 0, cost = 0
  if (!lock(s, key)) {
    let funds = usesInsight(key) ? Number(balance(s)) : s.cp
    const limit = Math.min(item(key).max - s.levels[key], amount === 'max' ? Infinity : amount)
    while (count < limit) {
      const next = price(s, key, s.levels[key] + count)
      if (next > funds) break
      cost += next
      funds -= next
      count++
    }
  }
  return { count, cost }
}

export function frequency(s: Wallet) {
  const { clock, cache } = s.levels
  return (clock ? 2 * 1.15 ** (clock - 1) : 1) * (cache ? 3 * 1.15 ** (cache - 1) : 1)
}
export function perCycle(s: Wallet) {
  const { parallel, power } = s.levels
  return (parallel ? 2 * 1.25 ** (parallel - 1) : 1) * 1.35 ** power
}

// Charging costs are separate from the wallet. Spending never undoes progress.
export const lapCosts = [1, 3, 4, 6, 8, 11, 16, 22, 30, 40, 52, 66, 84, 106, 136, 172, 220, 280, 356, 452, 576] as const
export function chargeCost(s: Position) {
  return lapCosts[s.b - 2] ?? 0
}
export function clickPower(s: Wallet) {
  return (1 + s.levels.tap) * 1.5 ** s.levels.amplifier
}
export function passivePower(s: Wallet) {
  const n = s.levels.charger
  return n ? 2 ** (n - 1) * 1.5 ** s.levels.amplifier : 0
}
export function production(s: Wallet) {
  if (s.b === 2 || s.end !== 'open' || stage(s) === 'one') return 0
  if (s.b < SUMMIT) return passivePower(s)
  const l = s.levels
  const base = baseLog(s)
  const extra = l.feedback ? 1 + Math.min(base, 9) / 4 : 1
  const engine = s.b === ENGINE ? (1 + (base - Math.log10(ENGINE + 1)) / 35) ** 0.41 * POWER_GAIN ** powerRank(s.folded) * 1.7 ** l.generator : 1
  return (passivePower(s) + frequency(s) * perCycle(s) * extra * engine) * focusOf(s).income
}
export function capacity(s: Wallet) {
  const l = s.levels
  return l.induction ? Infinity : 2 ** l.compress * rankMultiplier('compress', l.compress) * (l.efficient ? 8 : 1) * (l.batch ? 64 : 1)
}
export function foldWidth(s: Wallet) {
  const l = s.levels
  return Math.round((2 + l.resonance * 0.08) ** l.width) * (1 + l.cores) * rankMultiplier('width', l.width)
}
export function foldRate(s: Wallet) {
  const l = s.levels
  return l.autoFold ? focusOf(s).rate * 1.5 ** l.frequency * rankMultiplier('frequency', l.frequency) * (1 + Math.log10(Number(totalInsight(s)) + 1) / 20) ** l.echo : 0
}
export function velocity(s: Wallet) {
  return foldWidth(s) * foldRate(s)
}
