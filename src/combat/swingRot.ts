// P23: weapon orientation as underdamped springs (roll / yaw / pitch) — the blade leans into the arc, pulls back
// before a swipe, snaps past on stop and recoils on a hit. Pure logic; weapon.ts feeds targets.
import { clamp } from '../camera/springs'

export const ROT = {
  rollMax: 65 * Math.PI / 180,   // blade lean cap
  freqLight: 9, freqHeavy: 4,    // Hz, inertia 0 → 9+
  zetaLight: 0.5, zetaHeavy: 0.34, // wrist snap overshoot (heavy overshoots more)
  anticipate: 0.04, anticipateAmt: 0.3, // s, rad of pull-back opposite to the swipe
  startSpeed: 1.2,               // m/s of hand speed that counts as a swipe start
  recoil: [0.07, 0.14],          // rad (4°–8°) against the swing; metal/armour = upper end
  recoilDecay: 16,
} as const

export class SwingRot {
  roll = 0; yaw = 0; pitch = 0
  private vr = 0; private vy = 0; private vp = 0
  private anticipateT = 0; private anticipateDir = 0
  private recoilX = 0; private recoilY = 0; private moving = false
  /** heavier = 0..1 */
  static heaviness(inertia: number) { return clamp(inertia / 9, 0, 1) }

  /** swipe started toward hand velocity vx (m/s): brief pull-back the other way */
  private maybeStart(vx: number, speed: number) {
    const was = this.moving; this.moving = speed > ROT.startSpeed
    if (this.moving && !was) { this.anticipateT = ROT.anticipate; this.anticipateDir = -Math.sign(vx) }
  }
  /** a hit landed: kick the blade against the swing direction; hard = armour/metal */
  recoilHit(dirX: number, dirY: number, hard: boolean) {
    const m = ROT.recoil[hard ? 1 : 0]
    this.recoilX = -dirX * m; this.recoilY = -dirY * m
  }
  step(dt: number, tRoll: number, tYaw: number, tPitch: number, vx: number, speed: number, inertia: number) {
    if (dt <= 0) return
    this.maybeStart(vx, speed)
    const h = SwingRot.heaviness(inertia)
    const w = 2 * Math.PI * (ROT.freqLight + (ROT.freqHeavy - ROT.freqLight) * h)
    const z = ROT.zetaLight + (ROT.zetaHeavy - ROT.zetaLight) * h
    let ar = 0
    if (this.anticipateT > 0) { this.anticipateT -= dt; ar = this.anticipateDir * ROT.anticipateAmt }
    const r = clamp(tRoll + ar, -ROT.rollMax, ROT.rollMax)
    const n = Math.max(1, Math.ceil(dt / 0.008)), d = dt / n
    for (let i = 0; i < n; i++) {
      this.vr += (w * w * (r - this.roll) - 2 * z * w * this.vr) * d; this.roll += this.vr * d
      this.vy += (w * w * (tYaw - this.yaw) - 2 * z * w * this.vy) * d; this.yaw += this.vy * d
      this.vp += (w * w * (tPitch - this.pitch) - 2 * z * w * this.vp) * d; this.pitch += this.vp * d
    }
    const k = Math.exp(-ROT.recoilDecay * dt); this.recoilX *= k; this.recoilY *= k
  }
  /** angles to add on top: recoil rolls/pitches the blade against the swing */
  get recoilRoll() { return this.recoilX }
  get recoilPitch() { return this.recoilY }
}
