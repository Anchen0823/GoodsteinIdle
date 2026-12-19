/**
 * Exact coordinates on the orbit of 4. Before the second borrow the base alone
 * determines all coefficients. After the second tail we store the exponent
 * offset of 3 · 2^e − 1. No logarithm or floating-point approximation drives
 * a Goodstein transition.
 */
export const SUMMIT = 23
export const SECOND = 48 * 2 ** 23 - 1
export const ENGINE = 2 * SECOND + 1
export const FINAL_EXPONENT = 28 + SECOND
export type End = 'open' | 'finite' | 'fading' | 'zero'
export interface Position {
  b: number
  folded: number
  end: End
}
export interface Digits { a: number; c: number; d: number }
export const origin = (): Position => ({ b: 2, folded: 0, end: 'open' })

/** Digits only exist as JS integers in the non-symbolic segment. */
export function digits(b: number): Digits {
  if (!Number.isSafeInteger(b) || b < 3 || b > ENGINE) throw new RangeError('进制超出三位分解范围')
  if (b <= 5) return { a: 2, c: 2, d: 5 - b }
  if (b <= 11) return { a: 2, c: 1, d: 11 - b }
  if (b <= SUMMIT) return { a: 2, c: 0, d: SUMMIT - b }
  if (b <= SECOND) {
    // 24..47, 48..95, ... 201326592..402653183
    const k = 31 - Math.clz32(Math.floor(b / 24))
    return { a: 1, c: 23 - k, d: 48 * 2 ** k - 1 - b }
  }
  return { a: 0, c: SECOND, d: ENGINE - b }
}

export function natural(b: number): bigint {
  if (b === 2) return 4n
  const { a, c, d } = digits(b)
  const B = BigInt(b)
  return (BigInt(a) * B + BigInt(c)) * B + BigInt(d)
}

export function fold1(b: bigint, k: number) {
  return ((b + 1n) << BigInt(k)) - 1n
}
export function fold2(b: bigint) {
  if (b < 0n || b > 100_000n) throw new RangeError('请使用符号二阶折叠')
  return fold1(b, Number(b + 1n))
}

export type Stage = 'origin' | 'walk' | 'summit' | 'descent' | 'second' | 'tail' | 'engine' | 'one' | Exclude<End, 'open'>
export function stage(p: Position): Stage {
  if (p.end !== 'open') return p.end
  if (p.b === 2) return 'origin'
  if (p.b < SUMMIT) return 'walk'
  if (p.b === SUMMIT) return 'summit'
  if (p.b < SECOND) return 'descent'
  if (p.b === SECOND) return 'second'
  if (p.b < ENGINE) return 'tail'
  return p.folded === SECOND - 1 ? 'one' : 'engine'
}

/** Count completed ω terms of the first, 23-term block, including their tails. */
export function resolved(b: number) {
  if (b < 47) return 0
  if (b >= SECOND) return 23
  return 31 - Math.clz32(Math.floor((b + 1) / 48))
}
export function earned(b: number) {
  const n = resolved(b)
  // Rewards 3, 4, ..., 25 at b = 95, 191, ...
  return (n * (n + 5)) / 2
}

export const group = (n: number | bigint) => n.toLocaleString('en-US')
export function polynomial(digits: Digits, symbol: string, ordinal = false) {
  function term(coefficient: number, power: string) {
    if (!coefficient) return ''
    if (coefficient === 1) return power
    return ordinal ? power + '·' + group(coefficient) : group(coefficient) + '·' + power
  }
  const { a, c, d } = digits
  return [term(a, symbol + '²'), term(c, symbol), d ? group(d) : ''].filter(Boolean).join(' + ') || '0'
}

export function ordinal(p: Position) {
  if (p.end === 'zero') return '0'
  if (p.end !== 'open') return power(28 + p.folded, 1)
  if (p.b === 2) return 'ω^ω'
  if (p.b < ENGINE) return polynomial(digits(p.b), 'ω', true)
  return polynomial({ a: 0, c: SECOND - p.folded, d: 0 }, 'ω', true)
}
function power(e: number, minus: number) {
  return '3·2^' + group(e) + (minus ? ' − ' + minus : '')
}

export function exact(p: Position) {
  if (p.b < ENGINE) {
    return {
      base: group(p.b),
      value: group(natural(p.b)),
      expression: p.b === 2 ? '2²' : polynomial(digits(p.b), group(p.b)),
      steps: group(p.b - 2),
    }
  }
  const zero = p.end === 'zero'
  const finite = !zero && p.end !== 'open'
  const e = zero ? FINAL_EXPONENT : 28 + p.folded
  const base = power(e, finite ? 0 : 1)
  const c = SECOND - p.folded
  const value = zero ? '0' : finite || c === 1 ? power(e, 1) : group(c) + '·(' + base + ')'
  return {
    base, value, expression: zero || finite ? value : c === 1 ? 'b' : group(c) + '·b',
    steps: power(e, finite ? 2 : 3),
  }
}

/** Even at very high powers only render mantissas and sizes, never expand 2^402653211. */
export interface Readout { text: string; size: number; approx: boolean }
export function scientific(log10: number): Readout {
  const e = Math.floor(log10)
  const m = (10 ** (log10 - e)).toFixed(3)
  return { text: (m === '10.000' ? '1.000' : m) + ' × 10^' + group(e + Number(m === '10.000')), size: e + 1, approx: true }
}
export function displayBig(n: bigint, limit: number): Readout {
  const size = String(n).length
  return size <= limit
    ? { text: group(n), size, approx: false }
    : scientific(Math.log10(Number(n)))
}
export function readout(p: Position, base = false, limit = 8): Readout {
  if (!base && p.end === 'zero') return displayBig(0n, limit)
  if (p.b < ENGINE) return displayBig(base ? BigInt(p.b) : natural(p.b), limit)
  const e = p.end === 'zero' ? FINAL_EXPONENT : 28 + p.folded
  const k = base || p.end !== 'open' ? 1 : (SECOND - p.folded)
  const minus = !base || p.end === 'open' || p.end === 'zero'
  if (e <= 160) return displayBig(((3n << BigInt(e)) - BigInt(minus)) * BigInt(k), limit)
  return scientific(Math.log10(3 * k) + e * Math.LOG10E * Math.LN2)
}

export function baseLog(p: Position) {
  return p.b < ENGINE ? Math.log10(p.b + 1) :
    Math.log10(3) + (p.end === 'zero' ? FINAL_EXPONENT : 28 + p.folded) * Math.log10(2)
}

/** Moving from fold i to j advances the base by
 * 3 · 2^(28 + j) · (1 − 2^(i − j)). That is exactly the number of
 * uncompressed steps, including the borrows. Only the readout is rounded. */
export function foldStats(from: number, to: number) {
  const count = to - from
  if (count <= 0) return { count: 0, digits: 0, steps: '0', years: '0' }
  const digitsAt = (i: number) => readout({ b: ENGINE, folded: i, end: 'open' }).size
  const log = Math.log10(3) + (28 + to) * Math.log10(2) + Math.log10(1 - 2 ** -count)
  return {
    count, digits: digitsAt(to) - digitsAt(from),
    steps: '≈ ' + scientific(log).text,
    years: '≈ ' + scientific(log - Math.log10(31557600)).text,
  }
}
