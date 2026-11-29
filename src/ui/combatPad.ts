// Left-thumb contextual buttons (combat.md#1): Đỡ (hold), ‹ › Né, ↑ leap — shown only when the context allows them — and the Lực bar.
// Buttons fire on pointerdown (timing matters for Phản đòn); Đỡ releases on up/cancel. Text from i18n.
import { t } from '../i18n'
import { el } from './dom'

const SVG = {
  left: '<svg viewBox="0 0 24 24"><path d="M15 4l-8 8 8 8"/></svg>',
  right: '<svg viewBox="0 0 24 24"><path d="M9 4l8 8-8 8"/></svg>',
  /** Đỡ: the weapon raised across, a blow landing on it (not a shield) */
  guard: '<svg viewBox="0 0 24 24"><path d="M12 3l7 3v6l-2 4-5 5-5-5-2-4V6z"/><path d="M12 7v10"/></svg>',
  up: '<svg viewBox="0 0 24 24"><path d="M4 15l8-8 8 8"/></svg>',
}

/** `hold(side)`: ‹ › kept down longer than `holdAfter` s = strafe (0 = let go); a tap is only the Né */
export interface PadHandlers { block(down: boolean): void; dodge(side: -1 | 1): void; leap(): void; hold?(side: -1 | 0 | 1): void }
/** how long ‹ › stays down before it counts as a strafe instead of a tap (s) */
export const HOLD_AFTER = 0.22
export interface PadShow { block: boolean; dodge: boolean; leap: boolean; luc: boolean }

export class CombatPad {
  root = el('div', 'pad')
  luc = el('div', 'luc'); private fill = el('i')
  private b: Record<'block' | 'left' | 'right' | 'leap', HTMLElement>
  private shown: PadShow = { block: false, dodge: false, leap: false, luc: false }

  constructor(h: PadHandlers) {
    const mk = (cls: string, html: string, label: string) => { const b = el('button', 'pb ' + cls, html); b.setAttribute('aria-label', label); return b }
    this.b = {
      left: mk('l', SVG.left, t('act.dodgeL')), block: mk('blk', SVG.guard, t('act.block')),
      right: mk('r', SVG.right, t('act.dodgeR')), leap: mk('up', SVG.up, t('act.leap')),
    }
    const down = (b: HTMLElement, f: () => void) => b.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); try { b.setPointerCapture(e.pointerId) } catch { /* synthetic pointer */ } b.classList.add('on'); f() })
    const up = (b: HTMLElement, f?: () => void) => { const u = () => { if (!b.classList.contains('on')) return; b.classList.remove('on'); f?.() }; b.addEventListener('pointerup', u); b.addEventListener('pointercancel', u); b.addEventListener('lostpointercapture', u) }
    down(this.b.block, () => h.block(true)); up(this.b.block, () => h.block(false))
    let ht = 0
    const hold = (b: HTMLElement, side: -1 | 1) => {
      down(b, () => { h.dodge(side); clearTimeout(ht); ht = window.setTimeout(() => h.hold?.(side), HOLD_AFTER * 1000) })
      up(b, () => { clearTimeout(ht); h.hold?.(0) })
    }
    hold(this.b.left, -1); hold(this.b.right, 1)
    down(this.b.leap, () => h.leap()); up(this.b.leap)
    this.root.append(this.b.leap, this.b.left, this.b.block, this.b.right)
    this.luc.setAttribute('aria-label', t('hud.luc')); this.luc.appendChild(this.fill)
    this.set({ block: false, dodge: false, leap: false, luc: false })
  }

  /** contextual visibility; hidden buttons keep their slot so the thumb map never shifts */
  set(s: PadShow) {
    this.shown = s
    this.b.block.classList.toggle('hide', !s.block)
    this.b.left.classList.toggle('hide', !s.dodge); this.b.right.classList.toggle('hide', !s.dodge)
    this.b.leap.classList.toggle('hide', !s.leap)
    this.root.style.display = s.block || s.dodge || s.leap ? '' : 'none'
    this.luc.style.display = s.luc ? '' : 'none'
  }
  get state() { return this.shown }
  /** Lực 0..1; full = solid with a notch */
  setLuc(v: number) { this.fill.style.transform = `scaleX(${Math.max(0, Math.min(1, v)).toFixed(3)})`; this.luc.classList.toggle('full', v >= 1) }
  /** teaching pause: these buttons flash (hard-edged, looping) until cleared with [] */
  hint(which: ('left' | 'right' | 'block')[]) { for (const k of ['left', 'right', 'block'] as const) this.b[k].classList.toggle('hint', which.includes(k)) }
  /** brief press-in on a button the game answered (Phản đòn lands etc.) */
  pulse(which: 'block' | 'left' | 'right') { const b = this.b[which]; b.classList.remove('hitp'); void b.offsetWidth; b.classList.add('hitp') }
}
