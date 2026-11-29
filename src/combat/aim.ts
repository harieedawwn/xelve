// Finger → weapon target: anchor at touch-down + constant gain × finger travel (no drift). Also detects a real slash. Pure, unit-tested.
import { FEEL } from './feel'

export interface Aim {
  x: number; y: number; px: number; py: number; down: boolean
  ax: number; ay: number; fx0: number; fy0: number // anchor (weapon target) and finger px at the last touch-down
  t: number; slashT: number                         // clock; seconds of "this is a slash" left
  hist: number[]                                     // finger history: t, px, py triples (last 120 ms)
  yMin: number                                       // lowest weapon y; FEEL.range.yMin, or FEEL.range.yFeet when an enemy is at the feet (P28)
}
export const newAim = (): Aim => ({ x: 0, y: 0, px: 0, py: 0, down: false, ax: 0, ay: 0, fx0: 0, fy0: 0, t: 0, slashT: 0, hist: [], yMin: FEEL.range.yMin })

const R = FEEL.range
const clampX = (v: number) => Math.min(R.x, Math.max(-R.x, v))
const clampY = (a: Aim, v: number) => Math.min(R.yMax, Math.max(a.yMin, v))

/** fx, fy: finger in NDC; w, h: view in CSS px. Target = anchor + gain × (finger − touch-down point), clamped; no integration, so no drift.
 *  a.slashT > 0 only after the finger travelled ≥ FEEL.slashTravel × screen height within FEEL.slashWindow seconds. */
export function stepAim(a: Aim, down: boolean, fx: number, fy: number, w: number, h: number, dt: number) {
  const px = fx * w / 2, py = fy * h / 2
  a.t += dt; a.slashT = Math.max(0, a.slashT - dt)
  if (down && !a.down) { // touch-down: anchor where the finger lands; grip only, no slash
    a.ax = clampX(fx * FEEL.anchor.x); a.ay = clampY(a, fy * FEEL.anchor.y + FEEL.anchor.y0)
    a.fx0 = px; a.fy0 = py; a.x = a.ax; a.y = a.ay; a.slashT = 0; a.hist.length = 0
  } else if (down) {
    const g = FEEL.gain * FEEL.mPerCm / FEEL.pxPerCm
    a.x = clampX(a.ax + (px - a.fx0) * g); a.y = clampY(a, a.ay + (py - a.fy0) * g)
    a.hist.push(a.t, px, py)
    while (a.hist.length > 3 && a.hist[0] < a.t - FEEL.slashWindow) a.hist.splice(0, 3)
    for (let i = 0; i < a.hist.length; i += 3) if (Math.hypot(px - a.hist[i + 1], py - a.hist[i + 2]) >= FEEL.slashTravel * h) { a.slashT = FEEL.slashHold; break }
  } else a.slashT = 0
  a.down = down; a.px = px; a.py = py
  return a
}
