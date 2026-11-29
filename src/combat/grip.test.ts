import { describe, it, expect } from 'vitest'
import * as THREE from 'three'
import { Weapon } from './weapon'
import { PROFILES } from './profiles'
import { FEEL } from './feel'
import { sweep, Target } from './sweep'
import { Bus } from './bus'
import { newAim, stepAim } from './aim'

const W = 800, H = 400, dt = 1 / 60
const mk = () => { const w = new Weapon(new THREE.PerspectiveCamera(84, W / H, 0.05, 50)); w.viewPx.set(W, H); w.setProfile(PROFILES.nhe); for (let i = 0; i < 20; i++) w.update(dt, 0); return w }
/** a huge enemy that every blade sample is inside: any damage means the sweep ran */
const target = () => {
  let hits = 0
  const t: Target & { hits: () => number } = {
    alive: true, hitCooldown: 0, blood: 0,
    hitParts: () => ({ a: new THREE.Vector3(-9, -9, -9), b: new THREE.Vector3(9, 9, 1), r: 9, head: new THREE.Vector3(0, 99, 0), hr: 0.1 }),
    takeHit: () => { hits++; return false }, hits: () => hits,
  }
  return t
}
const fx = { } as never

describe('weapon grip (P27)', () => {
  it('200 random wild swipes then hold still: weapon within 3 cm of the mapped point', () => {
    const w = mk(); let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    for (let s = 0; s < 200; s++) {
      w.touching = true; w.finger.set(rnd() * 2 - 1, rnd() * 2 - 1)
      for (let i = 0; i < 6; i++) { w.finger.set(rnd() * 2 - 1, rnd() * 2 - 1); w.update(dt, 0) }
      w.touching = false; w.update(dt, 0)
    }
    w.touching = true; w.finger.set(0.3, 0.1); w.update(dt, 0); const x0 = w.aim.x, y0 = w.aim.y
    for (let i = 0; i < 40; i++) { w.finger.set(0.3 + (i % 2) * 0.4, -0.2); w.update(dt, 0) }
    w.finger.set(0.3, 0.1)
    for (let i = 0; i < 120; i++) w.update(dt, 0)
    const m = new THREE.Vector3(w.aim.x, w.aim.y, 0)
    expect(Math.hypot(w.aim.x - x0, w.aim.y - y0)).toBeLessThan(0.001) // same finger point → same target, nothing accumulated
    expect(Math.hypot(w.mesh.position.x - m.x, w.mesh.position.y - m.y)).toBeLessThan(0.03)
  })
  it('touch-down far from the rest pose snaps the spring (no fly-in)', () => {
    const w = mk(); w.touching = true; w.finger.set(-0.9, 0.8); w.update(dt, 0)
    expect(Math.hypot(w.spring.x.x - w.aim.x, w.spring.x.y - w.aim.y)).toBeLessThan(0.01)
  })
  it('tap on an enemy = 0 damage; a short flick = damage', () => {
    const w = mk(), e = target(), bus = new Bus()
    w.touching = true; w.finger.set(0, 0)
    for (let i = 0; i < 60; i++) { w.update(dt, 0); sweep(w, [e], fx, bus) }
    expect(e.hits()).toBe(0)
    const x0 = -0.5
    w.touching = false; w.update(dt, 0); w.touching = true; w.finger.set(x0, 0); w.update(dt, 0)
    const ndc = 6 * FEEL.pxPerCm / (W / 2), frames = 5 // 6 cm in 80 ms
    for (let i = 1; i <= frames + 20; i++) { w.finger.x = x0 + ndc * Math.min(1, i / frames); w.update(dt, 0); sweep(w, [e], fx, bus) }
    expect(e.hits()).toBeGreaterThan(0)
  })
  it('slash flag: needs ≥ 4% screen height within 120 ms', () => {
    const a = newAim(); stepAim(a, true, 0, 0, W, H, dt)
    for (let i = 1; i <= 30; i++) stepAim(a, true, i * 0.0005, 0, W, H, dt) // creeps 6 px over 0.5 s
    expect(a.slashT).toBe(0)
    stepAim(a, true, 0.2, 0, W, H, dt); expect(a.slashT).toBeGreaterThan(0)
  })
})
