import { advance, act, buy, initial, running, studyNeeded, type Game } from '../src/core/game.ts'
import { stage, resolved, SECOND } from '../src/core/math.ts'
import { balance, capacity, frequency, keys, production, velocity, type Key } from '../src/core/economy.ts'

/** A player who checks the shop every few seconds, buys affordable equipment,
 * and confirms the discoveries. Does not speed up time or inject resources. */
export function simulate(interval = 5, assist = 0, trace = false) {
  const s = initial()
  const details: Record<string, number | string>[] = []
  let last = ''
  let started = 0
  let nextShop = 0
  function report(s: Game) {
    if (stage(s) === 'engine' && !started) started = s.elapsed
    const name = stage(s) === 'engine' ? '引擎 ' + Math.floor((s.elapsed - started) / 60) + 'm' :
      stage(s) === 'descent' ? 'ω×' + resolved(s.b) : stage(s)
    if (name === last) return
    last = name
    if (details.length < 80) details.push({
      stage: name, seconds: Math.round(s.elapsed), cp: Math.round(s.cp),
      gain: Math.round(production(s)), insight: Number(balance(s)), speed: Math.round(frequency(s) * 10) / 10,
      batch: capacity(s), width: s.levels.width, rate: Math.round(velocity(s)), remaining: SECOND - s.folded,
    })
  }
  const order: Key[] = ['analysis', 'clock', 'parallel', 'cache', 'compress', 'power',
    'efficient', 'feedback', 'autoBuy', 'batch', 'induction', 'fold', 'autoFold',
    'autoResearch', 'generator', 'width', 'frequency', 'resonance', 'echo', 'cores']
  act(s)
  while (s.end !== 'zero' && s.elapsed < 14400) {
    if (s.elapsed >= nextShop) {
      for (const k of order) buy(s, k)
      if (!running(s) && s.end === 'open' && !studyNeeded(s)) act(s)
      else if (s.end === 'finite') act(s)
      nextShop += interval
    }
    if (assist && running(s) && s.elapsed % assist === 0) act(s)
    report(s)
    advance(s, 0.5)
  }
  report(s)
  if (trace) {
    console.table(details)
    console.log('升级', keys.map(k => k + ':' + s.levels[k]).join(' '))
  }
  return { interval, assist, stage: stage(s), beforeEngine: started, total: s.elapsed, minutes: +(s.elapsed / 60).toFixed(2) }
}

if (process.argv[1]?.replaceAll('\\', '/').endsWith('/simulate.ts')) {
  simulate(5, 0, true)
  console.table([1, 3, 5, 10, 20, 30, 60].flatMap(i => [simulate(i), simulate(i, 1)]))
}
