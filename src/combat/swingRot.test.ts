import { describe, it, expect } from 'vitest'
import { SwingRot, ROT } from './swingRot'

const run = (inertia: number, target: number, secs = 1) => {
  const r = new SwingRot(); let peak = 0
  for (let i = 0; i < secs * 120; i++) { r.step(1 / 120, target, 0, 0, 0, 0, inertia); peak = Math.max(peak, r.roll) }
  return { r, peak }
}
describe('SwingRot', () => {
  it('slow vs fast swipe give clearly different blade roll', () => {
    expect(run(1, 0.2).r.roll).toBeLessThan(run(1, 1.0).r.roll - 0.5)
  })
  it('caps lean at 65°', () => { expect(run(1, 3).peak).toBeLessThanOrEqual(ROT.rollMax * 1.4) ; expect(run(1, 3).r.roll).toBeCloseTo(ROT.rollMax, 1) })
  it('overshoots on stop, heavy more than light', () => {
    const l = run(1, 0.8).peak, h = run(9, 0.8).peak
    expect(l).toBeGreaterThan(0.8); expect(h).toBeGreaterThan(l)
  })
  it('pulls back before the swipe', () => {
    const r = new SwingRot()
    for (let i = 0; i < 4; i++) r.step(1 / 120, 0, 0, 0, 3, 3, 1)
    expect(r.roll).toBeLessThan(0)
  })
  it('recoils against the swing, harder on metal', () => {
    const a = new SwingRot(), b = new SwingRot(); a.recoilHit(1, 0, false); b.recoilHit(1, 0, true)
    expect(a.recoilRoll).toBeLessThan(0); expect(b.recoilRoll).toBeLessThan(a.recoilRoll)
    for (let i = 0; i < 60; i++) a.step(1 / 60, 0, 0, 0, 0, 0, 1)
    expect(Math.abs(a.recoilRoll)).toBeLessThan(0.005)
  })
})
