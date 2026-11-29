// Headless bot for Người gác (P24 "Done when"): pure decisions from the brain's state. ?bot=ne | ?bot=parry in boss1.ts,
// and the vitest fight simulation. 'ne' answers with Né only (and slashes thrown pieces); 'parry' uses Phản đòn.
import type { GacBrain } from './gacBrain'
import type { Side } from '../combat/defense'

export type BotMode = 'ne' | 'parry'
export interface BotOut { dodge?: Side; press?: boolean; release?: boolean; breakThrow?: boolean; swing?: boolean }

export class GacBot {
  private pressed = false; private lastSwing = -9; private flip: Side = 1
  constructor(public mode: BotMode, public swingEvery = 0.3) {}
  step(b: GacBrain, now: number): BotOut {
    const o: BotOut = {}, m = b.move, ti = b.toImpact
    if (b.flying && ti < 0.45) o.breakThrow = true
    else if (b.state === 'attack') {
      if (this.mode === 'parry' && m.blockable) { if (!this.pressed && ti <= 0.1) { o.press = true; this.pressed = true } }
      else if (ti <= 0.2 && ti > 0.02 && m.dodge !== null) { o.dodge = m.dodge === 0 ? (this.flip = (-this.flip) as Side) : m.dodge }
    }
    if (this.pressed && b.state !== 'attack') { o.release = true; this.pressed = false }
    if (b.hitResult(false).a === 'land' && now - this.lastSwing >= this.swingEvery) { this.lastSwing = now; o.swing = true }
    return o
  }
}
