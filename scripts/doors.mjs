// Exit-door check (P25): for every rail level, jump to the end, wait for the door sequence and the page change to the next level.
// Usage: node scripts/doors.mjs [shotPath]  (needs dist/: npm run build)
import { chromium } from 'playwright-core'
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
const shot = process.argv[2]
const exe = ['/opt/pw-browsers/chromium', process.env.CHROME_PATH].find(p => p && existsSync(p))
const srv = spawn('npx', ['vite', 'preview', '--port', '4179', '--strictPort'], { stdio: 'ignore', detached: true })
await new Promise(r => setTimeout(r, 2500))
const browser = await chromium.launch({ executablePath: exe, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] })
let bad = 0
for (const n of [1, 2, 3, 4, 6, 7]) {
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } }); const errs = []; page.on('pageerror', e => errs.push(String(e)))
  await page.goto(`http://localhost:4179/?level=${n}&go=1&tier=thap`)
  await page.waitForFunction(() => window.__xelve && window.__xelve.state !== 'title', null, { timeout: 20000 })
  await page.evaluate(() => { const x = window.__xelve; x.skip(x.lv.length - 0.7); x.kill(99) })
  let log = []
  const t0 = Date.now(); let shotDone = false
  try {
    while (!page.url().includes(`level=${n + 1}`) && Date.now() - t0 < 60000) {
      const st = await page.evaluate(() => window.__xelve?.state).catch(() => 'nav')
      if (st !== log.at(-1)) log.push(st)
      if (shot && n === 1 && !shotDone && await page.locator('.doorfx canvas').count() && await page.evaluate(() => { const c = document.querySelector('.doorfx.solid'); return !!c })) { await page.waitForTimeout(250); await page.screenshot({ path: shot }); shotDone = true }
      if (st === 'end') await page.evaluate(() => document.querySelector('.f-top button.ib')?.click()).catch(() => {})
      await page.waitForTimeout(60); await page.evaluate(() => window.__xelve?.kill(99)).catch(() => {})
    }
  } catch (e) { errs.push(String(e)) }
  const ok = page.url().includes(`level=${n + 1}`) && !errs.length
  if (!ok) bad++
  console.log(`L${n}`, ok ? 'ok' : 'FAIL', log.join('>'), ((Date.now() - t0) / 1000).toFixed(1) + 's', errs.join(' | '))
  await page.close()
}
await browser.close(); try { process.kill(-srv.pid) } catch {}
process.exit(bad ? 1 : 0)
