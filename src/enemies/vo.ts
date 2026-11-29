// Bóng vỡ: a tougher, faster Bóng. It never splits (no small enemies; nothing below scale 0.9).
import type * as THREE from 'three'
import { Enemy, BASE_DEF, EnemyDef } from './base'
import { PAL } from '../render/palette'

export const VO = { hp: 60, scale: 1, speed: 1.4 }
export class Vo extends Enemy {
  constructor(scene: THREE.Scene, from: THREE.Vector3, public size = 0) {
    super(scene, from, { ...BASE_DEF, id: 'vo', hp: VO.hp, scale: VO.scale, blood: PAL.bloodLuc, speed: VO.speed, capLo: BASE_DEF.capLo, capHi: BASE_DEF.capHi } as EnemyDef)
  }
}
