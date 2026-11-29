import type { LevelData } from './types'
import { x, at, whenAlive as al, stop } from '../stops'
// L1 Hành lang: Bóng only, learn to swipe (docs/spec/encounters.md). corridor.ts has the doors/doodle/clock.
export const L1: LevelData = {
  id: 1, name: 'level.1', room: 'corridor', length: 31, speed: 2.0,
  stops: [
    stop(7, 2, at(0, x('bong', 'front'))),
    stop(14, 2, at(0, x('bong', 'door0')), at(2.5, x('bong', 'front'))),
    stop(21, 2, at(0, x('bong', 'front', 2, 1)), al(1, x('bong', 'right'))),
    stop(28, 2, at(0, x('bong', 'back'))),
    stop(28, 2, at(0, x('bong', 'front', 2, 1))),
  ],
  pickups: [], doodles: [], unlocks: ['l1'],
}
