import test from 'node:test'
import { strict as assert } from 'node:assert'
import { simulate } from '../scripts/simulate.ts'
import { act, acknowledge, advance, buy, discovery, startBoost, initial, secondsToLastOmega, studyNeeded, TICK_MS } from '../src/core/game.ts'
import { balance, emptyLevels, totalInsight } from '../src/core/economy.ts'
import { ENGINE, SECOND, stage } from '../src/core/math.ts'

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

test('offline and boosted play both wait for each new tutorial', () => {
  const g = initial()
  for(let i=0; i<8; i++) act(g)
  buy(g,'charger')
  advance(g, 86400 * 7, true)
  assert.equal(g.b,11)
  assert.equal(g.reserve,86400*7-93)
  const reserve=g.reserve
  g.speed=100
  advance(g, 9)
  assert.ok(!act(g))
  assert.equal(g.reserve,reserve)
  assert.equal(discovery(g),1)
  acknowledge(g)
  advance(g, 100)
  assert.equal(g.b,23)
  assert.equal(studyNeeded(g),'analysis')
  act(g)
  act(g)
  advance(g, 1)
  assert.equal(g.b,95)
  assert.equal(discovery(g),2)
  assert.equal(balance(g),3n)
  assert.equal(g.simulated,2641 - 8 + 71)
  assert.ok(!startBoost(g))
  acknowledge(g)
  assert.ok(startBoost(g))
  assert.ok(!startBoost(g))
  g.speed=1
  advance(g, 8)
  assert.equal(g.b,119)
  assert.ok(Math.abs(g.boost-82)<1e-6)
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
    const g = { ...initial(), b, learned: 3, cp: 3800, lifetime: 8000, carry: 0.47 }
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
      assert.ok(r.opening >= 150, JSON.stringify(r))
      // Checking only once a minute adds idle time at the five new stops.
      assert.ok(r.minutes >= 25 && r.minutes <= (gap === 60 ? 45 : 40), JSON.stringify(r))
    }
  }
})
