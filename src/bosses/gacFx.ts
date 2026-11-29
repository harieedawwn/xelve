// Người gác v2 props: the thrown chair / desk piece (a Target the blade can break in mid-air) and the Đập đất floor shockwave.
import * as THREE from 'three'
import { PAL } from '../render/palette'
import type { FX } from '../render/fx'
import { GAC } from './gacMoves'

const woodMat = new THREE.MeshLambertMaterial({ color: PAL.paper2, flatShading: true })
const legMat = new THREE.MeshLambertMaterial({ color: PAL.stone, flatShading: true })
const inkMat = new THREE.MeshLambertMaterial({ color: PAL.ink, flatShading: true })
const far = new THREE.Vector3(0, -99, 0)

function chair(): THREE.Group {
  const g = new THREE.Group(), add = (w: number, h: number, d: number, x: number, y: number, z: number, m = woodMat) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); g.add(b) }
  add(0.46, 0.06, 0.44, 0, 0, 0); add(0.46, 0.46, 0.05, 0, 0.26, -0.2)
  for (const x of [-0.2, 0.2]) for (const z of [-0.18, 0.18]) add(0.04, 0.42, 0.04, x, -0.24, z, legMat)
  return g
}
function drawer(): THREE.Group {
  const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.24, 0.42), woodMat); g.add(b)
  const h = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.04, 0.04), legMat); h.position.set(0, 0, 0.22); g.add(h); return g
}

/** a chair or desk piece flying at the camera; slash it to break it */
export class ThrownPiece {
  alive = false; hittable = true; blocked = false; hitCooldown = 0; blood = PAL.stone
  private kinds = [chair(), drawer()]; private o: THREE.Group; private n = 0
  private from = new THREE.Vector3(); private to = new THREE.Vector3(); private t = 0; private T = 1; private arc = 0.5
  onBreak: () => void = () => {}
  constructor(private scene: THREE.Scene) { this.o = this.kinds[0]; for (const k of this.kinds) { k.visible = false; scene.add(k) } }
  get pos() { return this.o.position }
  /** shown in his hand during the wind-up */
  hold(at: THREE.Vector3) { this.o.visible = true; this.o.position.copy(at) }
  pick() { this.o.visible = false; this.o = this.kinds[this.n++ % this.kinds.length]; this.o.visible = true; this.o.rotation.set(0, 0, 0) }
  /** where he holds the piece: lifted high on the side it will land on (readable from the camera), wherever he stands */
  liftAt(out: THREE.Vector3, b: { throwSide: number }, root: THREE.Vector3) { return out.set(root.x + b.throwSide * GAC.throw.side, GAC.throw.lift, root.z) }
  launch(from: THREE.Vector3, to: THREE.Vector3, T: number, arc = 0.5) { this.from.copy(from); this.to.copy(to); this.t = 0; this.T = T; this.arc = arc; this.alive = true; this.o.visible = true }
  update(dt: number) {
    if (!this.alive) return
    this.t += dt; const k = Math.min(1, this.t / this.T)
    this.o.position.lerpVectors(this.from, this.to, k); this.o.position.y += Math.sin(Math.PI * k) * this.arc
    this.o.rotation.x += dt * 7; this.o.rotation.z += dt * 3
  }
  /** reached the player unbroken (or the boss was interrupted) */
  clear() { this.alive = false; this.o.visible = false }
  private top = new THREE.Vector3()
  hitParts() { return { a: this.o.position, b: this.top.copy(this.o.position).setY(this.o.position.y + 0.05), r: 0.3, head: far, hr: 0 } }
  takeHit(_d: number, at: THREE.Vector3, dir: THREE.Vector3, fx: FX) {
    if (!this.alive) return false
    this.alive = false; this.o.visible = false
    for (const c of this.o.children) {
      const m = (c as THREE.Mesh).clone(); m.position.applyMatrix4(this.o.matrixWorld); this.scene.add(m)
      fx.addDebris(m, new THREE.Vector3(dir.x * 3 + (Math.random() - 0.5) * 2, 1 + Math.random() * 2, dir.z * 3 - 1 - Math.random() * 2), new THREE.Vector3(Math.random() * 14, Math.random() * 14, Math.random() * 14))
    }
    fx.splash(at, dir, PAL.stone, 2)
    this.onBreak(); return true
  }
}

/** Đập đất: ink spikes punch up along the floor from his baton to the player, one after another */
export class Shockwave {
  private spikes: THREE.Mesh[] = []; private t = -1; private T = 0.4
  private a = new THREE.Vector3(); private b = new THREE.Vector3()
  constructor(scene: THREE.Scene) {
    const g = new THREE.ConeGeometry(0.16, 0.5, 4); g.translate(0, 0.25, 0)
    for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(g, inkMat); m.visible = false; scene.add(m); this.spikes.push(m) }
  }
  start(from: THREE.Vector3, to: THREE.Vector3, T: number) { this.a.copy(from).setY(0); this.b.copy(to).setY(0); this.t = 0; this.T = T }
  update(dt: number) {
    if (this.t < 0) return
    this.t += dt; const n = this.spikes.length
    this.spikes.forEach((m, i) => {
      const at = (i / (n - 1)) * this.T, age = this.t - at, live = age > 0 && age < 0.35
      m.visible = live; if (!live) return
      m.position.lerpVectors(this.a, this.b, i / (n - 1)); m.position.x += (i % 2 ? 0.12 : -0.12)
      const s = Math.sin(Math.PI * age / 0.35); m.scale.set(1, 0.2 + s * (0.8 + (i % 3) * 0.3), 1); m.rotation.y = i
    })
    if (this.t > this.T + 0.4) { this.t = -1; for (const m of this.spikes) m.visible = false }
  }
}
