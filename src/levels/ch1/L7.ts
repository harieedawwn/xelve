import type { LevelData } from './types'
import { x, at, whenAlive as al, stop } from '../stops'
// L7 Bãi đỗ xe: pillars and parked cars, Bóng vỡ splitting in crowds, a cooler box of dry ice → Đá khô. The giant waits on the roof (L8).
export const L7: LevelData = {
  id: 7, name: 'level.7', room: 'carpark', length: 48, speed: 2.0,
  stops: [
    stop(8, 4, at(0, x('vo', 'front'))),
    stop(15, 4, at(0, x('bong', 'door0')), at(1, x('vo', 'front')), al(2, x('chay', 'right')), al(1, x('khien', 'front'))),
    stop(25, 4, at(0, x('nhieu', 'front', 2, 0.6)), al(1, x('vo', 'back')), al(1, x('bong', 'front', 2, 0.6))),
    stop(34, 4, at(0, x('khien', 'left')), at(2, x('vo', 'front', 2, 0.6)), al(2, x('chay', 'front')), al(1, x('bong', 'right'))),
    stop(43, 4, at(0, x('khien', 'front', 2, 1)), al(2, x('vo', 'front')), al(1, x('chay', 'back')), al(1, x('bong', 'front', 2, 0.6))),
  ],
  pickups: [{ atS: 21, object: 'cooler', gives: 'dakho', side: 1 }],
  doodles: [], unlocks: ['l7', 'dakho'],
}
