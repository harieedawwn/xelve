// Economy (weapon.md#7): every drawn cell costs 1 Màu (+1 of its own stock for special materials). Erasing refunds 100%,
// so what is "left" is always owned − cost(current design). Màu drops from blood, stock from slashing objects (P12 wires the sources).
import type { WeaponDesign } from './model'
import { save, persist } from '../core/save'

export interface Wallet { mau: number; stock: Record<string, number> }
export const BASE_MATERIAL = 'tho'
const MAU = 'mau'

export function cost(d: WeaponDesign): Wallet {
  const out: Wallet = { mau: 0, stock: {} }
  for (const p of Object.values(d.parts)) for (const c of p.cells) {
    if (!c) continue
    out.mau++
    if (c.mat !== BASE_MATERIAL) out.stock[c.mat] = (out.stock[c.mat] ?? 0) + 1
  }
  return out
}
/** what the player could still spend with this design drawn (never negative) */
export function left(owned: Wallet, d: WeaponDesign): Wallet {
  const c = cost(d), stock: Record<string, number> = {}
  for (const k of new Set([...Object.keys(owned.stock), ...Object.keys(c.stock)])) stock[k] = Math.max(0, (owned.stock[k] ?? 0) - (c.stock[k] ?? 0))
  return { mau: Math.max(0, owned.mau - c.mau), stock }
}
/** can one more cell of `mat` be drawn? (painting over a cell of the same material is free) */
export function canPaint(owned: Wallet, d: WeaponDesign, mat: string, replacing: string | null = null): boolean {
  if (replacing === mat) return true
  const l = left(owned, d)
  if (replacing === null && l.mau < 1) return false
  return mat === BASE_MATERIAL || (l.stock[mat] ?? 0) >= 1 || false
}
/** is the whole design affordable (loading a saved one after a stock change) */
export const affordable = (owned: Wallet, d: WeaponDesign) => { const c = cost(d); return c.mau <= owned.mau && Object.entries(c.stock).every(([k, n]) => n <= (owned.stock[k] ?? 0)) }

// ---- the saved wallet: save().materials holds stock per material id, plus Màu under 'mau'
export const wallet = (): Wallet => { const { [MAU]: mau = 0, ...stock } = save().materials; return { mau, stock } }
export function earn(id: 'mau' | string, n: number) { const m = save().materials; m[id] = Math.max(0, (m[id] ?? 0) + n); persist() }

/** a material can be drawn once it has ever been owned (its key stays in the wallet at 0); Voxel thô always */
export const materialUnlocked = (materials: Record<string, number>, id: string) => id === BASE_MATERIAL || id in materials
/** Màu always covers a small starter Khối so Xưởng can never soft-lock before the first blood */
export const MAU_FLOOR = 12
/** wallet as Xưởng sees it */
export function forgeWallet(): Wallet { const w = wallet(); return { mau: Math.max(w.mau, MAU_FLOOR), stock: w.stock } }
/** designs that use a locked/missing material fall back to Voxel thô (mutates the copy it is given) */
export function sanitize(d: WeaponDesign, materials: Record<string, number>, known: (id: string) => boolean): WeaponDesign {
  for (const p of Object.values(d.parts)) for (let i = 0; i < p.cells.length; i++) { const c = p.cells[i]; if (c && (!known(c.mat) || !materialUnlocked(materials, c.mat))) p.cells[i] = { mat: BASE_MATERIAL } }
  return d
}

/** Xưởng grid side from the unlock flags (levels.md: L2 3×3, L4 5×5, L6 8×8) */
export function khoiSize(s: { unlocked: string[] }) { return s.unlocked.includes('grid8') ? 8 : s.unlocked.includes('grid5') ? 5 : s.unlocked.includes('grid3') ? 3 : 1 }
