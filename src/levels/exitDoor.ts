// Exit door at the end of every rail room (P25): frame + leaf on a hinge, blinding white beyond. open(0..1) swings the leaf.
import * as THREE from 'three'
import { PAL } from '../render/palette'
import type { RoomId } from './ch1/types'

export const DOOR = { w: 1.3, h: 2.2, openAngle: 1.75, handleY: 1.0 }
/** leaf colour per room (reuse of the room palette) */
const LEAF: Partial<Record<RoomId, number>> = { office: 0xd9d8d2, stairwell: 0x8e8c86, alley: 0xb8b7b1, road: 0xc9c8c2, carpark: 0x8e8c86, lobby: 0xdfe6e8, corridor: 0xd9d8d2 }

export interface ExitDoor { open(k: number): void; handle: THREE.Vector3; z: number }

export function addExitDoor(scene: THREE.Scene, room: RoomId, zEnd: number): ExitDoor {
  const { w, h } = DOOR, z = zEnd + 0.03
  const white = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false })) // beyond the door: pure white
  white.position.set(0, h / 2, z); scene.add(white)
  const ink = new THREE.MeshBasicMaterial({ color: PAL.ink, fog: false })
  for (const [bw, bh, x, y] of [[0.1, h + 0.1, -w / 2 - 0.05, h / 2 + 0.05], [0.1, h + 0.1, w / 2 + 0.05, h / 2 + 0.05], [w + 0.2, 0.1, 0, h + 0.05]]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.12), ink); m.position.set(x, y, z + 0.02); scene.add(m)
  }
  const hinge = new THREE.Group(); hinge.position.set(-w / 2, 0, z + 0.05); scene.add(hinge)
  const leafMat = new THREE.MeshLambertMaterial({ color: LEAF[room] ?? 0xd9d8d2, flatShading: true })
  const leaf = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.06), leafMat); leaf.position.set(w / 2, h / 2, 0); hinge.add(leaf)
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(leaf.geometry), new THREE.LineBasicMaterial({ color: PAL.ink })); edges.position.copy(leaf.position); hinge.add(edges)
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.08), new THREE.MeshLambertMaterial({ color: PAL.ink })); bar.position.set(w - 0.2, DOOR.handleY, 0.06); hinge.add(bar)
  const handle = new THREE.Vector3(w / 2 - 0.2, DOOR.handleY, z + 0.1)
  return { handle, z, open(k) { const e = k * k * (3 - 2 * k); hinge.rotation.y = e * DOOR.openAngle } }
}
