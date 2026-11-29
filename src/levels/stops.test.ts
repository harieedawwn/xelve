import { describe, it, expect } from 'vitest'
import { StopRun, stop, at, whenAlive as al, x } from './stops'

const run = (r: StopRun, alive: () => number, secs: number, onSpawn: (t: string, at: number) => void) => { for (let t = 0; t < secs; t += 0.1) for (const e of r.step(0.1, alive())) onSpawn(e.type, r.t) }
describe('StopRun', () => {
  it('t+X beats fire in time, staggered entrants by gap', () => {
    const r = new StopRun(stop(7, 4, at(0, x('bong', 'front', 2, 1)), at(2.5, x('chay', 'front')))); const got: [string, number][] = []
    run(r, () => got.length, 4, (t, a) => got.push([t, +a.toFixed(1)]))
    expect(got.map(g => g[0])).toEqual(['bong', 'bong', 'chay'])
    expect(got[0][1]).toBeLessThan(0.3); expect(got[1][1]).toBeGreaterThan(0.9); expect(got[2][1]).toBeGreaterThan(2.4)
  })
  it('alive≤N waits until enough are dead; max alive makes spawns wait', () => {
    const r = new StopRun(stop(1, 2, at(0, x('bong', 'front', 3)), al(1, x('chay', 'left')))); let alive = 0; const got: string[] = []
    r.step(0.1, 0).forEach(e => { alive++; got.push(e.type) })
    expect(alive).toBe(2) // third waits: max 2
    expect(r.step(0.1, 2)).toHaveLength(0)
    alive = 1; expect(r.step(0.1, alive).map(e => e.type)).toEqual(['bong']) // a slot frees → waiting bong comes
    expect(r.step(0.1, 2).map(e => e.type)).toEqual([]) // alive 2 > 1: the chay beat waits (and max 2 is full)
    expect(r.step(0.1, 1).map(e => e.type)).toEqual(['chay']) // one left → fires
  })
  it('clear = all fired and none alive', () => {
    const r = new StopRun(stop(1, 2, at(0, x('bong', 'front')))); expect(r.clear(0)).toBe(false); r.step(0.1, 0); expect(r.clear(1)).toBe(false); expect(r.clear(0)).toBe(true)
  })
})
