// Người gác v2 body (combat.md#6): 2.7 m, wrong proportions — huge inverted-V torso, small head sunk between the shoulders,
// arms to the knees, short bowed legs; a baton longer than the player, a riot shield cut from the lobby's glass door.
// Charcoal low-poly, his colour (blue) leaking from the shoulder seams. Poses read from the brain only.
import * as THREE from 'three'
import { PAL } from '../render/palette'
import { lerp, smooth } from '../camera/springs'
import type { FX } from '../render/fx'
import type { GacBrain } from './gacBrain'
import type { GPose } from './gacMoves'

const coal = new THREE.MeshLambertMaterial({ color: 0x2a2a30, flatShading: true })
const seam = new THREE.MeshBasicMaterial({ color: PAL.bloodLam })
const hot = new THREE.MeshBasicMaterial({ color: 0x1d57c4 }) // last 150 ms before impact: the seams open
const batonMat = new THREE.MeshLambertMaterial({ color: PAL.paper2, flatShading: true })
const glassMat = new THREE.MeshLambertMaterial({ color: 0xa6dce8, transparent: true, opacity: 0.55, depthWrite: false })
const frameMat = new THREE.MeshLambertMaterial({ color: PAL.stone, flatShading: true })

/** [shoulder x, shoulder z] rotations at full wind-up and at the impact, right (baton) arm */
const R: Record<GPose | 'rest', { up: [number, number]; hit: [number, number] }> = {
  rest: { up: [-0.25, -0.12], hit: [-0.25, -0.12] },
  overhead: { up: [-3.0, -0.2], hit: [-0.9, -0.05] },
  left: { up: [-1.5, -1.45], hit: [-1.4, 0.9] },
  right: { up: [-1.5, 1.3], hit: [-1.4, -1.0] },
  thrust: { up: [-1.1, -0.05], hit: [-1.6, 0] },
  rush: { up: [-1.35, -0.3], hit: [-1.55, -0.1] },
  throw: { up: [-0.4, -0.1], hit: [-0.4, -0.1] },
  slam: { up: [-3.05, 0.35], hit: [-0.55, 0.3] },
  grab: { up: [-1.4, -1.1], hit: [-1.5, 0.15] },
}
/** left (shield / throwing) arm */
const L: Record<GPose | 'rest', { up: [number, number]; hit: [number, number] }> = {
  rest: { up: [-0.55, 0.3], hit: [-0.55, 0.3] },  // forearm behind the shield
  overhead: { up: [-0.6, 0.3], hit: [-0.55, 0.3] }, left: { up: [-0.55, 0.35], hit: [-0.55, 0.35] }, right: { up: [-0.55, 0.3], hit: [-0.55, 0.3] },
  thrust: { up: [-0.5, 0.35], hit: [-0.55, 0.35] }, rush: { up: [-1.5, 0.35], hit: [-1.6, 0.25] },
  throw: { up: [-2.9, 0.25], hit: [-1.1, -0.1] },
  slam: { up: [-3.05, -0.35], hit: [-0.55, -0.3] },
  grab: { up: [-1.4, 1.1], hit: [-1.5, -0.15] },
}

export class GacBody {
  root = new THREE.Group(); hips = new THREE.Group(); chest = new THREE.Group(); head: THREE.Mesh
  armL = new THREE.Group(); armR = new THREE.Group(); elbowL = new THREE.Group(); elbowR = new THREE.Group()
  handL = new THREE.Group(); handR = new THREE.Group(); legL = new THREE.Group(); legR = new THREE.Group()
  baton: THREE.Mesh; shield = new THREE.Group()
  private seams: THREE.Mesh[] = []; private hotOn = false
  private ph = 0; private t = 0; private fl = 0; private flV = 0
  private ax = [R.rest.up[0], R.rest.up[1], L.rest.up[0], L.rest.up[1]]; private lean = 0.1; private crouch = 0

  constructor(private scene: THREE.Scene) {
    const r = this.root; r.add(this.hips); this.hips.position.y = 1.0; this.hips.add(this.chest)
    // inverted-V torso: shoulders ~3× hip width, chest deep
    const tg = new THREE.CylinderGeometry(0.78, 0.26, 1.35, 6, 1); tg.translate(0, 0.67, 0); tg.scale(1, 1, 0.62)
    this.chest.add(new THREE.Mesh(tg, coal))
    for (const s of [-1, 1]) { // shoulder humps rise above the head line; seams leak blue
      const h = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3, 0).scale(1.1, 0.8, 0.9), coal); h.position.set(s * 0.6, 1.36, 0); this.chest.add(h)
      const sm = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.36, 0.42), seam); sm.position.set(s * 0.38, 1.3, 0); sm.rotation.z = s * 0.5; this.chest.add(sm); this.seams.push(sm)
      const sm2 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.03), seam); sm2.position.set(s * 0.55, 1.12, 0.47); sm2.rotation.z = -s * 0.3; this.chest.add(sm2); this.seams.push(sm2)
    }
    this.head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.15, 0).scale(1, 1.1, 1), coal); this.head.position.set(0, 1.5, 0.24); this.chest.add(this.head)
    for (const [arm, el, hand, s] of [[this.armL, this.elbowL, this.handL, -1], [this.armR, this.elbowR, this.handR, 1]] as const) {
      arm.position.set(s * 0.8, 1.32, 0); this.chest.add(arm)
      arm.add(this.limb(0.92, 0.13, 0.1)); el.position.y = -0.92; arm.add(el)
      el.add(this.limb(0.9, 0.1, 0.075)); hand.position.y = -0.92; el.add(hand)
      hand.add(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.18), coal))
    }
    for (const [leg, s] of [[this.legL, -1], [this.legR, 1]] as const) { // short, bowed
      leg.position.set(s * 0.2, 0, 0); leg.rotation.z = s * 0.28; this.hips.add(leg)
      leg.add(this.limb(0.52, 0.15, 0.12)); const sh = this.limb(0.52, 0.11, 0.13); sh.position.y = -0.5; sh.rotation.z = -s * 0.5; leg.add(sh)
    }
    // baton: 2.0 m, longer than the player is tall
    this.baton = new THREE.Mesh(new THREE.BoxGeometry(0.075, 2.0, 0.075).translate(0, -0.85, 0), batonMat); this.baton.rotation.x = -1.35; this.handR.add(this.baton)
    // shield: the lobby's glass door (frame + push bar), strapped to the left forearm
    this.shield.add(new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.7, 0.03), glassMat))
    for (const [w, h, x, y] of [[1.03, 0.07, 0, 0.85], [1.03, 0.07, 0, -0.85], [0.07, 1.7, 0.49, 0], [0.07, 1.7, -0.49, 0], [0.7, 0.05, 0, 0.05]] as const) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.06), frameMat); b.position.set(x, y, 0.02); this.shield.add(b)
    }
    this.shield.position.set(-0.3, 0.75, 0.62); this.shield.rotation.x = -0.1; this.chest.add(this.shield) // strapped across the chest, facing the player
    scene.add(r)
  }
  private limb(len: number, r0: number, r1: number) {
    const g = new THREE.CylinderGeometry(r1, r0, len, 5, 1); g.translate(0, -len / 2, 0); return new THREE.Mesh(g, coal)
  }
  /** world position of the left hand (thrown pieces leave from here) */
  handPos(out: THREE.Vector3) { return this.handL.getWorldPosition(out) }
  flinch(k = 1) { this.flV += (Math.random() < 0.5 ? -1 : 1) * 7 * k }
  private setHot(on: boolean) { if (on === this.hotOn) return; this.hotOn = on; for (const s of this.seams) s.material = on ? hot : seam }

  /** phase 2: the glass door shatters into shards (debris) */
  shatter(fx: FX) {
    const at = this.shield.getWorldPosition(new THREE.Vector3())
    this.shield.removeFromParent()
    for (let i = 0; i < 12; i++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.1 + Math.random() * 0.22, 0.12 + Math.random() * 0.3, 0.02), glassMat)
      m.position.copy(at).add(new THREE.Vector3((Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 1.2, 0)); this.scene.add(m)
      fx.addDebris(m, new THREE.Vector3((Math.random() - 0.5) * 4, 1 + Math.random() * 3, 1 + Math.random() * 3), new THREE.Vector3(Math.random() * 12, Math.random() * 12, Math.random() * 12))
    }
  }
  /** phase 3: he drops the baton */
  dropBaton(fx: FX) {
    this.scene.attach(this.baton); fx.addDebris(this.baton, new THREE.Vector3(0.4, 0.5, 0.6), new THREE.Vector3(1.5, 0.3, 2.5))
  }
  die(fx: FX, dir: THREE.Vector3) {
    const parts = [this.head, this.chest.children[0], this.armL.children[0], this.armR.children[0], this.elbowL.children[0], this.elbowR.children[0], this.legL.children[0], this.legR.children[0]]
    for (const p of parts) { this.scene.attach(p); fx.addDebris(p, new THREE.Vector3(dir.x * 3 + (Math.random() - 0.5) * 3, 2 + Math.random() * 3, dir.z * 3 + (Math.random() - 0.5) * 3), new THREE.Vector3(Math.random() * 8, Math.random() * 8, Math.random() * 8)) }
    this.scene.remove(this.root)
  }

  update(dt: number, b: GacBrain, player: THREE.Vector3) {
    this.t += dt
    const p = b.pos; this.root.position.set(p.x, 0, p.z)
    this.root.rotation.y = Math.atan2(player.x - p.x, player.z - p.z)
    // gait from footwork speed
    this.ph += dt * (1.5 + b.vel * 3.2); const sw = Math.sin(this.ph), mv = Math.min(1, b.vel / 1.5)
    this.legL.rotation.x = sw * 0.5 * mv; this.legR.rotation.x = -sw * 0.5 * mv
    let pose: GPose | 'rest' = 'rest', k = 0, hit = false, lean = 0.12 + mv * 0.08, crouch = 0
    if (b.state === 'attack') {
      pose = b.move.pose; k = smooth(Math.min(1, b.windupK * 1.2)); hit = b.t >= b.move.windup
      crouch = pose === 'rush' || pose === 'slam' ? k * 0.25 : k * 0.1; lean += pose === 'rush' ? k * 0.45 : pose === 'thrust' ? k * 0.2 : 0
    } else if (b.state === 'recover') { pose = b.move.pose; hit = true; k = 1 - smooth(b.t / Math.max(0.05, b.move.recover)) }
    else if (b.state === 'stagger') { lean = -0.25; this.flV += Math.sin(this.t * 11) * 0.5 }
    else if (b.state === 'phase') { lean = -0.4 + Math.sin(this.t * 18) * 0.05; crouch = 0.1 }
    this.setHot(b.state === 'attack' && b.toImpact < 0.15 && b.toImpact > 0)
    const tR = hit ? R[pose].hit : R[pose].up, tL = hit ? L[pose].hit : L[pose].up
    const want = [lerp(R.rest.up[0], tR[0], hit ? 1 : k), lerp(R.rest.up[1], tR[1], hit ? 1 : k), lerp(L.rest.up[0], tL[0], hit ? 1 : k), lerp(L.rest.up[1], tL[1], hit ? 1 : k)]
    if (hit && b.state === 'recover') for (let i = 0; i < 4; i++) want[i] = lerp([R.rest.up[0], R.rest.up[1], L.rest.up[0], L.rest.up[1]][i], want[i], k)
    if (pose === 'rest' && b.state === 'move') want[0] += Math.max(0, Math.sin(this.ph * 0.5)) * 0.25 // baton taps the floor as he walks
    if (!b.shield && (pose === 'rest' || pose === 'overhead' || pose === 'left' || pose === 'right' || pose === 'thrust')) { want[2] = -0.3 + sw * 0.2 * mv; want[3] = 0.15 } // phase 2+: free arm hangs
    const rate = hit && b.state === 'attack' ? 40 : 11
    for (let i = 0; i < 4; i++) this.ax[i] = lerp(this.ax[i], want[i], 1 - Math.exp(-rate * dt))
    this.armR.rotation.set(this.ax[0], 0, this.ax[1]); this.armL.rotation.set(this.ax[2], 0, -this.ax[3])
    this.elbowR.rotation.x = -0.25 - (pose === 'rest' ? 0.1 : 0); this.elbowL.rotation.x = b.shield && pose !== 'throw' ? -0.9 : -0.2
    // idle life: chest heaves, shoulders roll
    this.flV += (-60 * this.fl - 8 * this.flV) * dt; this.fl += this.flV * dt
    this.lean = lerp(this.lean, lean, 1 - Math.exp(-8 * dt)); this.crouch = lerp(this.crouch, crouch, 1 - Math.exp(-10 * dt))
    this.hips.position.y = 1.0 - this.crouch - Math.abs(sw) * 0.04 * mv
    this.hips.rotation.x = this.lean; this.hips.rotation.z = this.fl * 0.1 + Math.sin(this.ph * 0.5) * 0.06 * mv
    const heave = Math.sin(this.t * 2.4)
    this.chest.scale.set(1 + heave * 0.025, 1, 1 + heave * 0.04)
    this.chest.rotation.y = Math.sin(this.t * 0.9) * 0.08 + this.fl * 0.15
    this.armL.position.y = this.armR.position.y = 1.32 + heave * 0.025
    this.head.rotation.z = this.fl * 0.4 + Math.sin(this.t * 0.6) * 0.1
  }
}
