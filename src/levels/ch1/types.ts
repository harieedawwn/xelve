// Level data shape (levels.md). A level = a room builder id + a straight rail + encounters, pickups, doodles.
export type RoomId = 'corridor' | 'office' | 'stairwell' | 'alley' | 'lobby' | 'road' | 'carpark'
/** entry (P15): door = out of doors[door]; left/right = from beyond the screen edge; drop = from above; phase = nhieu only */
export type Entry = 'door' | 'left' | 'right' | 'drop' | 'phase'
export interface Spawn { type: string; entry: Entry; door?: number }
/** encounters.md: where an enemy walks in from. doorN = out of door N (falls back to front if no door is ahead) */
export type From = 'front' | 'left' | 'right' | 'back' | `door${number}`
export interface Entrant { type: string; from: From; delay: number }
/** beat trigger: seconds after the stop starts / alive+waiting ≤ N / all dead */
export type Trig = { t: number } | { alive: number } | 'clear'
export interface Beat { when: Trig; spawns: Entrant[] }
/** a stop: body halts at atS, beats arrive in order. run = no halt, keeps walking at that speed until `to` (L3 run segment) */
export interface Stop { atS: number; max: number; beats: Beat[]; run?: { to: number; speed: number } }
export interface Pickup { atS: number; object: string; gives: string; side: -1 | 1; y?: number }
export interface Doodle { atS: number; id: string; side: -1 | 1; y: number }
export interface LevelData {
  id: number; name: string /* i18n key */; room: RoomId
  length: number                 // metres of rail
  speed: number                  // walking speed m/s
  stops: Stop[]
  pickups: Pickup[]
  doodles: Doodle[]
  /** what clearing the level unlocks (flags in save.unlocked) */
  unlocks: string[]
  /** Xưởng opens at the end of the level with this khoi size (L2: 3, L4: 5) */
  forge?: number
  /** set on boss levels: run that boss scene instead of the rail runner */
  boss?: 'nguoigac' | 'dong'
}
