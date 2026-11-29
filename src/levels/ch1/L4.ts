import type { LevelData } from './types'
import { x, at, whenAlive as al, stop } from '../stops'
// L4 Con hẻm: TV repair shop (static), Bóng nhiễu flicker out of screens, welding shop → Magie, sticker. Grid 5×5. Message 4.
export const L4: LevelData = {
  id: 4, name: 'level.4', room: 'alley', length: 44, speed: 2.0,
  stops: [
    stop(8, 3, at(0, x('nhieu', 'front'))),
    stop(15, 3, at(0, x('bong', 'door1')), at(1.5, x('nhieu', 'front')), al(1, x('bong', 'left'))),
    stop(24, 3, at(0, x('nhieu', 'front', 2, 2)), al(1, x('bong', 'back'))),
    stop(34, 3, at(0, x('bong', 'front', 2, 0.6)), al(2, x('nhieu', 'right')), al(1, x('chay', 'front'))),
  ],
  pickups: [{ atS: 20, object: 'weld', gives: 'magie', side: 1 }],
  doodles: [], unlocks: ['l4', 'magie', 'grid5'], forge: 5,
}
