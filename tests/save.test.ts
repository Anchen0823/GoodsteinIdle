import { strict as assert } from 'node:assert'
import test from 'node:test'
import { act, advance, initial } from '../src/core/game.ts'
import { decode, encode } from '../src/core/save.ts'
import { badges, lessons, milestones, trial } from '../src/core/archive.ts'
import { ENGINE, SECOND } from '../src/core/math.ts'

test('save after a compressed jump round trips without losing subsecond progress', () => {
  const s = initial()
  s.b=24
  Object.assign(s.levels,{analysis:1,compress:2})
  act(s)
  advance(s,2.95)
  const copy = decode(encode(s, s.savedAt))
  assert.deepEqual(copy, s)
  advance(copy, 60)
  advance(s, 60)
  assert.deepEqual(copy, s)
})

test('malformed and unreachable saves are rejected', () => {
  const s = initial()
  for (const raw of ['', '1', '{}', 'nonsense', ' '.repeat(200001),
    JSON.stringify({ ...s, b: -1 }),
    JSON.stringify({ ...s, b: 2.1 }),
    JSON.stringify({ ...s, version: 4 }),
    JSON.stringify({ ...s, b: ENGINE, folded: SECOND }),
    JSON.stringify({ ...s, end: 'zero' }),
    JSON.stringify({ ...s, logs: [{ b: 'ab', reason: 38 }] }),
    JSON.stringify({ ...s, levels: { ...s.levels, compress: 555555555 } }),
    JSON.stringify({ ...s, levels: { ...s.levels, efficient: 1 } }),
    JSON.stringify({ ...s, speed: 100000 }),
    JSON.stringify({ ...s, carry: 100 }),
  ]) assert.throws(() => decode(raw))
})

test('endgame, achievements and trial can all be saved', () => {
  const s = initial()
  Object.assign(s, { b: ENGINE, folded: SECOND - 1, end: 'zero', flare: 14, lifetime: 100, preview: 10 })
  Object.assign(s.levels, { analysis: 1, induction: 1, fold: 1, autoFold: 1 })
  const g = decode(encode(s))
  assert.equal(badges.filter(b => b.open(g)).length, 20)
  assert.equal(lessons.filter(l => l.open(g)).length, 8)
  assert.equal(milestones.length, 10)
  assert.equal(trial[g.preview].b, 'F₂(B)')
})

test('non-game fields are stripped during import', () => {
  const s = initial()
  const clean = decode(JSON.stringify({ ...s, custom: 'ignored', levels: { ...s.levels, unknown: 1 } }))
  assert.deepEqual(clean, s)
})


test('v1 saves retain the current number, old automatic progress and all resources', () => {
  const g = initial()
  g.b = 13
  const old = JSON.parse(encode(g))
  Object.assign(old, {version:1, carry:0.5, cp:10, lifetime:12})
  for(const k of ['tap','charger','amplifier']) delete old.levels[k]
  for(const k of ['charge','boost','learned']) delete old[k]
  const restored = decode(JSON.stringify(old))
  assert.deepEqual([restored.b, restored.levels.charger, restored.charge, restored.cp],[13,1,33,10])
  advance(restored,33)
  assert.equal(restored.b,14)
})

test('v2 saves at former tutorial stops resume, with current pause choices respected', () => {
  for (const b of [11,23,95,767,196607,50331647,SECOND,SECOND+1,ENGINE]) {
    const old = { ...initial(), version: 2, b, learned: 0 }
    old.levels.charger=1
    old.auto.finish=false
    if (b>23) old.levels.analysis=1
    if (b>SECOND) Object.assign(old.levels,{induction:1,fold:1,autoFold:1})
    const g=decode(JSON.stringify(old))
    assert.ok(g.auto.finish)
    if (b>=23) assert.equal(g.levels.analysis,1)
    advance(g, 100, true)
    assert.ok(g.b>b || g.folded>0)
    assert.equal(g.reserve,0)
  }
  const held=initial()
  held.auto.finish=false
  held.auto.run=false
  assert.deepEqual(decode(encode(held)).auto,held.auto)
})
