// Đống arena DOM: boss bar, HP pips, white-out, chapter card.
import { DONG } from '../bosses/dong'
import { el, ICON } from '../ui/dom'
import { t } from '../i18n'

export function bossHud() {
  const ui = document.getElementById('ui')!
  const bar = el('div', 'bossbar'), fill = el('div', 'fill'), track = el('div', 'track'), ticks = el('div', 'ticks')
  for (const f of DONG.phaseAt) { const i = el('i'); i.style.left = `${f * 100}%`; ticks.append(i) }
  track.append(fill, ticks); bar.append(el('b', '', t('boss.dong')), track)
  const pips = el('div', 'hp'); for (let i = 0; i < 6; i++) pips.append(el('i'))
  ui.append(bar, pips)
  let last = -1
  return {
    setBoss(f: number) { const v = Math.round(Math.max(0, Math.min(1, f)) * 500) / 500; if (v !== last) { last = v; fill.style.transform = `scaleX(${v})` } },
    setPips(n: number) { pips.querySelectorAll('i').forEach((e, i) => e.classList.toggle('off', i >= n)) },
    hide() { bar.style.display = 'none' },
  }
}

export function endingUi() {
  const ui = document.getElementById('ui')!
  return {
    whiteout(sec: number) { const w = el('div', 'whiteout'); w.style.transitionDuration = `${sec}s`; ui.append(w); requestAnimationFrame(() => w.classList.add('show')) },
    card() {
      const c = el('div', 'chcard'), h = el('h2', '', t('end.chapter')), s = el('p', '', t('chapter.2') + ' · ' + t('locked.soon'))
      const again = el('button', 'btn', ICON.restart + t('menu.restart')); again.onclick = () => location.reload()
      c.append(h, s, again); ui.append(c); requestAnimationFrame(() => c.classList.add('show'))
    },
  }
}
