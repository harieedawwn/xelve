// Boss 1 check (P24): headless bot fights Người gác with a light weapon, ?bot=ne (Né only) and ?bot=parry (Phản đòn).
// Logs win, time, deaths, answers and the longest idle per phase; screenshots each phase to shots/boss1-p<n>.png.
// Usage: node scripts/boss1.mjs [ne|parry ...]   (needs dist/: npm run build)
import { chromium } from 'playwright-core'
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync } from 'node:fs'
const modes = process.argv.slice(2).length ? process.argv.slice(2) : ['ne', 'parry']
const exe = ['/opt/pw-browsers/chromium', process.env.CHROME_PATH].find(p => p && existsSync(p))
const srv = spawn('npx', ['vite', 'preview', '--port', '4179', '--strictPort'], { stdio: 'ignore', detached: true })
await new Promise(r => setTimeout(r, 2500))
mkdirSync('shots', { recursive: true })
const browser = await chromium.launch({ executablePath: exe, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] })
let fail = 0
for (const mode of modes) {
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } })
  const errs = []; page.on('pageerror', e => errs.push(String(e)))
  await page.goto(`http://localhost:4179/?boss&weapon=nhe&bot=${mode}&tier=thap`)
  await page.waitForFunction(() => window.__boss, null, { timeout: 20000 })
  const shot = new Set(), t0 = Date.now()
  if (mode === 'ne') { await page.waitForTimeout(600); await page.screenshot({ path: 'shots/boss1-full.png' }) }
  let s
  while (Date.now() - t0 < 360000) {
    await page.waitForTimeout(250)
    s = await page.evaluate(() => window.__boss.stats)
    if (mode === 'ne' && s.flying && !shot.has('throw')) { shot.add('throw'); await page.screenshot({ path: 'shots/boss1-throw.png' }) }
    if (mode === 'ne' && !shot.has(s.phase) && s.state === 'attack') { shot.add(s.phase); await page.screenshot({ path: `shots/boss1-p${s.phase}.png` }) }
    if (s.won) break
  }
  const ok = s.won && s.maxIdle[0] < 1.2 && s.maxIdle[1] < 1.2 && !errs.length
  if (!ok) fail++
  console.log(mode, ok ? 'OK' : 'FAIL', JSON.stringify({ won: s.won, secs: +s.secs.toFixed(1), deaths: s.deaths, parry: s.parry, dodge: s.dodge, block: s.block, hit: s.hit, broke: s.broke, maxIdle: s.maxIdle.map(x => +x.toFixed(2)), phases: s.phases }), errs.length ? 'ERRORS ' + errs.join(' | ') : '')
  await page.close()
}
// teaching pause (P29): no bot — the first attack must freeze the game with a prompt; pressing the pulsed button resumes it
{
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } }), errs = []; page.on('pageerror', e => errs.push(String(e)))
  await page.goto('http://localhost:4179/?boss&weapon=nhe&tier=thap')
  await page.waitForFunction(() => window.__boss, null, { timeout: 20000 })
  await page.waitForFunction(() => window.__boss.stats.teaching, null, { timeout: 60000 })
  await page.waitForTimeout(300); await page.screenshot({ path: 'shots/boss1-teach.png' })
  const before = await page.evaluate(() => ({ scale: window.__boss.time.scale, prompt: document.querySelector('.tut')?.textContent, hint: document.querySelectorAll('.pb.hint').length }))
  await page.locator('.pb.hint').first().dispatchEvent('pointerdown', { pointerId: 1, bubbles: true })
  await page.waitForTimeout(400)
  const after = await page.evaluate(() => ({ teaching: window.__boss.stats.teaching, scale: window.__boss.time.scale }))
  const ok = before.scale < 0.1 && before.hint > 0 && !after.teaching && !errs.length
  if (!ok) fail++
  console.log('teach', ok ? 'OK' : 'FAIL', JSON.stringify({ before, after }), errs.join(' | '))
  await page.close()
}
await browser.close(); process.kill(-srv.pid)
process.exit(fail ? 1 : 0)
