// Level-change transition (P25): white floods the screen, an ink perspective grid draws itself in (floor lines from the
// vanishing point, then verticals, 600 ms, stroke by stroke), the page loads the next level under the same white + grid,
// then the lines fade (they become the edges of the new room). Reduced motion: no stroke animation, plain fade.
import { el } from './dom'

const KEY = 'xelve.door'
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches
let pending: HTMLElement | null = null

/** grid strokes as [x1,y1,x2,y2] in 0..1 of the screen; floor rays first, then verticals, then horizon rows */
export function gridStrokes(): number[][] {
  const out: number[][] = [], vx = 0.5, vy = 0.46
  for (let i = 0; i <= 12; i++) out.push([vx, vy, i / 12, 1])
  for (let i = 1; i <= 5; i++) { const y = vy + (1 - vy) * (i / 5) ** 2; out.push([0, y, 1, y]) }
  for (let i = 1; i < 12; i++) out.push([i / 12, 0, i / 12, vy])
  return out
}
function draw(cv: HTMLCanvasElement, upTo: number) {
  const g = cv.getContext('2d')!, w = cv.width, h = cv.height, S = gridStrokes()
  g.clearRect(0, 0, w, h); g.strokeStyle = '#16161A'; g.lineWidth = Math.max(1, Math.round(h / 180)); g.beginPath()
  S.forEach(([a, b, c, d], i) => { const k = Math.min(1, Math.max(0, upTo * S.length - i)); if (k <= 0) return; g.moveTo(a * w, b * h); g.lineTo((a + (c - a) * k) * w, (b + (d - b) * k) * h) })
  g.stroke()
}
function build(full: boolean) {
  const host = el('div', 'doorfx'); const cv = document.createElement('canvas')
  cv.width = Math.round(innerWidth / 2); cv.height = Math.round(innerHeight / 2); host.append(cv); document.body.appendChild(host)
  if (full) draw(cv, 1)
  return { host, cv }
}
/** the flood: white rises over the screen (CSS opacity) */
export function doorFlood(ms: number) {
  const host = el('div', 'doorfx flood'); host.style.setProperty('--ms', `${ms}ms`); document.body.appendChild(host)
  requestAnimationFrame(() => requestAnimationFrame(() => host.classList.add('on')))
  return host
}
/** after the flood: draw the grid, then run `mid` (page change). `flood` is the element from doorFlood */
export function doorGrid(flood: HTMLElement, mid: (go: () => void) => void, onStroke?: () => void) {
  const { host, cv } = build(false); flood.remove(); host.classList.add('solid')
  const ms = reduced() ? 1 : 600, t0 = performance.now(); let lastTick = -1
  const go = () => { try { sessionStorage.setItem(KEY, '1') } catch { /* private mode */ } mid(() => { /* page replaces itself */ }) }
  const step = () => {
    const k = Math.min(1, (performance.now() - t0) / ms); draw(cv, k)
    const tick = Math.floor(k * 12); if (tick !== lastTick && onStroke) { lastTick = tick; onStroke() }
    if (k < 1) requestAnimationFrame(step); else setTimeout(go, 120)
  }
  step()
}
/** page load: start covered by white + the full grid if the last page left through a door. Returns true if it did. */
export function doorReveal() {
  let v: string | null = null
  try { v = sessionStorage.getItem(KEY); sessionStorage.removeItem(KEY) } catch { /* */ }
  if (!v) return false
  const { host } = build(true); host.classList.add('solid'); pending = host
  setTimeout(doorOpen, 3000) // never leave the screen covered
  return true
}
/** the next level is ready: the grid lines fade out, the white lifts */
export function doorOpen() {
  const h = pending; pending = null; if (!h) return
  h.classList.add('lift'); setTimeout(() => h.remove(), reduced() ? 200 : 700)
}
