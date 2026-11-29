import { describe, it, expect } from 'vitest'
import { GacBrain } from './gacBrain'
import { GacBot, type BotMode } from './gacBot'
import { GAC, GMOVES } from './gacMoves'
import { Defense } from '../combat/defense'
import { MAX_HP } from '../combat/player'

/** whole fight with the pure brain: player hp 6, light weapon (~15 per swing), checkpoint on death */
export function simulate(mode: BotMode, seed = 7, limit = 900) {
  const b = new GacBrain(seed), def = new Defense(), bot = new GacBot(mode)
  def.canBlock = def.canDodge = true; def.light = true
  let hp = MAX_HP, deaths = 0, now = 0, slow = 0, hits = 0
  const answers: Record<string, number> = { parry: 0, block: 0, dodge: 0, hit: 0 }
  b.on = (ev) => {
    if (ev.e === 'slow') slow++
    if (ev.e !== 'impact') return
    const r = def.resolve(ev.m, now); answers[r.answer]++; b.answered(r.answer)
    if (r.dmg > 0 && (hp -= r.dmg) <= 0) { deaths++; hp = MAX_HP; def.reset(); b.checkpoint() }
  }
  const dt = 1 / 60
  for (; now < limit && b.alive; now += dt) {
    b.counter = def.counterMult(now) > 1
    const o = bot.step(b, now)
    if (o.breakThrow) b.throwBroken()
    if (o.dodge) def.dodge(o.dodge, now)
    if (o.press) def.press(now)
    if (o.release) def.release()
    if (o.swing) { const h = b.hitResult(false); if (h.mult > 0) { b.damage(15 * h.mult); hits++ } }
    b.update(dt)
  }
  return { won: !b.alive, secs: now, deaths, slow, hits, answers, maxIdle: b.maxIdle, hp }
}

describe('Người gác v2', () => {
  it('phase from hp: 100/66/33 %', () => {
    expect([1, 0.67, 0.66, 0.5, 0.33, 0.1].map(f => GacBrain.phaseFor(f * 300, 300))).toEqual([0, 0, 1, 1, 2, 2])
  })
  it('every combo move exists; Đập đất only in phase 2+, grabs only in phase 3', () => {
    for (const p of GAC.phases) for (const c of p.combos) for (const id of c) expect(GMOVES[id], id).toBeTruthy()
    const has = (i: number, id: string) => GAC.phases[i].combos.some(c => c.includes(id))
    expect(has(0, 'dat')).toBe(false); expect(has(1, 'dat')).toBe(true)
    expect(has(1, 'grab')).toBe(false); expect(has(2, 'grab')).toBe(true)
  })
  it('light frontal hits bounce off his guard (no shield), heavy ones and openings get through', () => {
    const b = new GacBrain(); b.state = 'move'
    expect(b.hitResult(false)).toEqual({ a: 'guard', mult: 0 }); expect(b.hitResult(true).mult).toBeGreaterThan(0)
    b.counter = true; expect(b.hitResult(false).a).toBe('land')
  })
  it('phase change: phase 2 keeps the baton, phase 3 drops it; checkpoint restores the phase hp', () => {
    const b = new GacBrain(); const seen: number[] = []
    b.on = (e) => { if (e.e === 'phase') seen.push(e.n) }
    b.damage(GAC.hp * 0.35); expect(seen).toEqual([2]); expect(b.baton).toBe(true)
    const at = b.hp; b.damage(50); b.checkpoint(); expect(b.hp).toBe(at)
    b.damage(GAC.hp * 0.4); expect(seen).toEqual([2, 3]); expect(b.baton).toBe(false)
  })
  it('per phase: 1st of an attack type = teaching pause, 2nd = slow-mo, then nothing', () => {
    const b = new GacBrain(3); const teach: string[] = [], slow: string[] = []
    b.on = (e) => { if (e.e === 'teach') teach.push(e.m.id === 'feint' ? 'overhead' : e.m.id); if (e.e === 'slow') slow.push(e.m.id === 'feint' ? 'overhead' : e.m.id) }
    for (let i = 0; i < 60 * 240; i++) b.update(1 / 60)
    expect(teach.length).toBeGreaterThan(3); expect(new Set(teach).size).toBe(teach.length)
    expect(new Set(slow).size).toBe(slow.length)
  })
  it('readable timing: wind-ups ×1.6 / ×1.3 / ×1.0, weapon held still for the last 250 ms with a hold event', () => {
    for (const stage of [0, 1, 2]) {
      const b = new GacBrain(5); b.stage = stage; const log: { e: string; t: number }[] = []; let t0 = 0, now = 0
      b.on = (ev) => { if (ev.e === 'telegraph') { t0 = now; log.length = 0 } if (ev.e === 'hold' || ev.e === 'strike') log.push({ e: ev.e, t: now - t0 }) }
      for (; now < 40 && log.length < 2; now += 1 / 120) b.update(1 / 120)
      const m = GMOVES[b.move.id] ?? GMOVES.overhead
      expect(log.map(l => l.e)).toEqual(['hold', 'strike'])
      expect(log[1].t - log[0].t).toBeCloseTo(GAC.hold, 1)
      expect(log[1].t).toBeCloseTo(m.windup * GAC.windupX[stage], 1)
    }
  })
  it('Ném: the side is announced and the Né that avoids it is the other way', () => {
    const sides = new Set<number>()
    for (let seed = 1; seed < 40; seed++) {
      const b = new GacBrain(seed); b.stage = 0; let dodge: number | null | undefined, side = 0
      b.on = (ev) => { if (ev.e === 'telegraph' && ev.m.id === 'nem') { dodge = ev.m.dodge; side = b.throwSide } }
      for (let i = 0; i < 60 * 60 && dodge === undefined; i++) b.update(1 / 60)
      if (dodge !== undefined) { expect(dodge).toBe(-side); sides.add(side) }
    }
    expect(sides.size).toBe(2)
  })
  it('player strafe: he stays where he is in the world, px is clamped', () => {
    const b = new GacBrain(); b.ang = 0.2; b.r = 3
    const w0 = { x: b.pos.x + b.px, z: b.pos.z }; b.strafe(1)
    expect(b.pos.x + b.px).toBeCloseTo(w0.x, 5); expect(b.pos.z).toBeCloseTo(w0.z, 5)
    for (let i = 0; i < 20; i++) b.strafe(1); expect(b.px).toBe(GAC.strafe.max)
  })
  it('keeps 1.8–3.5 m except for a rush start and a stagger lurch', () => {
    const b = new GacBrain(9); let bad = 0
    b.on = (ev) => { if (ev.e === 'telegraph' && ev.m.id !== 'lao' && (b.r < GAC.ringMin - 0.01 || b.r > GAC.keepMax + 0.01)) bad++ }
    for (let i = 0; i < 60 * 240; i++) { b.update(1 / 60); if (b.state === 'stagger') b.reel(0) }
    expect(bad).toBe(0)
  })
  it('never idle > 1.2 s in phases 1–2 (footwork between combos)', () => {
    for (const seed of [1, 7, 42]) { const r = simulate('ne', seed); expect(r.maxIdle[0]).toBeLessThan(1.2); expect(r.maxIdle[1]).toBeLessThan(1.2) }
  })
  it('bot wins with only Né + light weapon', () => {
    for (const seed of [1, 7, 42]) { const r = simulate('ne', seed); expect(r.won, JSON.stringify(r)).toBe(true) }
  })
  it('bot wins with Phản đòn', () => {
    for (const seed of [1, 7, 42]) { const r = simulate('parry', seed); expect(r.won, JSON.stringify(r)).toBe(true) }
  })
})
