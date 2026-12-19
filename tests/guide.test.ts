import test from 'node:test'
import { strict as assert } from 'node:assert'
import { advance, initial } from '../src/core/game.ts'
import { ordinal, natural, SUMMIT } from '../src/core/math.ts'
import { example, exampleBase, hint, focusUpgrades } from '../src/ui/content.ts'
import { discoveryText } from '../src/ui/guide.ts'

test('the opening example and the handbook point to the same Goodstein step', () => {
  assert.equal(example(2), '2² → 3³ − 1 = 26')
  assert.equal(example(3), example(2))
  for (let b = 4; b <= SUMMIT; b++) {
    assert.equal(exampleBase(b), b - 1)
    assert.ok(example(b).startsWith(natural(b-1) + ' → ' + natural(b)))
  }
})

test('the first borrow is explained without hiding the shop or waiting for input', () => {
  const s = { ...initial(), b: SUMMIT }
  advance(s, 1)
  assert.equal(s.levels.analysis, 1)
  assert.equal(ordinal(s), 'ω² + ω·23 + 23')
  assert.match(discoveryText(s.b), /序数/)
  assert.deepEqual(focusUpgrades(s), ['clock','parallel','cache'])
  advance(s, 23)
  assert.match(hint(s), /借一个 ω/)
  advance(s, 1)
  assert.match(hint(s), /变小/)
  assert.equal(ordinal(s), 'ω² + ω·22 + 47')
  advance(s, 48)
  assert.equal(focusUpgrades(s)[0], 'efficient')
  assert.match(hint(s), /洞察/)
})
