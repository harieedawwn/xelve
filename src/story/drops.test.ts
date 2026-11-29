import { describe, it, expect } from 'vitest'
import { defaults } from '../core/save'
import { grant } from './drops'
describe('drops', () => {
  it('Người gác unlocks Dao + Kiếm once', () => {
    const s = defaults()
    expect(grant(s, 'nguoigac')).toEqual(['dao', 'kiem'])
    expect(s.unlocked).toEqual(['khoi', 'dao', 'kiem'])
    expect(grant(s, 'nguoigac')).toEqual([])
    expect(s.drops).toEqual(['nguoigac'])
  })
})

import { unlockAll } from './progress'
import { CH1 } from '../levels/ch1'
describe('unlockAll (?moKhoa)', () => {
  it('opens every level, Bản vẽ and material', () => {
    const s = defaults(); unlockAll(s, CH1, ['a', 'b'], ['chi'])
    expect(s.progress.level).toBe(CH1.length); expect(s.unlocked).toEqual(expect.arrayContaining(['l2', 'l3', 'a', 'b'])); expect(s.materials.chi).toBeGreaterThanOrEqual(30)
  })
})
