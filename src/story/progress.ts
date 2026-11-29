// Level completion (pure on SaveData): flags into save.unlocked, progress.level, Xưởng grid size, material gifts.
import type { SaveData } from '../core/save'
import type { LevelData } from '../levels/ch1/types'
import { t, Key } from '../i18n'

/** units of material a pickup gives (all other pickups are flags) */
export const MATERIAL_GIVE: Record<string, number> = { chi: 8, nhom: 8, magie: 8, thuytinh: 8, caosu: 8, dakho: 8 }
export function completeLevel(s: SaveData, lv: LevelData) {
  for (const u of lv.unlocks) if (!s.unlocked.includes(u)) s.unlocked.push(u)
  s.progress.level = Math.max(s.progress.level, lv.id)
}
export function pickupName(gives: string) {
  return t((MATERIAL_GIVE[gives] ? `mat.${gives}` : `drop.${gives}`) as Key)
}

/** web-preview test flag ?moKhoa: open every level, Bản vẽ and material in memory only (never persisted, never in the APK) */
export function unlockAll(s: SaveData, levels: LevelData[], blueprints: string[], materials: string[]) {
  for (const lv of levels) completeLevel(s, lv)
  for (const b of blueprints) if (!s.unlocked.includes(b)) s.unlocked.push(b)
  for (const m of materials) s.materials[m] = Math.max(s.materials[m] ?? 0, 30)
  s.progress.level = levels.length
}
