// Encounter scripts (docs/spec/encounters.md): data helpers + the pure runner. No three.js here: chapter.ts places the bodies.
import type { Beat, Entrant, From, Stop, Trig } from './ch1/types'

/** x('bong','front') · x('bong','front',2,1) = two bong, 1 s apart */
export const x = (type: string, from: From, n = 1, gap = 0): Entrant[] => Array.from({ length: n }, (_, i) => ({ type, from, delay: i * gap }))
export const at = (t: number, ...s: Entrant[][]): Beat => ({ when: { t }, spawns: s.flat() })
export const whenAlive = (n: number, ...s: Entrant[][]): Beat => ({ when: { alive: n }, spawns: s.flat() })
export const stop = (atS: number, max: number, ...beats: Beat[]): Stop => ({ atS, max, beats })
export const doorOf = (f: From) => (f.startsWith('door') ? Number(f.slice(4)) : -1)
export const isSide = (f: From) => f === 'left' || f === 'right' || f === 'back'

export const TRIG_OK = (w: Trig, t: number, waiting: number) => w === 'clear' ? waiting === 0 : 't' in w ? t >= w.t : waiting <= w.alive

/** Runs one stop. alive = enemies alive in the world (incl. ones still on a cue). Beats fire in order; a spawn that would exceed `max` waits. */
export class StopRun {
  t = 0; private idx = 0; private pend: { e: Entrant; t: number }[] = []
  constructor(public stop: Stop) {}
  /** returns the entrants that may spawn now */
  step(dt: number, alive: number): Entrant[] {
    this.t += dt
    while (this.idx < this.stop.beats.length) {
      const b = this.stop.beats[this.idx]
      if (!TRIG_OK(b.when, this.t, alive + this.pend.length)) break
      for (const e of b.spawns) this.pend.push({ e, t: this.t + e.delay })
      this.idx++
    }
    const out: Entrant[] = []
    for (let i = 0; i < this.pend.length;) {
      const p = this.pend[i]
      if (p.t <= this.t && alive + out.length < this.stop.max) { out.push(p.e); this.pend.splice(i, 1) } else i++
    }
    return out
  }
  /** all beats fired and everything dead */
  clear(alive: number) { return this.idx >= this.stop.beats.length && this.pend.length === 0 && alive === 0 }
  get waiting() { return this.pend.length }
  /** beats not yet fired + spawns waiting */
  get remaining() { return this.stop.beats.length - this.idx + this.pend.length }
}
