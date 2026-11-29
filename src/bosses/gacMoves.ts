// Người gác v2 (combat.md#6): every number of the fight. Registry: 1 line per move, combos per phase.
// Polar arena: the player stands at the origin facing −z; the boss lives at (ang, r): x = sin(ang)·r, z = −cos(ang)·r.
import type { Attack } from '../combat/defense'

export type GPose = 'overhead' | 'left' | 'right' | 'thrust' | 'rush' | 'throw' | 'slam' | 'grab'
export type Range = 'melee' | 'mid' | 'far'
export interface GMove extends Attack {
  id: string; pose: GPose; range: Range
  windup: number   // s from the telegraph to the strike / release
  travel: number   // s from the strike to the impact on the player (rush, flight, floor wave; 0 = melee)
  recover: number  // s after the impact before the next combo step
  /** feint: after `at` s the move becomes `to` (pose + answers); the angle change is visible */
  feint?: { at: number; to: string }
  /** false: a Né avoids it but opens no counter window (only Đỡ / Phản đòn earn the opening) */
  counter?: boolean
}

export const GMOVES: Record<string, GMove> = {
  overhead: { id: 'overhead', pose: 'overhead', range: 'melee', windup: 0.72, travel: 0, recover: 0.34, dmg: 1, dodge: 0, blockable: true },
  sweepL: { id: 'sweepL', pose: 'left', range: 'melee', windup: 0.6, travel: 0, recover: 0.3, dmg: 1, dodge: 1, blockable: true },
  sweepR: { id: 'sweepR', pose: 'right', range: 'melee', windup: 0.6, travel: 0, recover: 0.3, dmg: 1, dodge: -1, blockable: true },
  thrust: { id: 'thrust', pose: 'thrust', range: 'melee', windup: 0.58, travel: 0, recover: 0.4, dmg: 1, dodge: 0, blockable: true },
  feint: { id: 'feint', pose: 'overhead', range: 'melee', windup: 0.8, travel: 0, recover: 0.34, dmg: 1, dodge: 0, blockable: true, feint: { at: 0.26, to: 'sweepR' } },
  /** Lao tới: crouch, then a rush across the lobby */
  lao: { id: 'lao', pose: 'rush', range: 'far', windup: 0.62, travel: 0.5, recover: 0.55, dmg: 2, dodge: 0, blockable: true },
  /** Ném: a chair / desk piece; slash it in mid-air or Né */
  nem: { id: 'nem', pose: 'throw', range: 'mid', windup: 0.55, travel: 0.85, recover: 0.25, dmg: 1, dodge: 0, blockable: false },
  /** Đập đất (phase 2+): the shockwave runs along the floor → Đỡ */
  dat: { id: 'dat', pose: 'slam', range: 'melee', windup: 0.85, travel: 0.42, recover: 0.6, dmg: 2, dodge: 0, blockable: true, counter: false },
  /** phase 3 grab with both long arms → Đỡ breaks it */
  grab: { id: 'grab', pose: 'grab', range: 'melee', windup: 0.5, travel: 0, recover: 0.45, dmg: 2, dodge: 0, blockable: true, counter: false },
}

export const GAC = {
  hp: 1000,
  phaseAt: [0.66, 0.33],
  ranges: { melee: 2.1, mid: 3.6, far: 4.8 } as Record<Range, number>,
  ringMin: 1.3, ringMax: 6.4, angMax: 0.85,
  speed: { strafe: 1.7, close: 2.6, back: 2.2, step: 1.1 },
  rushTo: 1.6,           // r where a rush stops
  staggerR: 1.3,         // he lurches in this close while staggered (in blade reach)
  pillars: [[-0.55, 5.35], [0.55, 5.35]] as [number, number][], // polar (ang, r) — lobby pillars
  pillarR: 0.95,         // keep-out radius around a pillar centre (body + pillar)
  hideR: 6.3,            // "behind a pillar" spot
  phases: [
    { combos: [['overhead', 'sweepL'], ['sweepR', 'sweepL', 'thrust'], ['thrust', 'overhead'], ['lao'], ['nem', 'nem'], ['sweepL', 'overhead', 'sweepR']], gap: 0.3, tempo: 1, strafe: [0.35, 0.65] },
    { combos: [['sweepL', 'overhead', 'dat'], ['feint', 'sweepR'], ['lao'], ['nem', 'nem', 'nem'], ['thrust', 'sweepR', 'sweepL', 'overhead'], ['dat'], ['lao', 'sweepL']], gap: 0.24, tempo: 0.9, strafe: [0.3, 0.55] },
    { combos: [['grab', 'sweepL'], ['sweepR', 'grab'], ['lao', 'grab'], ['feint', 'grab', 'overhead'], ['nem'], ['sweepL', 'sweepR', 'grab', 'thrust']], gap: 0.2, tempo: 0.8, strafe: [0.25, 0.5] },
  ],
  phaseStagger: 1.1,     // the phase change moment (he reels, roars) — the shield shatters into phase 2
  parryStun: 1.5,        // Phản đòn = Choáng
  dodgeStagger: 0.6,     // correct Né (counter move) → he overcommits and stumbles
  grabBreak: 0.9,        // Đỡ breaks a grab → stagger
  brokenThrow: 0.7,      // he flinches when his thrown piece is slashed apart
  heavyMult: 0.7,
  windupMult: 0.4,       // a hit sneaked in during his wind-up        // a heavy hit through the shield / guard
  counterMult: 1.5,
  shards: 6,             // Thuỷ tinh stock from the shattered shield
}

/** first instance of each attack per phase is taught in slow-mo */
export const teachKey = (stage: number, id: string) => `${stage}:${id === 'feint' ? 'overhead' : id}`
