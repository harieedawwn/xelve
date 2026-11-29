// Bóng nhiễu (P28): body is TV static, always there and always hittable. Far = ~85% dithered away (hard-edged checker, no soft alpha),
// fully drawn while winding up / attacking and when close; every 1–2 s the static texture flickers for a moment.
import * as THREE from 'three'
import { Enemy, BASE_DEF, EnemyDef } from './base'
import { PAL } from '../render/palette'
import { smooth } from '../camera/springs'

export const NHIEU_DEF: EnemyDef = { ...BASE_DEF, id: 'nhieu', hp: 35, blood: PAL.bloodLam, speed: 1.38, windup: 0.6 }
export const NHIEU = { farVis: 0.15, far: 6, near: 3, flickEvery: [1, 2] as [number, number], flickT: 0.14 }
const vert = 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }'
const frag = `uniform vec3 ink, paper; uniform float solid, time, flick;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main(){
  vec2 c = floor(gl_FragCoord.xy / 3.0);
  if (h(c) > solid) discard;                    // fixed dither pattern: the same cells stay gone while the vis is steady
  float n = h(c + floor(time * (flick > 0.5 ? 60.0 : 20.0)));
  gl_FragColor = vec4(n < (flick > 0.5 ? 0.5 : 0.12) ? paper : ink, 1.0);
}`
export function makeStaticMaterial() {
  return new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag,
    uniforms: { ink: { value: new THREE.Color(PAL.ink) }, paper: { value: new THREE.Color(PAL.paper2) }, solid: { value: 1 }, time: { value: 0 }, flick: { value: 0 } } })
}
/** visible fraction: far = farVis, close or attacking = 1 */
export const nhieuVis = (range: number, attacking: boolean) => attacking ? 1 : NHIEU.farVis + (1 - NHIEU.farVis) * smooth((NHIEU.far - range) / (NHIEU.far - NHIEU.near))
export class Nhieu extends Enemy {
  private su: THREE.ShaderMaterial; private flickLeft = 0; private nextFlick = 1 + Math.random()
  constructor(scene: THREE.Scene, from: THREE.Vector3) {
    const m = makeStaticMaterial(); super(scene, from, NHIEU_DEF, m); this.su = m
  }
  get isSolid() { return this.su.uniforms.solid.value >= 1 }
  protected tick(dt: number) {
    const u = this.su.uniforms, atk = this.state === 'windup' || this.state === 'lunge' || this.state === 'recover'
    u.time.value += dt; u.solid.value = nhieuVis(this.range, atk)
    this.nextFlick -= dt
    if (this.nextFlick <= 0) { this.flickLeft = NHIEU.flickT; this.nextFlick = NHIEU.flickEvery[0] + Math.random() * (NHIEU.flickEvery[1] - NHIEU.flickEvery[0]) }
    this.flickLeft = Math.max(0, this.flickLeft - dt); u.flick.value = this.flickLeft > 0 ? 1 : 0
  }
  protected filter(dmg: number, at: THREE.Vector3, _d: THREE.Vector3, _fx: unknown, weak: boolean) {
    return weak ? dmg : dmg * (at.y > this.root.position.y + 0.9 * this.root.scale.x ? 1.5 : 1) // chest core
  }
}
