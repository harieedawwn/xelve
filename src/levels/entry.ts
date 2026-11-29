// Where an enemy enters (P15): never pops up inside the view. door = walks out of a door/opening, left/right = walks in
// sideways from beyond the screen edge, drop = falls from above the frame, phase = nhieu fades in (only one allowed in view).
import * as THREE from 'three'
import type { Spawn, From } from './ch1/types'
import { doorOf } from './stops'

export const ENTRY = {
  sideX: 2.6,      // lateral start (m from the rail); walks 1.5–3 m sideways to its slot
  sideStep: 0.3,   // extra x per extra spawn on the same side
  sideAhead: -0.3, // m ahead of the eye (negative = just behind): beside the player → outside any landscape frustum
  dropAhead: 1.9, dropY: 4.6,
  phaseAhead: 2.6,
  stagger: 0.35,   // s between spawns of one wave (≤ 0.6)
}

/** world spawn point for the i-th spawn of a wave; playerZ = player's world z (rail runs to −z) */
export function spawnPoint(sp: Spawn, i: number, playerZ: number, doors: THREE.Vector3[], out = new THREE.Vector3()) {
  switch (sp.entry) {
    case 'door': return out.copy(doors[sp.door ?? 0])
    case 'left': case 'right': {
      const side = sp.entry === 'left' ? -1 : 1
      return out.set(side * (ENTRY.sideX + (i % 3) * ENTRY.sideStep), 0, playerZ - ENTRY.sideAhead + (i % 2) * 0.15)
    }
    case 'drop': return out.set(((i % 3) - 1) * 0.5, ENTRY.dropY, playerZ - ENTRY.dropAhead)
    case 'phase': return out.set(((i % 3) - 1) * 0.6, 0, playerZ - ENTRY.phaseAhead)
  }
}
/** entries that are allowed to start inside the view */
export const visibleEntry = (sp: Spawn) => sp.entry === 'door' || sp.entry === 'phase'

/** P28 entries for the stop scripts. front = walks in from far ahead (visible ≥ 2 s); side/back come with a cue first. */
export const CUE = { lead: 0.6, frontAhead: 9, backAhead: 6.5, doorMin: 1, doorMax: 14, slots: [0, -0.45, 0.45] }
export interface Placed { p: THREE.Vector3; behind: boolean; cue: boolean; look: THREE.Vector3 }
/** how far ahead a front entrant starts so it is visible ≈ 2.5 s before it arrives (speed = its def.speed) */
export const frontDist = (speed: number) => Math.min(CUE.frontAhead + 2, Math.max(5, 1.3 + 0.9 + speed * 2.6))
/** world spawn point for an entrant; i = how many came before it in this stop (slot), doors = the room's door positions, zEnd = far wall z */
export function entrantPoint(from: From, i: number, playerZ: number, doors: THREE.Vector3[], zEnd: number): Placed {
  const slot = CUE.slots[i % 3]
  const front = () => ({ p: new THREE.Vector3(slot * 0.8, 0, Math.max(playerZ - CUE.frontAhead, zEnd + 1.5)), behind: false, cue: false })
  const d = doorOf(from)
  if (d >= 0) {
    const dp = doors[d], ahead = dp ? playerZ - dp.z : -1
    return dp && ahead >= CUE.doorMin && ahead <= CUE.doorMax ? { p: dp.clone(), behind: false, cue: false, look: dp.clone() } : { ...front(), look: new THREE.Vector3() }
  }
  if (from === 'front') return { ...front(), look: new THREE.Vector3() }
  if (from === 'back') { const p = new THREE.Vector3(slot * 0.8, 0, Math.min(playerZ + CUE.backAhead, 1.5)); return { p, behind: true, cue: true, look: p.clone() } }
  const side = from === 'left' ? -1 : 1
  const p = new THREE.Vector3(side * (ENTRY.sideX + (i % 3) * ENTRY.sideStep), 0, playerZ - ENTRY.sideAhead)
  return { p, behind: false, cue: true, look: p.clone() }
}

/** chapter pacing */
export const PACE = {
  clear: 0.6,       // s breath after the last kill of a stop, then walk
  clearSlow: 0.4,   // s of slow-mo on that kill
  pickWalk: 0.7,    // m/s while a pickup is held in front of the eyes
}
