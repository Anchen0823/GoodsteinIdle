import { digits, ENGINE, group, resolved, SECOND, stage, SUMMIT } from '../core/math.ts'
import { affordable, capacity, clickPower, foldWidth, item, lock, price, type Key } from '../core/economy.ts'
import { running, studyNeeded, type Game } from '../core/game.ts'
import { short } from '../core/format.ts'

export type Panel = 'theory' | 'awards' | 'manual' | 'settings' | 'saved' | 'log' | 'auto' | 'stats' | 'shop' | 'offline' | 'next' | 'reset' | 'import' | 'other' | 'help'

export const names: Partial<Record<Key, string>> = {
  analysis: '分层视角', clock: '时钟加速', parallel: '算力翻倍', cache: '快速运转',
  compress: '批量处理', power: '算力阵列', relay: '连点助手', efficient: '高效压缩',
  feedback: '额外收益', autoBuy: '自动购买', batch: '批量加速', induction: '一键清空',
  fold: '整组消除', autoFold: '自动消除', width: '批量折叠', frequency: '引擎转速',
  resonance: '共振增幅', echo: '洞察增幅', generator: '算力增压', cores: '多核运转', autoResearch: '自动研究',
}
export const label = (key: Key) => names[key] ?? item(key).name
export const insightQueue: Key[] = ['efficient','feedback','autoBuy','batch','induction','fold','autoFold']
export function nextTech(s: Game) {
  return insightQueue.find(k => !s.levels[k] && !lock(s, k))
}

export function actionName(s: Game) {
  const key = studyNeeded(s)
  if (key) {
    if (key === 'analysis') return affordable(s, key) ? '解锁下一阶段' : '继续充能'
    return '解锁' + label(key)
  }
  switch (stage(s)) {
    case 'origin':
    case 'walk': return '充能'
    case 'summit': return '开启第一层'
    case 'descent':
      if (!digits(s.b).d && !running(s)) return '消除一组'
      return '点击加速'
    case 'second': return '开启第二层'
    case 'tail': return '启动指数引擎'
    case 'engine': return '点击加速'
    case 'one': return '消除最后一组'
    case 'finite': return '归零'
    case 'fading': return '跳过'
    case 'zero': return '从 5 开始'
  }
}

export function actionGain(s: Game) {
  if (s.b < SUMMIT || (studyNeeded(s) === 'analysis' && !affordable(s, 'analysis'))) return '+' + short(clickPower(s), 2)
  if (stage(s) === 'engine') return '−' + short(Math.min(foldWidth(s), SECOND - 1 - s.folded)) + ' 组'
  if (stage(s) === 'descent' && digits(s.b).d > 0)
    return '−' + short(Math.min(digits(s.b).d, capacity(s) * (1 + s.levels.relay)))
  return ''
}

export function focusUpgrades(s: Game): Key[] {
  const l = s.levels
  if (s.b < SUMMIT) {
    if (!l.charger) return ['charger']
    return s.b < 11 ? ['charger','tap'] : ['charger','tap','amplifier']
  }
  if (s.b === ENGINE) {
    const slots: Key[] = ['width','frequency']
    if (!l.autoResearch) slots.push('autoResearch')
    else slots.push(affordable(s, 'echo') ? 'echo' : 'resonance')
    return slots
  }
  const tech = nextTech(s)
  const order: Key[] = ['clock','parallel','cache','compress','power','relay']
  const fresh = order.filter(k => !l[k] && !lock(s, k))
  const pool: Key[] = [...(tech ? [tech] : []), ...fresh.filter(k => k !== 'relay'), 'compress', 'clock', 'parallel', 'power', 'cache', 'relay']
  return [...new Set(pool)].filter(k => !lock(s, k)).slice(0, 3)
}

/** One goal in ordinary language. Derivations live in the optional handbook. */
export function hint(s: Game): string {
  if (s.b < SUMMIT) {
    if (!s.levels.charger) {
      if (s.cp >= 8) return '够了！买下自动充能，松手也能赚算力。'
      if (s.b === 2) return '先攒 8 点算力，买下自动充能。'
      return '再赚 ' + (8 - s.cp) + ' 点算力就能解锁自动充能。'
    }
    if (!s.auto.run) return '自动充能已暂停，点继续就能恢复。'
    if (s.b < 11 && !s.levels.tap) return '点击增幅让每次点击多赚 1 点，自动充能让挂机更快。'
    if (s.b < 11) return '跑完 9 圈，解锁同时强化两种收入的升级。'
    if (!s.levels.amplifier) return '双路增幅已开放，两种收入都能提高 50%。'
    if (s.b >= 20) return '还剩 ' + (SUMMIT - s.b) + ' 圈。跑满后会停下来等你。'
    return '跑满 21 圈，找出让数字变小的方法。'
  }
  const n = resolved(s.b)
  if (s.b < ENGINE) {
    const k = nextTech(s)
    if (k && affordable(s, k)) return ({
      efficient: '用第一笔洞察，让每次处理量变成 8 倍。',
      feedback: '解锁额外收益，数字越大，赚得越快。',
      autoBuy: '买下自动购买，让设备自己升级。',
      batch: '解锁批量加速，一次处理 64 倍的进度。',
      induction: '一键清空已就绪，长进度条也能直接清掉。',
      fold: '学会整组消除，以后可以一组一组地跳过。',
      autoFold: '解锁自动消除，让整组也能自动清空。',
    } as Partial<Record<Key, string>>)[k] ?? '可以购买新的升级了。'
    if (!s.auto.run) return '自动运转已暂停。'
    if (!n) return '清掉第一组，获得 3 点洞察来买更强的升级。'
    if (k) return '攒够 ' + price(s, k) + ' 点洞察，解锁' + label(k) + '。'
    if (n < 12) return '完成 12 组，解锁 64 倍批量加速。'
    if (n < 20) return '完成 20 组，解锁一键清空。'
    return '再清掉 ' + (23 - n) + ' 组，就能打开第二层。'
  }
  if (!s.levels.autoResearch) {
    if (affordable(s, 'autoResearch')) return '自动研究已就绪，引擎也可以自己升级了。'
    if (!s.levels.width) return '先升级批量折叠，看看还要等多久。'
    return '提高转速和折叠量，把等待时间压到一分钟内。'
  }
  if (!running(s)) return '引擎已暂停，在自动化中恢复运转。'
  if (s.folded < 1000000) return '引擎正在自动升级。开启超频可以更快。'
  return '已消除 ' + group(s.folded) + ' 组。' + (s.auto.finish ? '清完后会自动归零。' : '最后一组会留给你。')
}

export function milestone(s: Game): [string, string] {
  const key = studyNeeded(s)
  if (key && key !== 'analysis') return ['再解锁一个能力', '你有足够的洞察解锁「' + label(key) + '」，花费 ' + price(s,key) + ' 点。']
  switch (stage(s)) {
    case 'summit': return s.levels.analysis
      ? ['还剩两层', '每层由许多组组成。清空所有组，这个数字就会归零。']
      : ['21 圈完成！', '数字从 4 涨到了 1,058。花 15 点算力，看看它离零还有多远。']
    case 'second': return ['第一层清空！', '你已经能自动清除整组了。下一层会有多少组？']
    case 'tail': return ['足足 ' + group(SECOND) + ' 组', '每秒清一组要等 12.76 年。启动指数引擎，一次清掉更多。']
    case 'one': return ['只剩最后一组', '刚才还要等十几年，现在只差你这一下。']
    case 'finite': return ['只剩下数字本身', '不管它有多大，你已经可以一键清空。']
    case 'fading': return ['正在归零', '']
    case 'zero': return ['第一章完成', '解锁二阶折叠。带着它去试试 5。']
    default: return ['','']
  }
}
