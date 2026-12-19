import test from 'node:test'
import { strict as assert } from 'node:assert'
import { simulate } from '../scripts/simulate.ts'
import { act, advance, buy, running, startBoost, initial, secondsToLastOmega, TICK_MS } from '../src/core/game.ts'
import { balance, emptyLevels, totalInsight } from '../src/core/economy.ts'
import { ENGINE, SECOND, stage, ordinal } from '../src/core/math.ts'

test('opening is player-paced, first purchase does not consume ring progress', () => {
  const g = initial()
  advance(g, 86400, true)
  assert.deepEqual([g.b, g.cp, g.elapsed, g.reserve], [2, 0, 0, 0])
  act(g)
  advance(g, 100)
  assert.deepEqual([g.b,g.cp],[3,1])
  assert.equal(buy(g,'charger'),false)
  for(let i=0; i<8; i++) act(g)
  assert.deepEqual([g.b,g.charge,g.cp],[5,1,9])
  assert.ok(buy(g,'charger'))
  assert.deepEqual([g.b,g.charge,g.cp],[5,1,1])
  advance(g, 5)
  assert.equal(g.b,6)
  assert.equal(buy(g,'analysis'),false)
})

test('online, offline and reserved time all pass discoveries and unlock the same ordinal', () => {
  const g = initial()
  for (let i=0; i<8; i++) act(g)
  buy(g,'charger')
  const offline = structuredClone(g)
  const banked = structuredClone(g)
  advance(g, 94)
  assert.equal(g.b,11)
  assert.ok(running(g))
  advance(g, 2633 - 94)
  assert.equal(g.b,23)
  assert.equal(g.levels.analysis,1)
  assert.equal(ordinal(g),'ω²·2')
  advance(g, 1)
  assert.equal(ordinal(g),'ω² + ω·23 + 23')
  advance(g, 71)
  assert.equal(g.b,95)
  assert.equal(balance(g),3n)
  assert.ok(running(g))
  advance(g, 10)
  advance(offline, 2715, true)
  banked.reserve = 2715 * 0.99
  banked.speed = 100
  advance(banked, 27.15)
  for (const s of [g, offline, banked]) {
    assert.equal(s.b,105)
    assert.equal(s.reserve,0)
    assert.equal(s.levels.analysis,1)
    assert.ok(startBoost(s))
    assert.ok(!startBoost(s))
    advance(s,8)
    assert.equal(s.b,129)
    assert.ok(Math.abs(s.boost-82)<1e-6)
  }
})

test('an unattended run passes all tutorials, both ω² borrows and automatic finish', () => {
  const g = initial()
  for(let i=0; i<8; i++) act(g)
  buy(g,'charger')
  advance(g, 900000000, true)
  assert.equal(stage(g),'zero')
  assert.equal(g.manual,8)
  assert.equal(g.levels.autoFold,1)
  assert.equal(g.reserve,0)
  assert.equal(g.logs.filter(x=>x.reason==='解锁序数视角').length,1)
})

test('pausing remains explicit and an early induction cannot stall a borrow', () => {
  const s = { ...initial(), b: 48*2**20-1, cp: 500, lifetime: 500 }
  s.levels.analysis=1
  assert.ok(buy(s,'induction'))
  s.auto.run=false
  advance(s,40,true)
  assert.equal(s.reserve,40)
  s.auto.run=true
  assert.ok(running(s))
  advance(s,8)
  assert.equal(s.b,ENGINE)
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

test('uninterrupted offline calculation matches 100 ms ticks, including automatic upgrades', () => {
  for (const b of [12287, ENGINE]) {
    const g = { ...initial(), b, cp: 3800, lifetime: 8000, carry: 0.47 }
    Object.assign(g.levels, { clock: 1, cache: 1, parallel: 1, analysis: 1, autoBuy: 1, efficient: 1, feedback: 1 })
    if (b === ENGINE) {
      Object.assign(g.levels, { induction: 1, fold: 1, autoFold: 1, autoResearch: 1, width: 4, frequency: 2 })
      g.folded = 2066
    }
    const unattended = structuredClone(g)
    advance(unattended, 50, true)
    for (let i = 0; i < 50000 / TICK_MS; i++) advance(g, TICK_MS / 1000)
    assert.equal(unattended.reserve, 0)
    assert.ok(unattended.purchases > 0)
    assert.deepEqual(unattended.levels, g.levels)
    assert.equal(unattended.b, g.b)
    assert.equal(unattended.folded, g.folded)
    assert.ok(Math.abs(unattended.carry - g.carry) < 1e-7)
    assert.ok(Math.abs(unattended.cp - g.cp) < 1e-6)
  }
})

test('fold estimate includes a partial cycle, a partial final batch and finite boost time', () => {
  const g = { ...initial(), b: ENGINE, folded: SECOND - 40, carry: 0.25 }
  Object.assign(g.levels, { autoFold: 1, width: 2 })
  g.auto.finish = false
  assert.equal(secondsToLastOmega(g), 9.75)
  g.speed = 10
  g.reserve = 5
  assert.equal(secondsToLastOmega(g), 4.75)
  g.reserve = 10
  assert.equal(secondsToLastOmega(g), 0.975)
  advance(g, 0.975)
  assert.equal(stage(g), 'one')
  assert.equal(secondsToLastOmega(g), 0)
})

test('automatic finish honors motion preferences and stops the clock at zero', () => {
  for (const motion of [true, false]) {
    const g = { ...initial(), b: ENGINE, folded: SECOND - 2, motion }
    Object.assign(g.levels, { analysis: 1, induction: 1, fold: 1, autoFold: 1 })
    g.auto.finish = true
    advance(g, 3600, true)
    assert.equal(stage(g), 'zero')
    assert.equal(g.elapsed, motion ? 15 : 1)
    assert.equal(g.manual, 0)
    assert.equal(g.reserve, 0)
    const done = structuredClone(g)
    advance(g, 3600, true)
    assert.deepEqual(g, done)
  }
})

test('manual purchase order cannot strand the final fold', () => {
  const g = { ...initial(), b: SECOND, levels: { ...emptyLevels(), analysis: 1 } }
  for (const k of ['batch', 'autoBuy', 'efficient', 'feedback'] as const) assert.ok(buy(g, k))
  assert.equal(balance(g), 285n)
  g.auto.finish = false
  advance(g,0.5)
  assert.ok(g.levels.autoFold)
  assert.equal(balance(g), 90n)
  advance(g,0.5)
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
      assert.ok(r.opening >= 150, JSON.stringify(r))
      assert.ok(r.minutes >= 25 && r.minutes <= (gap === 60 ? 45 : 40), JSON.stringify(r))
    }
  }
})
