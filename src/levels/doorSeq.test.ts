import { describe, it, expect } from 'vitest'
import { DOOR_SEQ, doorPhase } from './doorSeq'
import { gridStrokes } from '../ui/doorfx'
describe('exit door', () => {
  it('opens only after the push and is fully open before the grid', () => {
    expect(doorPhase(0).open).toBe(0); expect(doorPhase(DOOR_SEQ.openEnd).open).toBe(1)
    expect(DOOR_SEQ.flood).toBeLessThan(DOOR_SEQ.grid); expect(DOOR_SEQ.openEnd).toBeLessThan(DOOR_SEQ.grid)
  })
  it('grid strokes stay on screen, floor rays first', () => {
    const s = gridStrokes(); expect(s.length).toBeGreaterThan(20)
    for (const k of s.flat()) { expect(k).toBeGreaterThanOrEqual(0); expect(k).toBeLessThanOrEqual(1) }
    expect(s[0][0]).toBe(0.5)
  })
})
