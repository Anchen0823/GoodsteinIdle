import { strict as assert } from 'node:assert'
import test from 'node:test'
import {
  digits, earned, ENGINE, exact, fold1, fold2, foldStats, natural, ordinal, origin, readout, resolved, SECOND, SUMMIT,
} from '../src/core/math.ts'

// Independent hereditary-base interpreter, including recursive exponents.
function bump(n: bigint, b: bigint): bigint {
  if (n < b) return n
  let out = 0n
  for (let e = 0n; n > 0n; e++, n /= b) out += (n % b) * (b + 1n) ** bump(e, b)
  return out
}

test('first transitions use hereditary exponents', () => {
  assert.deepEqual([2, 3, 4, 5, 6, 7].map(natural), [4n, 26n, 41n, 60n, 83n, 109n])
  assert.equal(natural(SUMMIT), 1058n)
  assert.equal(ordinal(origin()), 'ω^ω')
  assert.equal(ordinal({ ...origin(), b: SUMMIT }), 'ω²·2')
  assert.equal(bump(5n, 2n) - 1n, 27n)
  assert.equal(bump(27n, 3n) - 1n, 255n)
})

test('live fold statistics measure changes of base without expanding giant powers', () => {
  assert.deepEqual(foldStats(8, 8), { count: 0, digits: 0, steps: '0', years: '0' })
  const first = foldStats(0, 1)
  assert.equal(first.steps, '≈ 8.053 × 10^8')
  assert.equal(first.years, '≈ 2.552 × 10^1')
  for (const [i, j] of [[1, 4], [50, 73], [80, 300]]) {
    const start = fold1(BigInt(ENGINE), i)
    const finish = fold1(BigInt(ENGINE), j)
    const stats = foldStats(i, j)
    const [m, e] = Number(finish - start).toExponential(3).split('e+')
    assert.equal(stats.steps, '≈ ' + m + ' × 10^' + e)
    assert.equal(stats.digits, String(finish * BigInt(SECOND - j)).length - String(start * BigInt(SECOND - i)).length)
  }
  assert.equal(foldStats(0, SECOND - 1).digits, 121210695 - 18)
})

test('exact orbit agrees with BigInt on 20,000 consecutive steps', () => {
  let n = 4n
  for (let b = 2; b < 20002; b++) {
    assert.equal(natural(b), n)
    n = bump(n, BigInt(b)) - 1n
  }
})

test('jumps and sampled transitions preserve digits and lower the ordinal', () => {
  let x = 47053
  const bases = new Set([3,4,5,6,10,11,12,22,23,24,SECOND,SECOND+1,ENGINE-1])
  for (let i = 0; i <= 23; i++) {
    const u = 48 * 2 ** i - 1
    for (const b of [u - 1, u, u + 1]) bases.add(b)
    assert.equal(resolved(u), i)
    assert.equal(earned(u), (i * (i + 5)) / 2)
  }
  for (let i = 0; i < 5000; i++) {
    x = Math.imul(1664525, x) + 1013904223 >>> 0
    bases.add(3 + x % (ENGINE - 3))
  }
  for (const b of bases) {
    const x = digits(b)
    const y = digits(b + 1)
    assert.ok([x.a, x.c, x.d].every(v => v >= 0 && v < b))
    assert.ok(y.a < x.a || (y.a === x.a && (y.c < x.c || (y.c === x.c && y.d < x.d))))
    assert.equal(natural(b + 1), bump(natural(b), BigInt(b)) - 1n)
  }
})

test('one- and two-level folds coincide with primitive steps on small states', () => {
  for (let b = 3n; b <= 20n; b++) {
    for (let c = 1n; c < b && c < 6n; c++) {
      let n = c * b
      let p = b
      while (n > 0n) { n = bump(n, p) - 1n; p++ }
      assert.equal(fold1(b, Number(c)), p)
    }
    if (b <= 10n) {
      let n = b * b
      let p = b
      while (n > 0n) { n = bump(n, p) - 1n; p++ }
      assert.equal(fold2(b), p)
    }
  }
  assert.equal(fold2(23n), 402653183n)
  assert.equal(fold1(47n, 23), 402653183n)
  assert.equal(fold1(BigInt(SECOND), 1), BigInt(ENGINE))
})

test('symbolic boundary and last finite borrow', () => {
  const p = { ...origin(), b: ENGINE }
  assert.equal(natural(ENGINE), (3n * 2n ** 28n - 1n) * BigInt(SECOND))
  for (let i = 0; i < 1000; i++) {
    p.folded = i
    const n = fold1(BigInt(ENGINE), i) * BigInt(SECOND - i)
    assert.equal(readout(p).size, String(n).length)
  }
  p.folded = SECOND - 1
  assert.equal(ordinal(p), 'ω')
  assert.equal(exact(p).value, '3·2^402,653,210 − 1')
  const final = { ...p, end: 'finite' as const }
  assert.equal(exact(final).value, exact(p).value)
  assert.equal(exact(final).base, '3·2^402,653,210')
  const end = { ...p, end: 'zero' as const }
  assert.equal(exact(end).steps, '3·2^402,653,211 − 3')
  assert.equal(readout(end, true).size, 121210695)
  assert.equal(ordinal(end), '0')
})
