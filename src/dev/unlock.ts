// Dev: open every level, Bản vẽ and material, with unlimited stock (in memory; the game may persist it later).
import type { SaveData } from '../core/save'
import type { LevelData } from '../levels/ch1/types'
import { completeLevel } from '../story/progress'

export const UNLIMITED = 9999
export function unlockAll(s: SaveData, levels: LevelData[], blueprints: string[], materials: string[]) {
  for (const lv of levels) completeLevel(s, lv)
  for (const b of blueprints) if (!s.unlocked.includes(b)) s.unlocked.push(b)
  for (const m of materials) s.materials[m] = Math.max(s.materials[m] ?? 0, UNLIMITED)
  s.materials.mau = Math.max(s.materials.mau ?? 0, UNLIMITED)
  s.progress.level = levels.length
}
