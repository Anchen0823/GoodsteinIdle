import { group, type Readout } from './math.ts'
export function short(n: number | bigint, dec = 1) {
  const x = Number(n)
  if (x === Infinity) return '∞'
  if (x < 1000) return x.toFixed(dec).replace(/\.?0+$/, m => m[0] === '.' ? '' : m)
  if (x < 100000) return group(Math.floor(x))
  if (x < 1e8) return +(x / 1e4).toFixed(2) + '万'
  if (x < 1e12) return +(x / 1e8).toFixed(2) + '亿'
  return x.toExponential(2).replace('e+', 'e')
}
export function clock(seconds: number) {
  const two = (n: number) => String(Math.floor(n)).padStart(2, '0')
  return [two(seconds / 3600), two(seconds / 60 % 60), two(seconds % 60)].join(':')
}
export function timeText(seconds: number) {
  if (seconds < 60) return Math.ceil(seconds) + ' 秒'
  if (seconds < 3600) return Math.floor(seconds / 60) + ' 分 ' + Math.floor(seconds % 60) + ' 秒'
  if (seconds < 86400) return +(seconds / 3600).toFixed(1) + ' 小时'
  if (seconds < 31557600) return +(seconds / 86400).toFixed(1) + ' 天'
  return +(seconds / 31557600).toFixed(2) + ' 年'
}
export function decreasing(progress: number): Readout {
  const t = Math.min(1, Math.max(0, progress))
  const list = ['1,000', '100', '10', '3', '2', '1']
  if (t >= 0.72) {
    const text = list[Math.min(5, Math.floor((t - 0.72) / 0.28 * 6))]
    return { text, size: text.replace(',', '').length, approx: false }
  }
  const pow = Math.round(121210694 * Math.exp(-16.3 * t / 0.72))
  return { text: '10^' + group(pow), size: pow + 1, approx: true }
}
