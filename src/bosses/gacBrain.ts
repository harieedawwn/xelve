// Người gác v2 brain (combat.md#6). Pure (no three.js): footwork on a polar ring around the player, 1–4 hit combos,
// teaching pause / slow-mo on the first two of each attack type, guard rules, phase changes with a checkpoint. He never stands still waiting for the player.
import { GAC, GMOVES, teachKey, type GMove, type Range } from './gacMoves'
import type { Side } from '../combat/defense'

export type BState = 'move' | 'attack' | 'recover' | 'stagger' | 'phase' | 'dead'
export type BEvent =
  | { e: 'telegraph' | 'switch' | 'hold' | 'strike' | 'teach' | 'slow' | 'impact'; m: GMove }
  | { e: 'phase'; n: number } | { e: 'dead' }
export type HitAnswer = 'land' | 'guard'
interface Way { ang: number; r: number; v: number }

const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x))
/** small deterministic RNG (tests replay the same fight) */
export function rng(seed = 7) { let s = seed >>> 0 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647 }
export const toXZ = (ang: number, r: number) => ({ x: Math.sin(ang) * r, z: -Math.cos(ang) * r })

export class GacBrain {
  hp = GAC.hp; maxHp = GAC.hp; stage = 0
  state: BState = 'move'; t = 0
  ang = 0; r = 3.6; vel = 0
  move: GMove = GMOVES.overhead
  /** scene sets it each frame: the player's counter window is open (Né / Phản đòn) */
  counter = false
  baton = true
  /** player's sideways offset (hold ‹ ›); he is placed relative to the player, so the world x of him = px + pos.x */
  px = 0
  /** Ném: which side the piece lands on (−1 left, 1 right of the player); the Né that avoids it is the other way */
  throwSide: Side = 1
  /** checkpoint: hp at the start of the current phase */
  phaseHp = GAC.hp
  /** longest time standing still while not attacking / reeling, per phase (P24 log) */
  maxIdle = [0, 0, 0]
  on: (ev: BEvent) => void = () => {}
  private rand: () => number; private seen = new Map<string, number>()
  private combo: string[] = []; private ci = 0; private bag: number[] = []
  private plan: Way[] = []; private minT = 0; private idleT = 0
  private base: GMove = GMOVES.overhead; private slowSent = false; private holdSent = false; private switched = false; private struck = false
  private rushFrom = 0; private reelFor = 0

  constructor(seed = 7) { this.rand = rng(seed); this.nextCombo() }

  get alive() { return this.state !== 'dead' }
  /** 0..1 raise of the weapon; reaches 1 at (wind-up − hold) and then the pose is held still */
  get windupK() { return this.state === 'attack' ? Math.min(1, this.t / Math.max(0.05, this.base.windup - GAC.hold)) : 0 }
  get holding() { return this.state === 'attack' && this.t >= this.base.windup - GAC.hold && this.t < this.base.windup }
  get inWindup() { return this.state === 'attack' && this.t < this.base.windup }
  get toImpact() { return this.state === 'attack' ? this.base.windup + this.base.travel - this.t : Infinity }
  get reeling() { return this.state === 'stagger' || this.state === 'phase' }
  get pos() { return toXZ(this.ang, this.r) }
  static phaseFor(hp: number, max: number) { return GAC.phaseAt.filter(f => hp <= max * f).length }

  /** does a blade hit land? light frontal hits bounce off his guard; heavy ones get through */
  hitResult(heavy: boolean): { a: HitAnswer; mult: number } {
    if (!this.alive || this.state === 'phase') return { a: 'guard', mult: 0 }
    if (this.counter) return { a: 'land', mult: GAC.counterMult }
    if (this.state === 'stagger') return { a: 'land', mult: 1 }
    if (this.inWindup && this.move.range === 'melee') return { a: 'land', mult: GAC.windupMult }
    if (heavy) return { a: 'land', mult: GAC.heavyMult }
    return { a: 'guard', mult: 0 }
  }
  damage(n: number) {
    if (!this.alive || n <= 0) return
    this.hp = Math.max(0, this.hp - n)
    if (this.hp <= 0) { this.go('dead'); this.on({ e: 'dead' }); return }
    const want = GacBrain.phaseFor(this.hp, this.maxHp)
    if (want > this.stage) {
      this.stage = want; this.phaseHp = this.hp; if (want >= 2) this.baton = false
      this.go('phase'); this.r = Math.max(this.r, 1.6); this.on({ e: 'phase', n: want + 1 })
    }
  }
  /** Phản đòn / Né counter / grab broken / thrown piece slashed: he reels and lurches into reach */
  reel(secs: number) { if (!this.alive || this.state === 'phase') return; this.reelFor = secs; this.go('stagger') }
  /** what the player's answer to an impact does to him (defense.ts Answer) */
  answered(ans: 'parry' | 'block' | 'dodge' | 'hit') {
    const m = this.move
    if (ans === 'parry') this.reel(GAC.parryStun)
    else if (ans === 'dodge' && m.counter !== false) this.reel(GAC.dodgeStagger)
    else if (ans === 'block' && m.id === 'grab') this.reel(GAC.grabBreak)
  }
  /** the player strafes by dx (m): he stays where he is in the world, so his relative position shifts */
  strafe(dx: number) {
    const nx = clamp(this.px + dx, -GAC.strafe.max, GAC.strafe.max), d = nx - this.px; if (!d) return
    this.px = nx; const p = this.pos, x = p.x - d, z = p.z
    this.r = Math.max(0.5, Math.hypot(x, z)); this.ang = Math.atan2(x, -z)
  }
  /** the thrown piece is in the air (a Target the blade can break) */
  get flying() { return this.state === 'attack' && this.move.id === 'nem' && this.struck }
  /** the scene broke the piece in mid-air: no impact */
  throwBroken() { if (this.state === 'attack' && this.move.id === 'nem' && this.struck) this.reel(GAC.brokenThrow) }
  /** player died: restart the current phase, not the fight */
  checkpoint() { this.hp = this.phaseHp; this.r = 3.6; this.ang = 0; this.px = 0; this.nextCombo(); this.go('move') }

  update(dt: number) {
    if (!this.alive) return
    this.t += dt
    const P = GAC.phases[this.stage], ang0 = this.ang, r0 = this.r
    switch (this.state) {
      case 'move': this.walk(dt); if (this.t >= this.minT && this.plan.length === 0) this.startMove(); break
      case 'attack': this.attack(dt); break
      case 'recover':
        this.step(dt, GAC.ranges[this.move.range], GAC.speed.step)
        if (this.t >= this.move.recover) this.next(P.gap)
        break
      case 'stagger': this.step(dt, GAC.staggerR, 2.2); if (this.t >= this.reelFor) { this.nextCombo(); this.go('move') } break
      case 'phase': if (this.t >= GAC.phaseStagger) { this.nextCombo(); this.go('move') } break
    }
    const d = Math.hypot(Math.sin(this.ang) * this.r - Math.sin(ang0) * r0, Math.cos(this.ang) * this.r - Math.cos(ang0) * r0)
    this.vel = dt > 0 ? d / dt : 0
    if (this.state === 'move' && this.vel < 0.1) { this.idleT += dt; this.maxIdle[this.stage] = Math.max(this.maxIdle[this.stage], this.idleT) } else this.idleT = 0
  }

  // ---- internals
  private go(s: BState) { this.state = s; this.t = 0 }
  private nextCombo() {
    const list = GAC.phases[this.stage].combos
    if (!this.bag.length) { this.bag = list.map((_, i) => i); for (let i = this.bag.length - 1; i > 0; i--) { const j = Math.floor(this.rand() * (i + 1)); [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]] } }
    this.combo = list[this.bag.pop()! % list.length]; this.ci = 0
    this.planFor(true)
  }
  /** footwork before the next combo step: strafe on the ring (backs off when crowded), then reach the range */
  private planFor(fresh: boolean) {
    const P = GAC.phases[this.stage], m = GMOVES[this.combo[this.ci]], R = GAC.ranges[m.range], sp = GAC.speed
    this.plan = []; this.minT = fresh ? 0 : P.gap
    const dir = this.ang > 0.3 ? -1 : this.ang < -0.3 ? 1 : this.rand() < 0.5 ? -1 : 1
    if (fresh) {
      const da = dir * (P.strafe[0] + this.rand() * (P.strafe[1] - P.strafe[0]))
      const r = this.r < 2 ? 2.3 : this.r
      this.plan.push({ ang: clamp(this.ang + da, -GAC.angMax, GAC.angMax), r, v: this.r < 2 ? sp.back : sp.strafe })
    }
    if (m.range === 'far') {
      const pil = GAC.pillars[this.rand() < 0.5 ? 0 : 1]
      if (fresh && this.rand() < 0.6) this.plan.push({ ang: pil[0], r: GAC.hideR, v: sp.back })
      this.plan.push({ ang: pil[0] - Math.sign(pil[0]) * 0.3, r: R, v: sp.strafe })
    } else {
      const last = this.plan.length ? this.plan[this.plan.length - 1] : { ang: this.ang, r: this.r }
      this.plan.push({ ang: clamp(last.ang * 0.7, -GAC.angMax, GAC.angMax), r: R, v: R < last.r ? sp.close : sp.back })
    }
  }
  private walk(dt: number) {
    const w = this.plan[0]; if (!w) { this.step(dt, this.r, 0); return }
    const a = toXZ(this.ang, this.r), b = toXZ(w.ang, w.r)
    const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz)
    if (d < 0.12) { this.plan.shift(); return }
    const k = Math.min(d, w.v * dt) / d
    this.place(a.x + dx * k, a.z + dz * k, dx, dz)
  }
  /** radial step toward r (stays on the same angle) */
  private step(dt: number, r: number, v: number) { const d = r - this.r; this.r += Math.sign(d) * Math.min(Math.abs(d), v * dt) }
  /** set the position, sliding around the pillars */
  private place(x: number, z: number, dx: number, dz: number) {
    for (const [pa, pr] of GAC.pillars) {
      const p = toXZ(pa, pr); p.x -= this.px; const ox = x - p.x, oz = z - p.z, d = Math.hypot(ox, oz)
      if (d < GAC.pillarR) {
        const nx = d > 1e-4 ? ox / d : 1, nz = d > 1e-4 ? oz / d : 0
        const side = nx * dz - nz * dx >= 0 ? 1 : -1 // slide the way the motion leans
        x = p.x + nx * GAC.pillarR + -nz * side * 0.04; z = p.z + nz * GAC.pillarR + nx * side * 0.04
      }
    }
    x = clamp(x, -GAC.wallX - this.px, GAC.wallX - this.px)
    this.r = clamp(Math.hypot(x, z), GAC.ringMin, GAC.ringMax); this.ang = clamp(Math.atan2(x, -z), -GAC.angMax, GAC.angMax)
  }
  private startMove() {
    const m = GMOVES[this.combo[this.ci]], tempo = GAC.phases[this.stage].tempo, wx = GAC.windupX[this.stage]
    this.base = this.move = { ...m, windup: m.windup * wx, recover: m.recover * tempo }
    if (m.id === 'nem') { this.throwSide = this.rand() < 0.5 ? -1 : 1; this.base = this.move = { ...this.base, dodge: (-this.throwSide) as Side } }
    this.slowSent = this.switched = this.struck = this.holdSent = false
    this.go('attack'); this.on({ e: 'telegraph', m: this.move })
  }
  private attack(dt: number) {
    const b = this.base, f = b.feint
    if (f && !this.switched && this.t >= f.at * GAC.windupX[this.stage]) { this.switched = true; this.move = { ...GMOVES[f.to], windup: b.windup, recover: b.recover }; this.on({ e: 'switch', m: this.move }) }
    if (!this.holdSent && this.t >= b.windup - GAC.hold) { this.holdSent = true; this.on({ e: 'hold', m: this.move }) }
    if (this.t < b.windup) { if (b.range === 'melee') this.step(dt, GAC.ranges.melee * 0.9, GAC.speed.step) }
    else if (!this.struck) { this.struck = true; this.rushFrom = this.r; this.on({ e: 'strike', m: this.move }) }
    if (this.struck && b.id === 'lao') this.r = this.rushFrom + (GAC.rushTo - this.rushFrom) * Math.min(1, (this.t - b.windup) / b.travel)
    const key = teachKey(this.stage, b.id)
    const n = this.seen.get(key) ?? 0
    if (!this.slowSent && this.toImpact <= (n === 0 ? GAC.teachLead : 0.3)) {
      this.slowSent = true; this.seen.set(key, n + 1)
      if (n === 0) this.on({ e: 'teach', m: this.move }); else if (n === 1) this.on({ e: 'slow', m: this.move })
    }
    if (this.t >= b.windup + b.travel) { this.go('recover'); this.on({ e: 'impact', m: this.move }) }
  }
  private next(gap: number) {
    if (++this.ci < this.combo.length) { this.planFor(false); this.minT = gap; this.go('move') }
    else { this.nextCombo(); this.go('move') }
  }
}
export type { Range }
