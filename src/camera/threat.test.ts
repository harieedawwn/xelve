import { describe, it, expect } from 'vitest'
import * as THREE from 'three'
import { pickThreat, clampPitch, threatScore, capTurn, THREAT } from './threat'

const eye = new THREE.Vector3(0, 1.72, 0)
const en = (x: number, z: number, o: Partial<{ attacking: boolean; onScreen: boolean; y: number }> = {}) =>
  ({ pos: new THREE.Vector3(x, 0, z), aim: new THREE.Vector3(x, o.y ?? 1.6, z), attacking: !!o.attacking, onScreen: o.onScreen ?? true })

describe('threat look', () => {
  it('closer beats farther', () => { expect(pickThreat([en(0, -6), en(0.4, -1.4)], eye)).toBe(1) })
  it('an attacking enemy at the feet beats a closer-looking far crowd', () => {
    const list = [en(0, -3), en(0.3, -3.2), en(-0.2, -1.1, { attacking: true, y: 0.5 })]
    expect(pickThreat(list, eye)).toBe(2)
  })
  it('a lunging enemy within 1.5 m wins even off-screen', () => {
    expect(pickThreat([en(0, -1.6), en(1.2, -0.6, { attacking: true, onScreen: false })], eye)).toBe(1)
  })
  it('a walking off-screen enemy waits for an on-screen one', () => {
    expect(pickThreat([en(0, -2.2), en(2, -0.5, { onScreen: false })], eye)).toBe(0)
  })
  it('keeps the current target unless clearly beaten', () => {
    const list = [en(0, -2), en(0.3, -1.95)]
    expect(pickThreat(list, eye, 0)).toBe(0)
    expect(threatScore(list[1], eye)).toBeGreaterThan(threatScore(list[0], eye))
  })
  it('head pitches down at most 40°', () => {
    const p = clampPitch(eye, new THREE.Vector3(0, 0, -0.4))
    expect(Math.atan2(p.y - eye.y, 0.4)).toBeCloseTo(THREAT.maxDown, 5)
  })
  it('holds the target 0.6 s unless a new enemy attacks within 1.5 m', () => {
    const list = [en(0, -3), en(0.3, -1.2)]
    expect(pickThreat(list, eye, 0, 0.2)).toBe(0)
    expect(pickThreat(list, eye, 0, 0.7)).toBe(1)
    const urgent = [en(0, -3), en(0.3, -1.2, { attacking: true })]
    expect(pickThreat(urgent, eye, 0, 0.2)).toBe(1)
  })
  it('look turn is capped per frame (140°/s)', () => {
    const out = new THREE.Vector3(), prev = new THREE.Vector3(0, 1.72, -5), next = new THREE.Vector3(5, 1.72, 0)
    capTurn(eye, prev, next, THREAT.maxTurn / 60, out)
    const a = Math.acos(out.clone().sub(eye).normalize().dot(prev.clone().sub(eye).normalize()))
    expect(a).toBeCloseTo(THREAT.maxTurn / 60, 4)
    expect(out.clone().sub(eye).length()).toBeCloseTo(5, 3)
    expect(capTurn(eye, prev, new THREE.Vector3(0.1, 1.72, -5), 1, out).x).toBeCloseTo(0.1, 5)
  })
})
