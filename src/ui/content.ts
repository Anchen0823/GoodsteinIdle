import { digits, ENGINE, natural, resolved, SECOND, stage, SUMMIT } from '../core/math.ts'
import { affordable, capacity, clickPower, foldWidth, item, lock, type Key } from '../core/economy.ts'
import { running, type Game } from '../core/game.ts'
import { short } from '../core/format.ts'

export type Panel = 'theory' | 'awards' | 'manual' | 'settings' | 'saved' | 'log' | 'auto' | 'stats' | 'shop' | 'next' | 'reset' | 'import' | 'other' | 'help'

const names: Partial<Record<Key,string>> = {
  clock: '时钟加速', parallel: '并行计算', cache: '快速运转', compress: '压缩有限项', relay: '连点助手',
  feedback: '额外收益', batch: '批量加速', width: '折叠宽度', frequency: '引擎转速', resonance: '共振增幅',
  echo: '洞察增幅', generator: '算力增压', cores: '多核运转',
}
export const label = (key: Key) => names[key] ?? item(key).name
const insightQueue: Key[] = ['efficient','feedback','autoBuy','batch','induction','fold','autoFold']
export function nextTech(s: Game) {
  return insightQueue.find(k => !s.levels[k] && !lock(s, k))
}

export function actionName(s: Game) {
  switch (stage(s)) {
    case 'origin':
    case 'walk': return '充能'
    case 'summit':
    case 'second': return '展开 ω²'
    case 'descent': return digits(s.b).d ? '加速' : s.levels.fold ? '折叠 ω' : '展开 ω'
    case 'tail': return '启动引擎'
    case 'engine': return '折叠'
    case 'one': return '展开最后的 ω'
    case 'finite': return '归零'
    case 'fading': return '跳过'
    case 'zero': return '从 5 开始'
  }
}

export function actionGain(s: Game) {
  if (s.b < SUMMIT) return '+' + short(clickPower(s), 2)
  if (stage(s) === 'engine') return '−' + short(Math.min(foldWidth(s), SECOND - 1 - s.folded)) + ' ω'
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

// Keep the last step visible long enough to follow it. The handbook opens
// at the same pair of bases and stays there while the game continues.
export const exampleBase = (b: number) => Math.max(2, Math.min(22, b - 1))
export function example(b: number) {
  const from = exampleBase(b)
  return from === 2 ? '2² → 3³ − 1 = 26' :
    natural(from) + ' → ' + natural(from + 1) + '   ·   进制 ' + from + ' → ' + (from + 1)
}

export function hint(s: Game) {
  if (!s.auto.run) return '已暂停 · 点播放继续'
  if (s.b < SUMMIT) {
    if (!s.levels.charger) return s.cp >= 8 ? '现在可以开启自动充能' : '长按充能，攒 8 算力开启自动充能'
    if (s.b < 11) return '每满一圈，先换底再减一'
    return '第 21 步解锁序数视角'
  }
  if (!running(s)) return '手动演算中 · 可在自动化中恢复'
  if (s.b < SECOND) {
    if (s.b < 47) return '数字在长大，序数却在倒数'
    if (!digits(s.b).d) return '末尾减到 0，向左借一个 ω'
    if (!resolved(s.b)) return 'ω 少了一个，所以整个序数变小了'
    if (!s.levels.efficient) return '用 2 洞察，让末尾的数减得更快'
    if (!s.levels.autoBuy && resolved(s.b) >= 4) return '解锁自动购买，算力够了就能自己升级'
    return '每消去一个 ω，就能获得洞察'
  }
  if (s.b < ENGINE) return '最后的 ω² 可以展开为四亿多个 ω'
  if (s.folded >= SECOND - 1) return '当序数归零，数字也会归零'
  if (!s.levels.autoResearch && affordable(s,'autoResearch')) return '可以开启自动研究了'
  if (s.levels.width >= 4 && s.focus !== 'balanced') return s.focus === 'sprint' ? '冲刺中 · 转速 ×1.5，算力 ×0.75' : '增产中 · 算力 ×1.35，转速 ×0.75'
  return ''
}
