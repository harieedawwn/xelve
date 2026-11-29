import type { LevelData } from './types'
import { x, at, whenAlive as al, stop } from '../stops'
// L3 Cầu thang thoát hiểm: Bóng chạy come up the stairs; pipes → Chì, window frames → Nhôm. Message 3 on the floor-7 landing.
export const L3: LevelData = {
  id: 3, name: 'level.3', room: 'stairwell', length: 44, speed: 2.0,
  stops: [
    stop(6, 3, at(0, x('chay', 'front'))),
    stop(13, 3, at(0, x('bong', 'front')), at(2, x('chay', 'front')), al(1, x('bong', 'door1'))),
    { ...stop(16, 3, at(1, x('chay', 'front'))), run: { to: 24, speed: 3 } },
    stop(26, 3, at(0, x('chay', 'back'))),
    stop(26, 3, at(0, x('bong', 'front', 2, 0.6)), al(2, x('chay', 'right'))),
    stop(36, 3, at(0, x('chay', 'front', 2, 1.5)), al(1, x('bong', 'door3', 2, 0.5))),
  ],
  pickups: [{ atS: 11, object: 'pipe9', gives: 'chi', side: 1 }, { atS: 17, object: 'frame13', gives: 'nhom', side: -1 }],
  doodles: [], unlocks: ['l3', 'chi', 'nhom'],
}
