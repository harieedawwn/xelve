import { describe, it, expect } from 'vitest'
import { GMOVES } from './gacMoves'
import { lessonFor, answers } from './gacTeach'
import { vi } from '../i18n/vi'

describe('teaching lessons', () => {
  it('every move has a line in vi.ts and a button to pulse', () => {
    for (const m of Object.values(GMOVES)) { const l = lessonFor(m); expect(vi[l.key], m.id).toBeTruthy(); expect(l.pulse.length, m.id).toBeGreaterThan(0) }
  })
  it('sweeps want the avoiding side; slam / grab want Đỡ; a throw wants a slash or the opposite Né', () => {
    expect(lessonFor(GMOVES.sweepL).pulse).toEqual(['right']); expect(lessonFor(GMOVES.sweepR).pulse).toEqual(['left'])
    expect(answers(lessonFor(GMOVES.sweepL), { dodge: -1 })).toBe(false); expect(answers(lessonFor(GMOVES.sweepL), { dodge: 1 })).toBe(true)
    expect(lessonFor(GMOVES.dat).pulse).toEqual(['block']); expect(answers(lessonFor(GMOVES.grab), { block: true })).toBe(true)
    const nem = lessonFor({ ...GMOVES.nem, dodge: 1 }); expect(nem.pulse).toEqual(['right'])
    expect(answers(nem, { slash: true })).toBe(true); expect(answers(nem, { dodge: -1 })).toBe(false); expect(answers(nem, { block: true })).toBe(false)
  })
})
