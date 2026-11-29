// Chapter playthrough bot (P26): rail levels L1,2,3,4,6,7 play start→end (kills enemies in reach, skips Xưởng via back button),
// checks page errors, console errors, NaN positions, camera outside the room, no progress 10 s. Boss 1 uses its own bot; L8 and Vô tận are smoke-run.
// Usage: node scripts/playthrough.mjs [thap|cao|both] [levels e.g. 1,2,3]   (needs dist/: npm run build)
import { chromium } from 'playwright-core'
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
const tiers = process.argv[2] && process.argv[2] !== 'both' ? [process.argv[2]] : ['thap', 'cao']
const only = process.argv[3]?.split(',')
const exe = ['/opt/pw-browsers/chromium', process.env.CHROME_PATH].find(p => p && existsSync(p))
const srv = spawn('npx', ['vite', 'preview', '--port', '4180', '--strictPort'], { stdio: 'ignore', detached: true })
await new Promise(r => setTimeout(r, 6000))
const browser = await chromium.launch({ executablePath: exe, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] })
let bad = 0
const U = 'http://localhost:4180/'
async function open(url) {
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } }); const errs = []
  page.on('pageerror', e => errs.push('page: ' + e)); page.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()) })
  await page.goto(U + url); return { page, errs }
}
const report = (name, ok, extra, errs) => { if (!ok) bad++; console.log(name, ok ? 'ok' : 'FAIL', extra, errs.length ? 'ERR ' + [...new Set(errs)].slice(0, 4).join(' | ') : '') }
for (const tier of tiers) {
  for (const n of [1, 2, 3, 4, 6, 7]) {
    if (only && !only.includes(String(n))) continue
    const { page, errs } = await open(`?level=${n}&go=1&tier=${tier}&moKhoa`)
    await page.waitForFunction(() => window.__xelve && window.__xelve.state !== 'title', null, { timeout: 30000 })
    const r = await page.evaluate(async () => {
      const x = window.__xelve, t0 = performance.now(); let still = 0, maxStill = 0, at = '', last = x.rig.s, nan = 0, outside = 0, forge = 0
      while (performance.now() - t0 < 240000) {
        await new Promise(r => setTimeout(r, 100)); x.kill(3.5)
        const p = x.cam.position
        if (![p.x, p.y, p.z].every(Number.isFinite) || !Number.isFinite(x.rig.s)) nan++
        else if (Math.abs(p.x) > 8 || p.y < 0.2 || p.y > 4) outside++
        if (x.state === 'end') { document.querySelector('.f-top button.ib')?.click(); forge++ }
        if (x.state === 'door' || location.search.includes(`level=${x.lv.id + 1}`)) break
        const story = ['pick', 'wake', 'end'].includes(x.state)
        if (Math.abs(x.rig.s - last) < 0.01 && !story) { still += 0.1; if (still > maxStill) { maxStill = still; at = `${x.state}@${x.rig.s.toFixed(1)}` } } else still = 0
        last = x.rig.s
      }
      return { secs: +((performance.now() - t0) / 1000).toFixed(0), state: x.state, nan, outside, maxStill: +maxStill.toFixed(1), at, hp: x.hp }
    }).catch(e => ({ state: 'nav?' + e.message.slice(0, 40), nan: 0, outside: 0, maxStill: 0 }))
    const ok = ['door', 'nav?'].some(s => r.state.startsWith(s)) || r.state === 'door'
    report(`${tier} L${n}`, (r.state === 'door' || r.state.startsWith('nav')) && !r.nan && !r.outside && r.maxStill < 20 && !errs.length, JSON.stringify(r), errs)
    await page.close()
  }
  // boss 1 (bot) + smoke of L8 and Vô tận
  if (!only) {
    for (const [name, url, js] of [
      ['L5 boss1', `?boss&weapon=nhe&bot=parry&tier=${tier}`, async () => { const t0 = Date.now(); while (Date.now() - t0 < 300000 && !window.__boss.stats.won) await new Promise(r => setTimeout(r, 300)); return { won: window.__boss.stats.won, deaths: window.__boss.stats.deaths } }],
      ['L8 boss2', `?level=8&go=1&tier=${tier}&moKhoa`, async () => { await new Promise(r => setTimeout(r, 15000)); const s = window.__dong.stats; return { hp: s.hp, boss: s.bossHp, ok: Number.isFinite(s.hp) } }],
      ['Vô tận', `?endless&tier=${tier}`, async () => { await new Promise(r => setTimeout(r, 15000)); return { ok: true } }]]) {
      const { page, errs } = await open(url)
      const r = await page.evaluate(js).catch(e => ({ fail: e.message.slice(0, 60) }))
      report(`${tier} ${name}`, !r.fail && r.won !== false && !errs.length, JSON.stringify(r), errs); await page.close()
    }
  }
}
await browser.close(); try { process.kill(-srv.pid) } catch {}
process.exit(bad ? 1 : 0)
