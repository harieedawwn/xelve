// Developer mode. Everything lives in this folder; main.ts calls devBoot() once. Delete steps: docs/REMOVE_DEV.md.
import './dev.css'
import { t } from '../i18n'
import { save, persist } from '../core/save'
import { PlayerHP } from '../combat/player'
import { Time } from '../core/time'
import { CH1 } from '../levels/ch1'
import { completeLevel } from '../story/progress'
import { BLUEPRINTS } from '../weapon/blueprints/registry'
import { MATERIALS } from '../weapon/materials/registry'
import { el } from '../ui/dom'
import { unlockAll } from './unlock'

const KEY = 'xelve.dev'
interface State { on: boolean; god: boolean; slow: boolean }
const state: State = (() => { try { return { on: false, god: false, slow: false, ...JSON.parse(localStorage.getItem(KEY) || '{}') } } catch { return { on: false, god: false, slow: false } } })()
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* private mode */ } }

// god mode and slow-mo are prototype patches so no game file knows about dev mode
const hit0 = PlayerHP.prototype.hit
PlayerHP.prototype.hit = function (this: PlayerHP, n = 1) { return state.on && state.god ? false : hit0.call(this, n) }
const scale0 = Object.getOwnPropertyDescriptor(Time.prototype, 'scale')!.get!
Object.defineProperty(Time.prototype, 'scale', { get(this: Time) { const s = scale0.call(this); return state.on && state.slow ? Math.min(s, 0.3) : s }, configurable: true })

const toggle = (label: string, get: () => boolean, set: (v: boolean) => void) => {
  const row = el('div', 'row'), b = el('button', 'tg') as HTMLButtonElement
  const sync = () => { b.classList.toggle('on', get()); b.textContent = get() ? t('toggle.on') : t('toggle.off') }
  b.onclick = (e) => { e.stopPropagation(); set(!get()); store(); sync() }; sync()
  row.append(el('span', 'lbl', label), b); return row
}

function panel() {
  const ui = document.getElementById('ui')!
  const root = el('div', 'sheet'), box = el('div', 'sheet-box dev-box'), head = el('div', 'sheet-head'), rows = el('div', 'rows')
  head.appendChild(el('h2', '', t('dev.title')))
  const close = el('button', 'ib', '×'); close.onclick = () => root.classList.remove('show'); head.appendChild(close)
  const lv = el('div', 'lv'), go = (q: string) => { location.href = `${location.pathname}${q}` }
  for (const l of CH1) { const b = el('button', 'btn', `${l.id}`); b.title = t(l.name as 'level.1'); b.onclick = () => go(`?level=${l.id}&go=1`); lv.appendChild(b) }
  for (const [label, q] of [[t('menu.endless'), '?endless'], [t('forge.title'), '?forge&grid=8']] as const) { const b = el('button', 'btn', label); b.onclick = () => go(q); lv.appendChild(b) }
  const win = el('button', 'btn', t('dev.win'))
  win.onclick = () => { // mark the current level done and walk into the next one
    const cur = Number(new URLSearchParams(location.search).get('level')) || Math.min(save().progress.level + 1, CH1.length)
    const l = CH1.find(x => x.id === cur); if (l) completeLevel(save(), l); persist()
    go(cur < CH1.length ? `?level=${cur + 1}&go=1` : '?menu')
  }
  rows.append(
    el('div', 'row', `<span class="lbl">${t('dev.levels')}</span>`), lv,
    toggle(t('dev.god'), () => state.god, v => { state.god = v }), toggle(t('dev.slow'), () => state.slow, v => { state.slow = v }), win)
  box.append(head, rows); root.appendChild(box); root.onclick = (e) => { if (e.target === root) root.classList.remove('show') }
  ui.appendChild(root)
  const open = el('button', 'ib dev-open', 'DEV'); open.setAttribute('aria-label', t('dev.open')); open.onclick = () => root.classList.add('show'); ui.appendChild(open)
}

/** adds the "Nhà phát triển" row at the bottom of Cài đặt (observes the DOM so the settings code stays untouched) */
function hookSettings() {
  const add = () => {
    for (const rows of document.querySelectorAll<HTMLElement>('.sheet-box .rows')) {
      if (rows.dataset.dev || rows.closest('.dev-box') || rows.parentElement?.querySelector('h2')?.textContent !== t('menu.settings')) continue
      rows.dataset.dev = '1'
      rows.appendChild(toggle(t('dev.title'), () => state.on, v => { state.on = v; location.reload() }))
    }
  }
  new MutationObserver(add).observe(document.body, { childList: true, subtree: true }); add()
}

export function devBoot() {
  hookSettings()
  if (!state.on) return
  unlockAll(save(), CH1, Object.keys(BLUEPRINTS), Object.keys(MATERIALS))
  const ui = document.getElementById('ui'); if (ui) panel(); else addEventListener('DOMContentLoaded', panel)
}
