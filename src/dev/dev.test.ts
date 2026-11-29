import { describe, it, expect } from 'vitest'
import { defaults } from '../core/save'
import { CH1 } from '../levels/ch1'
import { unlockAll, UNLIMITED } from './unlock'

describe('dev unlockAll', () => {
  it('opens every level, Bản vẽ and material with unlimited stock', () => {
    const s = defaults(); unlockAll(s, CH1, ['a', 'b'], ['chi'])
    expect(s.progress.level).toBe(CH1.length); expect(s.unlocked).toEqual(expect.arrayContaining(['l2', 'l3', 'a', 'b']))
    expect(s.materials.chi).toBe(UNLIMITED); expect(s.materials.mau).toBe(UNLIMITED)
  })
})
