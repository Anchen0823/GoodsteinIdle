import { digits, ENGINE, group, resolved, SECOND, stage, SUMMIT } from '../core/math.ts'
import { affordable, capacity, foldWidth, item, type Key } from '../core/economy.ts'
import { studyNeeded, type Game } from '../core/game.ts'
import { short } from '../core/format.ts'

export type Panel = 'theory' | 'awards' | 'manual' | 'settings' | 'log' | 'stats' | 'auto' | 'shop' | 'saved' | 'offline' | 'next' | 'reset' | 'import' | 'other' | 'reveal' | 'years'

export function verb(s: Game) {
  const key = studyNeeded(s)
  if (key) {
    if (key === 'analysis') return affordable(s, key) ? '解锁序数视角' : '积累算力'
    return '习得' + item(key).name
  }
  switch (stage(s)) {
    case 'origin':
    case 'walk': return '执行下一步'
    case 'summit': return '借出一个 ω²'
    case 'descent': {
      if (!digits(s.b).d) return s.levels.fold ? '折叠一个 ω' : '向 ω 借位'
      if (s.levels.induction) return '清空有限项'
      return capacity(s) > 1 ? '压缩有限项' : '执行下一步'
    }
    case 'second': return '最后的二阶借位'
    case 'tail': return '清空有限项'
    case 'engine': return '折叠 ' + short(Math.min(foldWidth(s), SECOND - s.folded - 1)) + ' 个 ω'
    case 'one': return '最后一次借位'
    case 'finite': return '使用有限归纳法'
    case 'fading': return '跳过演出'
    case 'zero': return '从 5 开始'
  }
}
export function nextTask(s: Game): [string, string] {
  const wait = studyNeeded(s)
  if (wait && wait !== 'analysis') return ['折叠的准备', '点击中央按钮习得「' + item(wait).name + '」，再向最后的二阶项借位。']
  switch (stage(s)) {
    case 'origin': return ['使数字归零', '把每个 2 换成 3，再减 1。']
    case 'walk':
      if (s.b <= 6) return ['4 为什么变成了 26？', '4 写成 2²。底数和指数都要换底，于是得到 3³ − 1 = 26。']
      return ['数字怎么越来越大？', '每步都把进制加一，再减去 1。到进制 23 时，研究「结构分析」寻找另一种计数方式。']
    case 'summit':
      return s.levels.analysis
        ? ['看不见的倒计时', '把式子中的进制换成 ω，就得到序数。自然数从 4 增至 1,058，序数却从 ω^ω 降到了 ω²·2。']
        : ['在 1,058 处停一停', '用 15 CP 研究「结构分析」，揭开数字背后一直减少的量。停在此处仍会积累算力。']
    case 'descent': {
      const n = resolved(s.b)
      if (!n) return ['第一次二阶借位', '借出一个 ω²，换来 23 个 ω 和 23 个有限项。有限项清零后，向 ω 借位并清完新尾数，可获得洞察。']
      if (!s.levels.efficient) return ['第一次洞察', '完整消掉了一个 ω，进制几乎翻倍。用 2 点洞察研究「高效压缩」，每轮就能消去 8 倍的有限项。']
      if (!s.levels.autoBuy) return ['让计算自己前进', '在「洞察」中研究计算反馈和自动购买。算力会随进制增长，设备也能自行升级。']
      if (n < 12) return ['压缩有限项', '已经消去 ' + n + ' / 23 个 ω。自动购买会优先选择便宜的设备。消去 12 个 ω 后可研究「批量计算」。']
      if (!s.levels.batch) return ['批量计算已开放', '用 20 洞察将有限项压缩能力再提高 64 倍。观察现在一轮能处理多少项。']
      if (n < 20) return ['从压缩到归纳', '消去 20 个 ω，就能研究「有限归纳法」，让任意长的有限尾数在一步内归零。']
      if (!s.levels.induction) return ['不必再逐项计算', '打开「洞察」研究有限归纳法、一阶折叠与自动折叠。接下来，你将直接处理 ω。']
      if (!s.levels.autoFold) return ['让公式接管演算', '继续研究一阶折叠与自动折叠。清空尾数后，每消去一个 ω 都会把进制 b 变成 2b + 1。']
      return ['最后几个一阶项', '下一次二阶借位即将到来。']
    }
    case 'second': return ['只剩下最后一个 ω²', '已经消去了 23 个 ω。现在的进制是 ' + group(SECOND) + '，再借一次会发生什么？']
    case 'tail': return ['四亿次无限', '一秒折叠一个 ω，需要 12.76 年。用有限归纳法清空尾数，启动指数引擎。']
    case 'engine': return s.levels.autoResearch
      ? ['让等待加速缩短', '随着进制膨胀，算力随之增加。升级折叠宽度和执行频率，将亿万次演算合并成一轮。']
      : ['指数引擎', '优先提升折叠宽度和执行频率。积累足够的 CP 研究「自动研究」，让引擎在离线时也能自行升级。']
    case 'one': return ['只剩一个 ω', '自然数已有上亿位，序数却只剩最后一个 ω。再借一次，就能耗尽所有无限项。']
    case 'finite': return ['无限已经耗尽', '现在，只剩下有限。无论这个数有多大，你已经拥有让它归零的办法。']
    case 'fading': return ['无限已经耗尽', '现在，只剩下有限。']
    case 'zero': return ['你证明了 4 可以抵达零。', '用新定理去看看 5。']
  }
}

export function recommended(s: Game): Key | null {
  const waiting = studyNeeded(s)
  if (waiting) return waiting
  if (s.b < SUMMIT) return (['clock','parallel','cache'] as Key[]).find(k => !s.levels[k]) ?? null
  if (s.b === SUMMIT || s.b === SECOND || s.b === SECOND + 1) return null
  if (s.b === ENGINE) {
    if (stage(s) !== 'engine') return null
    const pick: Key[] = ['autoResearch','echo','width','frequency','resonance','cores','generator']
    return pick.find(k => affordable(s, k)) ?? null
  }
  const pick: Key[] = ['efficient','feedback','autoBuy','batch','induction','fold','autoFold','clock','parallel','cache','compress','power']
  return pick.find(k => affordable(s, k)) ?? null
}
