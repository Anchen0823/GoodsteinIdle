import { ENGINE, fold1, fold2, group, resolved, SECOND, SUMMIT } from './math.ts'
import type { Game } from './game.ts'

type Lesson = {
  name: string
  glyph: string
  open: (g: Game) => boolean
  require: string
  effect: string
  formula: string
  why: string
  proof: string
  lemma?: string
}
export const lessons: Lesson[] = [
  {
    name: '遗传进位制', glyph: 'b', open: g => g.b >= 3, require: '完成第一次充能',
    effect: '每充满一圈，就会换底并减一。',
    formula: '2² → 3³ − 1 = 26',
    why: '先把整数按进制拆开，再对所有指数做同样的事。4 的二进制写作 2²，右上角的 2 也要随进制变化。',
    proof: '从 4 出发，第一步得到 26 = 2·3² + 2·3 + 2。此后指数不超过 2，进制至少是 3，所以只需保留三位。换底后减一最多向高位借位，不会增添更高位。',
    lemma: 'first',
  },
  {
    name: '序数映射', glyph: 'ω', open: g => !!g.levels.analysis, require: '跑完 21 圈后解锁分层视角',
    effect: '解锁分层视角。在进度详情里可以查看剩余序数。',
    formula: 'ab² + cb + d → ω²·a + ω·c + d',
    why: '把遗传表示里的进制换成最小的无限序数 ω。进制再大也不会改变这个映射，减一却一定让它下降。',
    proof: '以三位数为例，先比较二阶系数 a，再比较一阶系数 c，最后比较尾数 d。减一使最右边非零的一位减少，更低位增加多少都无法抵消。序数乘法不可交换，因此把有限系数写在 ω 的右侧。',
  },
  {
    name: '康托标准形', glyph: 'α', open: g => g.b > SUMMIT, require: '完成第一次二阶借位',
    effect: '识别二阶、一阶和有限项，分别显示各层进度。',
    formula: 'ω²·2 → ω² + ω·23 + 23',
    why: '按指数严格递减的次序书写序数，每个非零项带有正整数系数。借位前的二阶项有两个，借位后只剩一个。',
    proof: '在进制 24 下，24² − 1 等于 23·24 + 23。因此对 2·24² 减一，产生的两位系数都是 23，而最高位系数从 2 变成 1。',
    lemma: 'sound',
  },
  {
    name: '有限项压缩', glyph: 'Σ', open: g => !!(g.levels.compress || g.levels.efficient || g.levels.batch || g.levels.induction), require: '取得任意有限项压缩能力',
    effect: '一轮处理多个有限项，自动停止在借位边界。',
    formula: '(b, d) → (b + k, d − k)',
    why: '当 d 至少为 k 时，连续 k 步只会增加进制，消耗有限项。比如 b = 24、d = 23 时，8 步后是 b = 32、d = 15。',
    proof: '对 k 归纳。零步不改变状态。若还剩下一步，且当前尾数为正，就可以把进制加一、尾数减一，仍不会向更高位借位。',
    lemma: 'Step.finite',
  },
  {
    name: '有限归纳法', glyph: 'ℕ', open: g => !!g.levels.induction, require: '完成 20 组后用 35 洞察解锁一键清空',
    effect: '一次消去任意有限尾数。',
    formula: '(b, d) → (b + d, 0)',
    why: '即使尾数有上亿位，它依然是一个确定的自然数。取 k = d 就能把上一条公式用到尽头。',
    proof: '对 d 做归纳。d = 0 时已经结束。尾数为 d + 1 时，先做一步到 (b + 1, d)，再用归纳假设到 (b + 1 + d, 0)。',
    lemma: 'finite',
  },
  {
    name: '一阶折叠', glyph: 'F₁', open: g => !!g.levels.fold, require: '解锁一键清空后用 60 洞察解锁整组消除',
    effect: '直接消去一个 ω，不再逐项处理它产生的尾数。',
    formula: 'F₁(b) = 2b + 1',
    why: '尾数为 0 时，从一阶项借出一位。新进制为 b + 1，尾数为 b。立刻用有限归纳法消掉这 b 项，进制便成为 2b + 1。',
    proof: '进制为 5 时，ω·2 的两个一阶单位依次让进制从 5 变到 11，再变到 23。每轮的进制增量恰为借位的一步加上原进制 b 步。',
    lemma: 'one',
  },
  {
    name: '函数迭代', glyph: '2ᵏ', open: g => g.b === ENGINE, require: '启动指数引擎',
    effect: '把连续 k 次一阶折叠合并成一轮。',
    formula: 'b′ = (b + 1)·2ᵏ − 1',
    why: 'F₁(b) + 1 恰好等于 2(b + 1)。把进制先加一，反复翻倍，最后再减一。',
    proof: '令 u₀ = b + 1。每轮有 uₖ₊₁ = 2uₖ，由归纳法得到 uₖ = (b + 1)·2ᵏ。于是从进制 47 连续消去 23 个 ω 后，进制为 48·2²³ − 1 = 402,653,183。',
    lemma: 'iterate',
  },
  {
    name: '二阶折叠', glyph: 'F₂', open: g => g.end === 'zero', require: '让 4 抵达零',
    effect: '永久掌握消去一个完整 ω² 的方法，可带入 5 的试算。',
    formula: 'F₂(b) = (b + 1)·2^{b+1} − 1',
    why: '借出一个二阶单位，得到 b 个一阶单位和 b 个有限项。清完有限项后进制为 2b + 1，再做 b 次一阶折叠。',
    proof: '代入迭代公式，得到 (2b + 2)·2ᵇ − 1。把 2 提到指数里即得 F₂。起点 4 在进制 23 时剩两个二阶单位，连续应用两次 F₂，终止进制是 3·2^402653211 − 1，总步数再减 2。',
    lemma: 'two、terminates、total',
  },
]

type Badge = { name: string; goal: string; open: (g: Game) => boolean }
export const badges: Badge[] = [
  { name: '第一束光', goal: '执行第一次换底', open: g => g.b > 2 },
  { name: '逆向倒计时', goal: '看着自然数突破 100', open: g => g.b >= 7 },
  { name: '初具算力', goal: '累计获得 15 CP', open: g => g.lifetime >= 15 },
  { name: '二十一响', goal: '抵达进制 23', open: g => g.b >= SUMMIT },
  { name: '第二种刻度', goal: '首次看见剩余序数', open: g => !!g.levels.analysis },
  { name: '一化为众', goal: '向二阶项借位', open: g => g.b > SUMMIT },
  { name: '一阶之下', goal: '清空第一轮 23 个有限项', open: g => g.b >= 47 },
  { name: '初见洞察', goal: '完整消去第一个 ω', open: g => resolved(g.b) >= 1 },
  { name: '翻倍时刻', goal: '消去 5 个 ω', open: g => resolved(g.b) >= 5 },
  { name: '半程之后', goal: '消去 12 个 ω', open: g => resolved(g.b) >= 12 },
  { name: '百万进制', goal: '进制突破一百万', open: g => g.b >= 1000000 },
  { name: '有限的尽头', goal: '掌握有限归纳法', open: g => !!g.levels.induction },
  { name: '折起一阶', goal: '掌握一阶折叠', open: g => !!g.levels.fold },
  { name: '山巅', goal: '只剩最后一个二阶项', open: g => g.b >= SECOND },
  { name: '十二年之约', goal: '见到四亿多个 ω', open: g => g.b > SECOND },
  { name: '指数引擎', goal: '开始批量一阶折叠', open: g => g.folded >= 1 },
  { name: '千星同落', goal: '引擎累计折叠 1,000 个 ω', open: g => g.folded >= 1000 },
  { name: '亿位长卷', goal: '自然数突破一亿位', open: g => g.folded >= 332192754 },
  { name: '最后的无限', goal: '让剩余序数降到 ω', open: g => g.folded === SECOND - 1 },
  { name: '万物皆有终点', goal: '证明 4 可以到达零', open: g => g.end === 'zero' },
]
export const milestones = [0, 3, 4, 5, 7, 11, 13, 14, 18, 19]
const B = fold1(7n, 3)
const firstTower = group(fold2(B))
/** A finite, exact preview. b is the base of the row; B is a fixed constant
 * naming the value after three second-order folds. No huge power is expanded.
 */
export const trial = [
  { b:'2', n:'5', alpha:'ω^ω + 1', note:'5 = 2² + 1。这次多出的 1，会让第一次换底后恰好留下一个整幂。', action:'执行第一次换底' },
  { b:'3', n:'27', alpha:'ω^ω', note:'3³ + 1 − 1 = 27。指数中的 3 也等于当前进制，下一步它会一起变成 4。', action:'执行第二次换底' },
  { b:'4', n:'255', alpha:'ω³·3 + ω²·3 + ω·3 + 3', note:'4⁴ − 1 = 3·4³ + 3·4² + 3·4 + 3。出现了第一章从未见过的三阶项。', action:'用归纳法消去 3' },
  { b:'7', n:'1,197', alpha:'ω³·3 + ω²·3 + ω·3', note:'先清掉尾数。现在直接迭代三次一阶折叠，进制会变为 (7 + 1)·2³ − 1。', action:'一阶折叠 ×3' },
  { b:group(B), n:group(3n * B ** 3n + 3n * B ** 2n), alpha:'ω³·3 + ω²·3', note:'还剩三个二阶单位。刚在第一章获得的定理，可以一次折掉一个完整的 ω²。', action:'二阶折叠 ×1' },
  { b:firstTower, n:'3b³ + 2b²', alpha:'ω³·3 + ω²·2', note:'F₂(63) = 2^70 − 1。一次折叠，进制就已经有 22 位。再试一次，看看指数会多高。', action:'再次二阶折叠' },
  { b:'2^{2^70 + 70} − 1', n:'3b³ + b²', alpha:'ω³·3 + ω²', note:'指数本身变成了 2^70 + 70。最后一个二阶项消去后，记新的进制为 B。', action:'第三次二阶折叠' },
  { b:'B = F₂³(63)', n:'3B³', alpha:'ω³·3', note:'F₂³ 表示连续调用三次 F₂。低阶项清空了，现在可以向 ω³ 借位。', action:'向三阶项借位' },
  { b:'B + 1', n:'3b³ − 1', alpha:'ω³·2 + ω²·B + ω·B + B', note:'刚刚处理完三个二阶项，一次借位就又产生了 B 个。好在有限归纳法与一阶迭代仍然有效。', action:'清空 B 个有限项' },
  { b:'2B + 1', n:'2b³ + B·b² + B·b', alpha:'ω³·2 + ω²·B + ω·B', note:'代入一阶迭代公式，消完 B 个 ω 后，得到的进制恰好是 F₂(B)。', action:'批量消去 B 个 ω' },
  { b:'F₂(B)', n:'2b³ + B·b²', alpha:'ω³·2 + ω²·B', note:'还有 B 个二阶单位。能否像折叠一阶项一样，把 B 次嵌套的 F₂ 也压缩成一次运算？这就是下一章的问题。', action:'重新试算' },
] as const
