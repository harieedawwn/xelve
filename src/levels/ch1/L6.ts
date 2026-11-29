import type { LevelData } from './types'
import { x, at, whenAlive as al, stop } from '../stops'
// L6 Đường cái: parked cars, a crashed van, Bóng khiên (block-breakers) + Bóng vỡ. Hammer page (Bản vẽ Búa), tyres → Cao su, bus-stop page → Lưới 8×8. Message 5.
export const L6: LevelData = {
  id: 6, name: 'level.6', room: 'road', length: 48, speed: 2.0,
  stops: [
    stop(8, 4, at(0, x('khien', 'front'))),
    stop(16, 4, at(0, x('bong', 'front', 2, 0.6)), al(1, x('khien', 'door2'))),
    stop(25, 4, at(0, x('chay', 'left')), at(1.5, x('khien', 'front')), al(1, x('bong', 'front', 2, 0.6))),
    stop(34, 4, at(0, x('bong', 'back'))),
    stop(34, 4, at(0, x('khien', 'front', 2, 2)), al(2, x('nhieu', 'right'))),
    stop(43, 4, at(0, x('chay', 'front', 2, 0.8)), al(1, x('khien', 'front')), al(1, x('bong', 'front', 2, 0.6))),
  ],
  pickups: [
    { atS: 21, object: 'hoard', gives: 'bua', side: -1 }, { atS: 28, object: 'tyre', gives: 'caosu', side: 1 },
    { atS: 38, object: 'page8', gives: 'grid8', side: -1 },
  ],
  doodles: [], unlocks: ['l6', 'bua', 'caosu', 'grid8'], forge: 8,
}
