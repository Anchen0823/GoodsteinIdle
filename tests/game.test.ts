import test from 'node:test'
import { strict as assert } from 'node:assert'
import { simulate } from '../scripts/simulate.ts'
import { act, advance, buy, initial, studyNeeded } from '../src/core/game.ts'
import { balance, emptyLevels, totalInsight } from '../src/core/economy.ts'
import { ENGINE, SECOND, stage } from '../src/core/math.ts'

test('origin is inert and first action unlocks automatic steps', () => {
  const g = initial()
  advance(g, 86400, true)
  assert.deepEqual([g.b, g.cp, g.elapsed, g.reserve], [2, 0, 0, 0])
  act(g)
  assert.equal(g.cp, 1)
  advance(g, 1)
  assert.equal(g.b, 4)
  assert.ok(buy(g, 'clock'))
  assert.equal(g.cp, 0)
  advance(g, 0.5)
  assert.equal(g.b, 5)
  assert.equal(buy(g, 'analysis'), false)
  advance(g, 15)
  assert.equal(stage(g), 'summit')
  assert.equal(studyNeeded(g), 'analysis')
  act(g)
  assert.equal(g.levels.analysis, 1)
  act(g)
  assert.equal(g.b, 24)
})

test('unlimited offline reserve at discovery and no double consumption', () => {
  const g = initial()
  act(g)
  advance(g, 86400 * 7, true)
  assert.equal(g.b, 23)
  assert.equal(g.reserve, 86400 * 7 - 20)
  const reserve = g.reserve
  g.speed = 100
  advance(g, 1)
  assert.equal(g.reserve, reserve)
  act(g)
  act(g)
  advance(g, 1)
  assert.equal(g.b, 95)
  assert.equal(g.reserve, reserve - 70)
  assert.equal(balance(g), 3n)
  assert.equal(g.simulated, 92)
})

test('insight for exponent folds uses an exact integer sum', () => {
  const g = { ...initial(), b: ENGINE }
  let accumulated = 322n
  for (let i = 1; i < 500; i++) {
    g.folded = i
    accumulated += BigInt(26 + i)
    assert.equal(totalInsight(g), accumulated)
  }
  g.folded = SECOND - 1
  assert.equal(totalInsight(g), 322n + BigInt(SECOND - 1) * BigInt(SECOND + 52) / 2n)
})

test('manual purchase order cannot strand the final fold', () => {
  const g = { ...initial(), b: SECOND, levels: { ...emptyLevels(), analysis: 1 } }
  for (const k of ['batch', 'autoBuy', 'efficient', 'feedback'] as const) assert.ok(buy(g, k))
  assert.equal(balance(g), 285n)
  for (let i = 0; i < 3; i++) assert.ok(act(g))
  assert.equal(balance(g), 90n)
  act(g)
  assert.equal(stage(g), 'tail')
  act(g)
  assert.equal(stage(g), 'engine')
  advance(g, 500000000, true)
  assert.equal(stage(g), 'one')
  assert.equal(g.reserve, 500000000 - (SECOND - 1))
  act(g)
  assert.equal(stage(g), 'finite')
  act(g)
  advance(g, 13)
  assert.equal(stage(g), 'fading')
  advance(g, 1)
  assert.equal(stage(g), 'zero')
  assert.ok(balance(g) > BigInt(Number.MAX_SAFE_INTEGER))
})

test('simulated natural runs reach zero within the design target', () => {
  for (const gap of [1, 5, 10, 30, 60]) {
    for (const assist of [0, 1]) {
      const r = simulate(gap, assist)
      assert.equal(r.stage, 'zero')
      assert.ok(r.minutes >= 25 && r.minutes <= 40, JSON.stringify(r))
    }
  }
})
