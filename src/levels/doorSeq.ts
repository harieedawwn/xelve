// Exit door timing (P25), seconds from the moment the rail has ended. Total ≈ 2.4 s before the grid starts.
export const DOOR_SEQ = { glance: 0.5, push: 0.6, openEnd: 1.6, flood: 1.2, grid: 2.4 }
const ease = (x: number) => Math.min(1, Math.max(0, x))
/** open: leaf angle 0..1 (starts at `push`) */
export function doorPhase(t: number) { return { open: ease((t - DOOR_SEQ.push) / (DOOR_SEQ.openEnd - DOOR_SEQ.push)) } }
