import { describe, it, expect } from 'vitest'
import { CH1, level } from '.'
import { ENEMIES } from '../../enemies/registry'
import { vi } from '../../i18n/vi'
import { completeLevel, pickupName } from '../../story/progress'
import { khoiSize } from '../../weapon/economy'
import { defaults } from '../../core/save'
import * as THREE from 'three'
import { entrantPoint } from '../entry'
import { doorOf } from '../stops'
import { roomBounds } from '../rooms'
import { Z_END, HALF_W } from '../corridor'
import { Rail } from '../../camera/rail'
import { EYE, FIGHT_FOV, FIGHT_PITCH } from '../../camera/consts'

// P28: every entrant has a visible entry or a cue
describe('stop scripts', () => {
  const doors = Array.from({ length: 6 }, (_, i) => new THREE.Vector3(i % 2 ? 1 : -1, 0, -8 - i * 5))
  it('side and back entries always get a cue; front starts ≥ 7 m ahead; doors fall back to front when not ahead', () => {
    for (const f of ['left', 'right', 'back'] as const) expect(entrantPoint(f, 0, -20, doors, -50).cue).toBe(true)
    expect(entrantPoint('front', 0, -20, doors, -50).p.z).toBeLessThan(-27)
    expect(entrantPoint('door1', 0, -20, doors, -50).p.z).toBe(-20 - 9) // door 1 is at z -13 (behind) → front
    expect(entrantPoint('door3', 0, -20, doors, -50).p.z).toBe(doors[3].z)
    expect(entrantPoint('back', 0, -20, doors, -50).behind).toBe(true)
  })
  it('a new enemy type is introduced alone, from the front, first beat of its stop', () => {
    const seen = new Set<string>()
    for (const l of CH1) for (const s of l.stops) s.beats.forEach((b, bi) => b.spawns.forEach(e => {
      if (!seen.has(e.type)) { expect(e.from, `L${l.id}@${s.atS} ${e.type}`).toBe('front'); expect(bi).toBe(0); expect(b.spawns.length).toBe(1) }
      seen.add(e.type)
    }))
  })
  it('max alive per level: L1–2 = 2, L3–4 = 3, L6–7 = 4', () => {
    const want: Record<number, number> = { 1: 2, 2: 2, 3: 3, 4: 3, 6: 4, 7: 4 }
    for (const l of CH1) for (const s of l.stops) expect(s.max, `L${l.id}`).toBe(want[l.id])
  })
})

describe('chapter 1 level data', () => {
  it('ids are 1..n, in order, and found by level()', () => { CH1.forEach((l, i) => { expect(l.id).toBe(i + 1); expect(level(l.id)).toBe(l) }) })
  it('stops are sorted, inside the rail, use known enemies and door slots 0..5; walks between stops are ≤ 10 m', () => {
    for (const l of CH1) {
      let last = 0
      for (const e of l.stops) {
        expect(e.atS).toBeGreaterThanOrEqual(last); expect(e.atS - last, `L${l.id}@${e.atS} walk`).toBeLessThanOrEqual(10); last = e.run?.to ?? e.atS; expect(e.atS).toBeLessThan(l.length - 1)
        for (const b of e.beats) for (const w of b.spawns) { expect(ENEMIES[w.type]).toBeDefined(); const d = doorOf(w.from); if (d >= 0) expect(d).toBeLessThan(6) }
      }
    }
  })
  it('pickups sit inside the rail', () => {
    for (const l of CH1) {
      for (const p of l.pickups) expect(p.atS).toBeLessThan(l.length)
      expect(vi[l.name as keyof typeof vi]).toBeTruthy()
    }
  })
  it('L5 and L8 are boss scenes', () => {
    expect(CH1.filter(l => l.boss).map(l => l.boss)).toEqual(['nguoigac', 'dong'])
  })
  it('rail levels have encounters and pickups name known objects/gives; bosses have none', () => {
    for (const l of CH1) { if (l.boss) { expect(l.stops).toEqual([]); continue }; expect(l.stops.length).toBeGreaterThan(0); for (const p of l.pickups) expect(pickupName(p.gives)).toBeTruthy() }
  })
  it('completing levels unlocks flags, grid sizes and progress (once)', () => {
    const s = defaults(); expect(khoiSize(s)).toBe(1)
    completeLevel(s, level(2)!); expect(khoiSize(s)).toBe(3); expect(s.progress.level).toBe(2); expect(s.unlocked).toContain('thuytinh')
    completeLevel(s, level(4)!); expect(khoiSize(s)).toBe(5)
    completeLevel(s, level(1)!); expect(s.progress.level).toBe(4)
    const n = s.unlocked.length; completeLevel(s, level(4)!); expect(s.unlocked.length).toBe(n)
  })
  it('pickup names resolve (material or drop key)', () => { for (const g of ['chi', 'nhom', 'magie', 'grid3', 'grid8', 'bua', 'caosu', 'dakho']) expect(pickupName(g)).toBeTruthy() })
  it('forge opens only where the level says (L2 3×3, L4 5×5, L6 8×8)', () => {
    expect(CH1.filter(l => l.forge).map(l => [l.id, l.forge])).toEqual([[2, 3], [4, 5], [6, 8]])
    const s = defaults(); completeLevel(s, level(6)!); expect(khoiSize(s)).toBe(8); expect(s.unlocked).toContain('bua')
  })
})

// P22: nobody walks through a wall — every rail point stays inside its room (0.8 m clear of the end wall, 0.3 m of the side walls)
describe('rails stay inside rooms', () => {
  it('every level rail (all points) is within walkable bounds', () => {
    for (const l of CH1) {
      if (l.boss) continue
      const b = l.room === 'corridor' ? { zEnd: Z_END, halfW: HALF_W } : roomBounds(l.room)
      expect(b, `L${l.id} room ${l.room}`).toBeTruthy()
      const rail = Rail.straight(l.length + 4), p = new THREE.Vector3()
      for (let s = 0; s <= rail.length; s += 0.25) {
        rail.pos(s, p)
        expect(p.z, `L${l.id} s=${s}`).toBeGreaterThan(b!.zEnd + 0.8); expect(Math.abs(p.x), `L${l.id} x`).toBeLessThan(b!.halfW - 0.3)
      }
    }
  })
})
