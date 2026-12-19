import test from 'node:test'
import { strict as assert } from 'node:assert'
import { act, advance, autoPurchase, buy, buyMany, buyPage, initial } from '../src/core/game.ts'
import {
  balance, capacity, focusOf, foldRate, foldWidth, nextPower, powerRank, price, production, quote, stock, type Key,
} from '../src/core/economy.ts'
import { ENGINE, SECOND, SUMMIT } from '../src/core/math.ts'
import { decode, encode } from '../src/core/save.ts'
import { pageFor, pathFor } from '../src/ui/navigation.ts'
import { simulate } from '../scripts/simulate.ts'

function engine() {
  const g = { ...initial(), b: ENGINE, folded: 40000000, cp: 8000000, lifetime: 8000000 }
  Object.assign(g.levels,{analysis:1, induction:1, fold:1, autoFold:1})
  return g
}

test('buy 5 and max use individual rounded costs, remaining levels and current funds', () => {
  for (const amount of [5, 'max'] as const) {
    for (const k of ['clock','charger','compress','width','frequency','echo','autoResearch'] as Key[]) {
      const g = ['clock','charger','compress'].includes(k)
        ? { ...initial(), b:k==='charger'?12:SUMMIT, cp:8000000, lifetime:8000000 }
        : engine()
      if(g.b===SUMMIT) g.levels.analysis=1
      const ref=structuredClone(g)
      const before=balance(g)
      const {count,cost}=quote(g,k,amount)
      assert.ok(count>0,k)
      assert.deepEqual(g,ref)
      assert.equal(buyMany(g,k,amount),count)
      for(let i=0;i<(amount==='max'?100:5);i++) if(!buy(ref,k)) break
      assert.deepEqual(g,ref)
      assert.equal(cost,k==='echo' ? Number(before-balance(g)) : ref.lifetime-g.cp)
    }
  }
  const g = engine()
  g.cp = price(g,'width') + price(g,'width',1) - 0.1
  assert.deepEqual(quote(g,'width',5), {count:1,cost:3200})
  assert.equal(buyMany(g,'width',5),1)
  assert.ok(g.cp>0 && g.cp<price(g,'width'))
})

test('buy-all is limited to the selected department and honors prerequisites', () => {
  const g=initial()
  assert.equal(buyPage(g,'充能'),0)
  for(let i=0;i<8;i++) act(g)
  assert.equal(buyPage(g,'充能'),1)
  assert.equal(g.levels.charger,1)
  assert.equal(g.cp,0)
  const mid={...initial(),b:191,cp:20000,lifetime:20000}
  mid.levels.analysis=1
  const cash=balance(mid)
  assert.ok(buyPage(mid,'基础')>0)
  assert.equal(balance(mid),cash)
  assert.equal(mid.levels.charger,0)
  assert.equal(mid.levels.width,0)
  const cp=mid.cp
  assert.equal(buyPage(mid,'洞察'),2)
  assert.equal(mid.cp,cp)
  assert.equal(balance(mid),0n)
  const end=engine()
  assert.ok(buyPage(end,'引擎')>0)
  assert.ok(balance(end)>=0n && end.cp>=0)
  assert.equal(buyPage(end,'引擎'),0)
  assert.ok(stock('引擎').every(k=>!quote(end,k,1).count))
})

test('recurring multipliers apply at the exact threshold even when acquired in bulk', () => {
  const g=engine()
  g.levels.width=3
  assert.equal(foldWidth(g),8)
  assert.ok(buy(g,'width'))
  assert.equal(foldWidth(g),32)
  g.levels.width=8
  assert.equal(foldWidth(g),1024)
  g.levels.frequency=3
  assert.equal(foldRate(g),1.5**4)
  const mid={...initial(), b:24, cp:99999, lifetime:99999}
  mid.levels.analysis=1
  buyMany(mid,'compress',5)
  assert.equal(capacity(mid),64)
  assert.deepEqual([0,127,128,255,256,SECOND-1].map(powerRank),[0,0,1,1,2,22])
  assert.deepEqual([0,128,256].map(nextPower), [128,256,512])
  g.folded=127
  const before=production(g)
  g.folded++
  assert.ok(production(g)>before*1.1)
})

test('engine allocation is reversible, earned, and survives old and new saves', () => {
  const g=engine()
  const cp=production(g), rate=foldRate(g)
  g.focus='sprint'
  assert.equal(focusOf(g).name,'均衡')
  g.levels.width=4
  assert.equal(production(g),cp*0.75)
  assert.equal(foldRate(g),rate*1.5)
  g.focus='growth'
  assert.equal(production(g),cp*1.35)
  assert.equal(foldRate(g),rate*0.75)
  assert.equal(decode(encode(g)).focus,'growth')
  g.focus='balanced'
  assert.equal(production(g),cp)
  const legacy=decode(JSON.stringify({...g,focus:undefined,autoInsight:undefined}))
  assert.equal(legacy.focus,'balanced')
  assert.equal(legacy.autoInsight,false)
  assert.throws(()=>decode(JSON.stringify({...g,focus:'toString'})))
})

test('automatic insight spending is earned, opt-in and respects pause', () => {
  const g={...initial(),b:48*2**12-1}
  g.levels.analysis=1
  g.autoInsight=true
  autoPurchase(g)
  assert.equal(g.levels.efficient,0)
  assert.ok(buy(g,'autoBuy'))
  g.autoInsight=false
  autoPurchase(g)
  assert.equal(g.levels.efficient,0)
  g.autoInsight=true
  g.auto.run=false
  advance(g,2,true)
  assert.equal(g.levels.efficient,0)
  g.auto.run=true
  advance(g,2,true)
  assert.equal(g.levels.efficient,1)
  assert.equal(g.levels.batch,1)
  assert.equal(g.levels.induction,0)
  assert.equal(decode(encode(g)).autoInsight,true)
})

test('shop and automation deep links work, private or locked pages are guarded', () => {
  const g=initial()
  assert.equal(pageFor('#/upgrades',g),'shop')
  assert.equal(pageFor('#/automation',g),'auto')
  assert.equal(pageFor('#/chapter-2',g),null)
  assert.equal(pageFor('#/import',g),'saved')
  assert.equal(pageFor('#/ordinal',g),null)
  assert.equal(pageFor('#/other',g),null)
  assert.equal(pageFor(pathFor('stats'),engine()),'stats')
})

test('idle play has regular rewards and time to experiment after unlocking research', () => {
  const run=simulate(5)
  assert.ok(run.autoAfter && run.autoAfter<180)
  assert.ok(run.medianGap>=10 && run.medianGap<=30)
  assert.ok(run.maxGap<90)
  assert.ok(run.total-run.beforeEngine>900)
})
