// Boss 1 — Người gác v2 (combat.md#6): glue between the pure brain (gacBrain), the body (gacBody) and the props (gacFx).
// Acts as the sweep Target: hits land only in openings; light frontal hits bounce off his guard with sparks.
import * as THREE from 'three'
import { PAL } from '../render/palette'
import type { FX } from '../render/fx'
import type { HitMeta } from '../combat/sweep'
import { GacBrain, type BEvent } from './gacBrain'
import { GAC } from './gacMoves'
import { GacBody } from './gacBody'
import { ThrownPiece, Shockwave } from './gacFx'

export { GAC as DATA } from './gacMoves'

export class NguoiGac {
  brain: GacBrain; body: GacBody; piece: ThrownPiece; wave: Shockwave
  hitCooldown = 0; blood = PAL.bloodLam; blocked = false; hittable = true
  /** scene sets it before the sweep: the blade carries a full Lực charge */
  heavyNext = false
  /** 'land' | 'guard' of the last hit (scene picks sound / sparks) */
  lastAnswer = 'guard'
  onEvent: (ev: BEvent) => void = () => {}
  onSound: (name: string, p?: number) => void = () => {}
  private v = new THREE.Vector3(); private hv = new THREE.Vector3(); private aim = new THREE.Vector3()

  constructor(scene: THREE.Scene, private fx: FX, seed = 7) {
    this.brain = new GacBrain(seed); this.body = new GacBody(scene)
    this.piece = new ThrownPiece(scene); this.wave = new Shockwave(scene)
    this.piece.onBreak = () => { this.brain.throwBroken(); this.onSound('hit.heavy', 0.7) }
    this.brain.on = (ev) => this.event(ev)
  }
  get alive() { return this.brain.alive }
  get hp() { return this.brain.hp }
  get maxHp() { return this.brain.maxHp }

  private event(ev: BEvent) {
    const b = this.body
    if (ev.e === 'telegraph') {
      const id = ev.m.id
      this.onSound(id === 'lao' ? 'bong.telegraph' : 'duel.telegraph', id === 'lao' || id === 'dat' ? 1.5 : 1)
      if (id === 'nem') this.piece.pick()
    } else if (ev.e === 'switch') this.onSound('duel.telegraph', 1.2)
    else if (ev.e === 'hold') this.onSound('duel.telegraph', ev.m.id === 'lao' || ev.m.id === 'dat' ? 1.7 : 1.4) // the weapon is still at the top: now
    else if (ev.e === 'strike') {
      const id = ev.m.id
      const px = this.brain.px
      if (id === 'nem') { this.piece.liftAt(this.v, this.brain, b.root.position); this.aim.set(px + this.brain.throwSide * GAC.throw.side, 1.3, -0.35); this.piece.launch(this.v, this.aim, ev.m.travel, GAC.throw.arc); this.onSound('duel.whoosh', 1.3) }
      else if (id === 'dat') { this.wave.start(b.root.position, this.aim.set(px, 0, -0.3), ev.m.travel); this.onSound('hit.heavy', 1.4) }
      else if (id === 'lao') this.onSound('bong.lunge', 1.4)
      else this.onSound('duel.whoosh')
    } else if (ev.e === 'impact') { if (ev.m.id === 'nem') this.piece.clear() }
    else if (ev.e === 'phase') {
      if (ev.n === 3) { b.dropBaton(this.fx); this.onSound('hit.metal', 1.5) }
      this.piece.clear()
    } else if (ev.e === 'dead') { this.piece.clear(); b.die(this.fx, new THREE.Vector3(0, 0, -1)) }
    this.onEvent(ev)
  }

  hitParts() {
    const p = this.body.root.position
    return { a: new THREE.Vector3(p.x, 1.05, p.z), b: new THREE.Vector3(p.x, 2.3, p.z), r: 0.55, head: this.body.head.getWorldPosition(this.hv).clone(), hr: 0.2 }
  }
  takeHit(dmg: number, at: THREE.Vector3, dir: THREE.Vector3, fx: FX, weak: boolean, _m?: HitMeta) {
    this.blocked = false; this.hitCooldown = 0.1
    const h = this.brain.hitResult(this.heavyNext); this.lastAnswer = h.a
    if (h.mult <= 0) {
      this.blocked = true
      const n = this.v.copy(dir).negate(); fx.sparks?.burst(at, n, dir)
      this.onSound('hit.metal', 0.8); this.body.flinch(0.3); return false
    }
    this.brain.damage(dmg * h.mult)
    fx.blood(at, dir, this.blood, weak ? 46 : 28); fx.splash(at, dir, this.blood, weak ? 4 : 2)
    this.body.flinch(weak ? 1.4 : 1)
    if (!this.brain.alive) { this.onSound('bong.death', 1.5); return true }
    this.onSound('bong.hurt'); return false
  }

  update(dt: number, player: THREE.Vector3) {
    this.hitCooldown -= dt
    if (!this.brain.alive) { this.wave.update(dt); return }
    this.brain.update(dt)
    const b = this.brain
    const nem = b.state === 'attack' && b.move.id === 'nem'
    if (nem && !b.flying) { this.piece.liftAt(this.v, b, this.body.root.position); this.piece.hold(this.v) }
    else if (!b.flying) this.piece.clear()
    this.piece.update(dt); this.wave.update(dt)
    this.body.update(dt, b, player)
  }
}
