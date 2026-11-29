// Teaching pause (P29): which one-line prompt and which button for the first time each attack appears. Pure.
import type { Key } from '../i18n'
import type { GMove } from './gacMoves'

export type PadBtn = 'left' | 'right' | 'block'
export interface Lesson { key: Key; pulse: PadBtn[]; slash: boolean; block: boolean; dodge: -1 | 0 | 1 | null }

/** the lesson for a move as it is right now (a feint is taught as its overhead, a thrown piece with its real side) */
export function lessonFor(m: GMove): Lesson {
  const d = m.dodge, block = m.blockable
  if (m.id === 'nem') return { key: 'teach.nem', pulse: d === -1 ? ['left'] : ['right'], slash: true, block: false, dodge: d }
  if (m.id === 'dat') return { key: 'teach.dat', pulse: ['block'], slash: false, block: true, dodge: d }
  if (m.id === 'grab') return { key: 'teach.grab', pulse: ['block'], slash: false, block: true, dodge: d }
  if (d === 1 || d === -1) return { key: 'teach.sweep', pulse: [d === 1 ? 'right' : 'left'], slash: false, block, dodge: d }
  const key: Key = m.id === 'thrust' ? 'teach.thrust' : m.id === 'lao' ? 'teach.lao' : 'teach.overhead'
  return { key, pulse: ['left', 'right', 'block'], slash: false, block, dodge: d }
}
/** does this answer end the pause? (Né sideways must be the side that avoids it) */
export const answers = (l: Lesson, a: { block?: boolean; dodge?: -1 | 1; slash?: boolean }) =>
  !!((a.block && (l.block || l.pulse.includes('block'))) || (a.slash && l.slash) ||
     (a.dodge && l.dodge !== null && (l.dodge === 0 || l.dodge === a.dodge)))
