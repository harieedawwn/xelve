import type { LevelData } from './types'
import { x, at, whenAlive as al, stop } from '../stops'
// L2 Văn phòng: desk, sketchbook page → Xưởng 3×3. Glass partitions.
export const L2: LevelData = {
  id: 2, name: 'level.2', room: 'office', length: 40, speed: 2.0,
  stops: [
    stop(7, 2, at(0, x('bong', 'door0')), at(1.5, x('bong', 'door1'))),
    stop(14, 2, at(0, x('bong', 'front', 2, 1)), al(1, x('bong', 'left')), al(1, x('bong', 'front'))),
    stop(23, 2, at(0, x('bong', 'back'))),
    stop(23, 2, at(0, x('bong', 'front', 3, 0.8))),
    stop(33, 2, at(0, x('bong', 'door4')), at(1, x('bong', 'door5')), al(1, x('bong', 'right')), al(1, x('bong', 'front'))),
  ],
  pickups: [{ atS: 21, object: 'page', gives: 'grid3', side: -1 }],
  doodles: [], unlocks: ['l2', 'grid3', 'thuytinh'], forge: 3,
}
