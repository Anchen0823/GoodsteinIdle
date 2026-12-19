import type { Panel } from './content.ts'
import type { Game } from '../core/game.ts'

const paths: Record<Panel, string> = {
  shop: 'upgrades', auto: 'automation', theory: 'theorems', awards: 'achievements',
  settings: 'settings', saved: 'save', log: 'history', manual: 'math',
  stats: 'ordinal', help: 'guide', next: 'chapter-2', reset: 'reset', import: 'import', other: '',
}
export const pathFor = (id: Panel | null) => '#/' + (id ? paths[id] : '')
export function pageFor(hash: string, g: Game, pending = false): Panel | null {
  const id = (Object.keys(paths) as Panel[]).find(k => paths[k] && pathFor(k) === hash)
  if (!id || (id === 'next' && g.end !== 'zero') || (id === 'stats' && !g.levels.analysis)) return null
  if (id === 'import' && !pending) return 'saved'
  return id
}
