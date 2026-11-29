// Chapter 1 runner: one scene for every rail level, driven by src/levels/ch1/Lx.ts data (levels.md).
// title (first launch only) → wake / fade-in → walk → encounters → pickups → level end (unlocks, Xưởng, next level).
import * as THREE from 'three'
import { QUALITY, Tier } from '../core/quality'
import { Renderer } from '../render/pipeline'
import { CameraRig, EYE } from '../camera/rig'
import { Rail } from '../camera/rail'
import { buildCorridor, HALF_W, HEIGHT, Z_END } from '../levels/corridor'
import { buildRoom } from '../levels/rooms'
import { level, CH1 } from '../levels/ch1'
import type { LevelData, Entrant } from '../levels/ch1/types'
import { entrantPoint, frontDist, PACE } from '../levels/entry'
import { StopRun, isSide } from '../levels/stops'
import { pickThreat, clampPitch, THREAT, ThreatIn } from '../camera/threat'
import { ENEMIES } from '../enemies/registry'
import type { Enemy } from '../enemies/base'
import { FX } from '../render/fx'
import { Weapon } from '../combat/weapon'
import { equippedDesign } from '../weapon/store'
import { PROFILES } from '../combat/profiles'
import { FEEL } from '../combat/feel'
import { sweep, spreadBurn } from '../combat/sweep'
import { BladeContact, hardOf } from '../combat/contact'
import { Bus } from '../combat/bus'
import { Motes } from '../combat/motes'
import { PlayerHP, MAX_HP } from '../combat/player'
import { Audio } from '../audio/engine'
import { UI } from '../ui/ui'
import { clamp, lerp, smooth } from '../camera/springs'
import { Time } from '../core/time'
import { startLoop } from '../core/loop'
import { bindFinger } from '../core/input'
import { settings, onSettings } from '../core/settings'
import { save, persist } from '../core/save'
import { wipe } from '../ui/wipe'
import { doorFlood, doorGrid } from '../ui/doorfx'
import { addExitDoor } from '../levels/exitDoor'
import { DOOR_SEQ, doorPhase } from '../levels/doorSeq'
import { Defense, DEFENSE, canBlockWith } from '../combat/defense'
import { CombatPad } from '../ui/combatPad'
import { completeLevel, pickupName, MATERIAL_GIVE } from '../story/progress'
import { pickupMesh } from '../story/pickups'
import { Forge } from '../forge/forge'
import { BLUEPRINTS } from '../weapon/blueprints/registry'
import { khoiSize } from '../weapon/economy'
import { el } from '../ui/dom'
import { Tutorial } from '../ui/tutorial'
import { TUTORIAL } from '../ui/tutorialLogic'
import { t } from '../i18n'

type State = 'title' | 'wake' | 'walk' | 'fight' | 'clear' | 'pick' | 'door' | 'end'

export function startChapter(canvas: HTMLCanvasElement, renderer: Renderer, ui: UI, audio: Audio, startTier: Tier, lv: LevelData, skipTitle: boolean) {
let tier: Tier = startTier
const scene = new THREE.Scene()
const rig = new CameraRig(innerWidth / innerHeight)
scene.add(rig.cam); rig.rail = Rail.straight(lv.length + 4)
const world = lv.room === 'corridor' ? buildCorridor(scene) : buildRoom(scene, lv.room)
const bounds = lv.room === 'corridor' ? { halfW: HALF_W, height: HEIGHT } : world as { halfW: number; height: number }
const exitDoor = addExitDoor(scene, lv.room, (world as any).zEnd ?? Z_END)
let doorT = 0, doorFlooded: HTMLElement | null = null, doorGoing = false, doorHold = 0
const doodle = (world as any).doodle as THREE.Vector3 | undefined
const fx = new FX(scene, bounds.halfW, bounds.height)
const weapon = new Weapon(rig.cam)
const blade = new BladeContact(weapon, fx.withSparks(rig.cam), () => { audio.play('hit.metal'); time.freeze(0.03) }) // P16: khien's sign stops the blade
const time = new Time()
rig.onStep = () => audio.step()

let state: State = 'title'
const php = new PlayerHP(), bus = new Bus()
let hp = MAX_HP
let stopIdx = 0, pickIdx = 0, enemies: Enemy[] = []
let desat = 0, vigT = 0, clearT = 0, deadT = 0, impactQ = 0, lastImpact = -9, pickT = 0, hold: THREE.Object3D | null = null
const prevQ = new THREE.Quaternion()
const player = new THREE.Vector3()
const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3(), tmpC = new THREE.Vector3()

function applyTier(t: Tier) { tier = t; renderer.resize(t); fx.maxParticles = QUALITY[t].particles; fx.maxDecals = QUALITY[t].decals }
applyTier(tier)
const applySettings = () => {
  const st = settings()
  if (st.tier && st.tier !== tier) applyTier(st.tier)
  audio.setMuted(!st.sound); audio.setLevel(1); audio.setMusic(st.music); rig.reduceMotion = !!st.reduceShake
}
onSettings(applySettings); applySettings()
addEventListener('resize', () => { rig.cam.aspect = innerWidth / innerHeight; rig.cam.updateProjectionMatrix(); applyTier(tier) })
ui.onRestart = () => { wipe(1, () => location.reload()) }
ui.onClick = () => audio.ui()

function begin() {
  audio.unlock(); audio.ui(); audio.music.play('slice'); ui.hud(true); padContext(true)
  if (lv.id === 1) { rig.startWake(); state = 'wake' } else { ui.setLid(0); state = 'walk' }
}
bindFinger(canvas, weapon.finger, (d) => { weapon.touching = d })

const def = new Defense()
const pad = new CombatPad({
  block: (d) => { if (d) { if (alive().some(e => e.state === 'windup')) tut.did('block'); def.press(time.now); if (def.guarding) audio.play('guard.up') } else def.release(); weapon.guarding = def.guarding },
  dodge: () => {}, leap: () => {},
})
ui.root.append(pad.root, pad.luc)
let padOn = false
const tut = new Tutorial(ui.root)
const padContext = (on: boolean) => {
  padOn = on; def.canBlock = on && canBlockWith(weapon.profile.cls, false)
  if (!def.canBlock) { def.release(); weapon.guarding = false }
  pad.set({ block: def.canBlock, dodge: false, leap: false, luc: on && weapon.profile.charged })
}

if (skipTitle) { ui.hideTitle(); ui.setLid(0); addEventListener('pointerdown', () => audio.unlock(), { once: true }); begin() }
else {
  ui.setLid(1)
  ui.title.onclick = () => {
    if (!ui.ready) return
    document.documentElement.requestFullscreen?.().catch(() => {})
    ;(screen.orientation as any)?.lock?.('landscape')?.catch?.(() => {})
    ui.hideTitle(); begin()
  }
}

// ---- encounters
const wire = (e: Enemy) => { e.onSound = (n) => audio.play(n); e.onSpawn = (k) => { wire(k); enemies.push(k) } }
// stop scripts (levels/stops.ts): the runner says WHAT may spawn now, entrantPoint says WHERE; left/right/back get a cue first
interface Cue { en: Entrant; i: number; t: number; look: THREE.Vector3; stepped: number }
let cues: Cue[] = [], cur: StopRun | null = null, curIdx = 0, relI = 0, runCfg: { to: number; speed: number } | null = null
const zEnd = (world as any).zEnd ?? Z_END
function startStop(idx: number) { curIdx = idx; cur = new StopRun(lv.stops[idx]); relI = 0; runCfg = lv.stops[idx].run ?? null }
function place(en: Entrant, i: number) {
  const pl = entrantPoint(en.from, i, player.z, world.doors, zEnd)
  const b = ENEMIES[en.type](scene, pl.p); b.slotX = [0, -0.45, 0.45][i % 3]; b.behind = pl.behind
  if (en.from === 'front') b.root.position.z = Math.max(player.z - frontDist(b.def.speed), zEnd + 1.5) // arrives ≈ 2.5 s after it shows, not 8
  wire(b); audio.play('bong.appear'); enemies.push(b)
}
function release(en: Entrant) {
  const i = relI++
  if (!isSide(en.from)) { place(en, i); return }
  const pl = entrantPoint(en.from, i, player.z, world.doors, zEnd)
  audio.step(); cues.push({ en, i, t: 0.6, look: pl.look.setY(EYE), stepped: 0 })
}
function stepCues(dt: number) {
  for (const q of cues) {
    q.t -= dt
    if (q.stepped === 0 && q.t < 0.35) { q.stepped = 1; audio.step() }
    if (q.t <= 0) place(q.en, q.i)
  }
  cues = cues.filter(q => q.t > 0)
}
const alive = () => enemies.filter(e => e.alive)
const active = () => alive().length + cues.length + (cur ? cur.remaining : 0)
function clearEnemies() { enemies.forEach(e => e.alive && scene.remove(e.root)); enemies = []; cues = [] }
function impactFrame() { if (time.real - lastImpact < 0.4) return; lastImpact = time.real; impactQ = 2 }

{ const w = new URLSearchParams(location.search).get('weapon'); if (w && PROFILES[w]) weapon.setProfile(PROFILES[w]); else { const d = equippedDesign(); if (d) weapon.setDesign(d) } }
const motes = new Motes(scene, weapon.pivot, () => { const m = save().materials; m.mau = (m.mau ?? 0) + 1; bus.emit('mote', { n: 1 }) }) // Màu from blood; persisted at checkpoints / level end
bus.on('mote', () => weapon.spring.v.y += 0.25)
bus.on('hurt', (e) => { rig.hitTaken(e.side); audio.playerHurt() })
bus.on('hit', (e) => {
  if (!e.blocked) { tut.did('swipe'); if (e.speed >= TUTORIAL.fastSpeed) tut.did('fast'); if (e.head) tut.did('head') }
  if (e.blocked) { audio.play('hit.metal'); rig.addTrauma(0.1); time.freeze(0.04); return }
  audio.hit(e.dmg / 10, e.head); rig.addTrauma(e.killed ? 0.35 : 0.18)
  rig.slashKick(weapon.slashDir.x, weapon.slashDir.y, e.killed ? 1 : 0.7)
  time.freeze(e.killed || e.head ? 0.09 : 0.07)
  if (e.killed) { audio.kill(); impactFrame(); motes.burst(e.at, 6) } else if (e.head && e.speed > 5) impactFrame()
  if (e.killed && active() === 0) { time.slowmo(PACE.clearSlow); audio.slowIn() }
})

function onPlayerStruck(e: Enemy) {
  if (php.dead) return
  const r = def.resolve({ dmg: 1, dodge: null, blockable: true }, time.now)
  if (r.answer === 'parry') {
    time.freeze(DEFENSE.parryHitstop); impactQ = 2; audio.play('parry', 1.2); pad.pulse('block'); rig.addTrauma(0.3)
    time.slowmo(DEFENSE.parrySlow, DEFENSE.parrySlowScale); e.status.apply('choang', DEFENSE.parryStun); weapon.charge = 1
    e.vel.set(0, 0, -2.4); return
  }
  if (r.answer === 'block') { audio.play('block'); time.freeze(0.06); weapon.spend(); rig.addTrauma(0.2); if (!r.dmg) return }
  const dead = php.hit(r.dmg); hp = php.hp; ui.setHP(hp); vigT = 1
  bus.emit('hurt', { side: clamp(e.root.position.x - player.x, -1, 1) || 1, dead })
  if (dead) deadT = 1.6
}

// ---- pickups: stop, look, show the object 2 s in front of the eyes, then it is yours
const objPos = (o: string) => (world as any).objects?.[o] as THREE.Vector3 | undefined
function startPick() {
  const p = lv.pickups[pickIdx]; state = 'pick'; pickT = 0; rig.targetSpeed = 0
  const m = pickupMesh(p.gives); m.position.set(0, -0.08, -0.5); rig.cam.add(m); hold = m
  const cap = el('div', 'pickcap', `${t('drop.got')}: ${pickupName(p.gives)}`); ui.root.append(cap)
  requestAnimationFrame(() => cap.classList.add('show')); setTimeout(() => { cap.classList.remove('show'); setTimeout(() => cap.remove(), 300) }, 2100)
  audio.play('pickup')
}
function endPick() {
  const p = lv.pickups[pickIdx++]
  if (hold) { rig.cam.remove(hold); hold = null }
  if (MATERIAL_GIVE[p.gives]) { const m = save().materials; m[p.gives] = (m[p.gives] ?? 0) + MATERIAL_GIVE[p.gives] }
  persist(); state = 'walk'
}

// ---- level end
function finishLevel() {
  state = 'end'; padContext(false); completeLevel(save(), lv); persist()
  const next = level(lv.id + 1)
  const go = () => { if (next) startDoor(next.id); else ui.showCard(true) }
  if (!lv.forge) { go(); return }
  const f = new Forge({ khoiSize: khoiSize(save()), unlocked: Object.keys(BLUEPRINTS).filter(k => save().unlocked.includes(k)), onBack: () => { f.root.remove(); go() }, onSound: (n, p) => audio.play(n, p) })
  tut.show('forge'); setTimeout(() => { tut.did('forge'); tut.hide(); ui.root.appendChild(f.root) }, 1400)
}

/** P25: walk to the door, glance at the handle, push, white floods, grid draws, next level loads (hold = skip) */
function startDoor(nextId: number) {
  state = 'door'; doorT = 0; doorFlooded = null; doorGoing = false; padContext(false)
  const leave = () => {
    if (doorGoing) return; doorGoing = true
    const fl = doorFlooded ?? doorFlood(1)
    doorGrid(fl, (done) => { location.href = `${location.pathname}?level=${nextId}&go=1`; done() }, () => audio.play('pen.scratch'))
  }
  doorLeave = leave
}
let doorLeave: (() => void) | null = null
addEventListener('pointerdown', () => { doorHold = performance.now() })
addEventListener('pointerup', () => { doorHold = 0 })
function doorStep(realDt: number) {
  const atEnd = rig.s >= rig.rail.length - 0.05
  rig.targetSpeed = atEnd ? 0 : lv.speed
  if (!atEnd) return
  const t0 = doorT; doorT += realDt
  const ph = doorPhase(doorT)
  if (t0 < DOOR_SEQ.push && doorT >= DOOR_SEQ.push) { audio.play('door.latch'); audio.play('door.creak') }
  exitDoor.open(ph.open)
  if (!doorFlooded && doorT >= DOOR_SEQ.flood) doorFlooded = doorFlood((DOOR_SEQ.grid - DOOR_SEQ.flood) * 1000)
  if (doorT >= DOOR_SEQ.grid || (doorHold && performance.now() - doorHold > 500)) doorLeave?.()
}

function lookAt() {
  const w = rig.lookWant
  w.set(0, EYE, -rig.s - 10)
  if (state === 'walk' || state === 'wake') {
    if (doodle) { const g = smooth((rig.s - 2.2) / 0.6) * (1 - smooth((rig.s - 3.4) / 0.6)); if (g > 0) w.lerp(tmpA.copy(doodle), g) }
    const p = lv.pickups[pickIdx], o = p && objPos(p.object)
    if (o) { const g = smooth((rig.s - (p.atS - 3)) / 1.2); if (g > 0) w.lerp(tmpC.copy(o), g * 0.8) }
  } else if (state === 'pick') { const o = objPos(lv.pickups[pickIdx].object); if (o) w.lerp(tmpC.copy(o), 0.7) }
  if (state === 'door') { const g = smooth((doorT - 0.1) / 0.4); if (g > 0) w.lerp(tmpC.copy(exitDoor.handle), g * 0.9) }
  if (alive().length) fightLook(w)
  if (cues.length && !alive().some(e => e.state === 'windup' || e.state === 'lunge')) w.copy(cues[0].look) // P28: the head turns to the sound
}
// threat look (camera/threat.ts): highest score wins; switching to a closer threat snaps the look spring to 90 ms
let lookAtE: Enemy | null = null
let lookSince = 0
const tin: ThreatIn[] = []
function fightLook(w: THREE.Vector3) {
  const list = alive(), eye = rig.cam.position
  while (tin.length < list.length) tin.push({ pos: new THREE.Vector3(), aim: new THREE.Vector3(), attacking: false, onScreen: true })
  list.forEach((e, i) => {
    const t = tin[i]; t.pos.copy(e.root.position); t.aim.copy(e.head.getWorldPosition(tmpB))
    t.attacking = e.state === 'windup' || e.state === 'lunge'
    tmpB.copy(t.aim).project(rig.cam); t.onScreen = Math.abs(tmpB.x) < 1 && Math.abs(tmpB.y) < 1 && tmpB.z < 1
  })
  const ti = tin.slice(0, list.length), cur = lookAtE ? list.indexOf(lookAtE) : -1
  const k = pickThreat(ti, eye, cur, performance.now() / 1000 - lookSince), e = list[k]
  if (e !== lookAtE) {
    if (lookAtE && cur >= 0 && ti[k].pos.distanceTo(eye) < ti[cur].pos.distanceTo(eye)) rig.snapLook(THREAT.fastMs, THREAT.holdS)
    lookAtE = e; lookSince = performance.now() / 1000
  }
  w.copy(ti[k].aim); w.y -= 0.15 // chest-high so a lunging body stays in frame with the pitch bias
  clampPitch(eye, w)
}

// tutorial: one prompt at a time, first time the mechanic is in play (swipe → fast → head, then Lực, Đỡ)
let wasFull = false
function offerTutorial() {
  const near = alive().length > 0 && state !== 'title' && deadT <= 0
  if (!near) { if (tut.shown && tut.shown !== 'forge') tut.hide(); return }
  const full = weapon.charge >= 1; if (full && !wasFull && tut.shown === 'luc') tut.did('luc'); wasFull = full
  if (def.canBlock && alive().some(e => e.state === 'windup') && tut.show('block')) return
  if (tut.show('swipe')) return
  if (tut.show('fast')) return
  if (tut.show('head')) return
  if (weapon.profile.charged && padOn) tut.show('luc')
}

function step(realDt: number) {
  const dt = time.tick(realDt, () => audio.slowOut())
  const scale = time.scale, now = time.now
  player.set(0, 0, -rig.s)
  ;(world as any).tick?.(time.real)

  if (state === 'wake' && rig.wakeT < 0 && rig.eyelid === 0) state = 'walk'
  if (state === 'walk') {
    const st = lv.stops[stopIdx], pk = lv.pickups[pickIdx]
    rig.targetSpeed = cur && runCfg ? runCfg.speed : lv.speed
    if (cur && runCfg && rig.s >= runCfg.to) { state = 'fight'; runCfg = null } // run segment over: finish what is still alive standing still
    else if (!cur && st && !st.run && rig.s >= st.atS - 0.5) { rig.targetSpeed = 0; state = 'fight'; startStop(stopIdx++) }
    else if (!cur && st?.run && rig.s >= st.atS) startStop(stopIdx++)
    else if (cur) { /* a run segment is on: no pickups or level end */ }
    else if (pk && rig.s >= pk.atS && !st) startPick()
    else if (pk && rig.s >= pk.atS && st && st.atS > pk.atS) startPick()
    else if (!st && !pk && rig.s >= lv.length - 0.5) { rig.targetSpeed = 0; if (rig.speed < 0.05) finishLevel() }
  } else if (state === 'door') doorStep(realDt)
  else if (state === 'fight' || state === 'clear') rig.targetSpeed = 0
  else if (state === 'pick') rig.targetSpeed = Math.min(PACE.pickWalk, lv.speed)
  if (cur && (state === 'fight' || runCfg) && deadT <= 0) for (const en of cur.step(dt, alive().length + cues.length)) release(en)
  if (cur && cur.clear(alive().length + cues.length)) { if (state === 'fight') { state = 'clear'; clearT = PACE.clear } cur = null; runCfg = null }
  rig.fight = active() > 0 || state === 'fight'
  if (state === 'pick') { pickT += realDt; if (hold) hold.rotation.y += realDt * 1.2; if (pickT > 2.4) endPick() }
  if (state === 'clear' && (clearT -= realDt) <= 0) state = 'walk'
  if (deadT > 0) {
    deadT -= realDt
    if (deadT <= 0) { clearEnemies(); php.reset(); hp = php.hp; ui.setHP(hp); startStop(curIdx); state = 'fight' }
  }

  { const low = rig.cam.getWorldDirection(tmpA).y < -0.3 && alive().some(e => e.atFeet); weapon.aim.yMin = low ? FEEL.range.yFeet : FEEL.range.yMin }
  if (php.update(dt, alive().length > 0)) { hp = php.hp; ui.setHP(hp) }
  stepCues(dt)
  offerTutorial()
  motes.update(realDt)
  lookAt()
  rig.update(dt, realDt)
  weapon.update(time.hitstop > 0 ? 0 : realDt, now)
  for (const e of enemies) e.update(dt, player, onPlayerStruck)
  if (deadT <= 0) { sweep(weapon, enemies, fx, bus); spreadBurn(enemies) }
  blade.step(hardOf(enemies))
  audio.swing(weapon.touching ? weapon.tipSpeed : 0, scale)
  if (weapon.tipSpeed > 3 && weapon.touching && dt > 0) fx.smearPush(weapon.inner, weapon.tip, now)
  fx.update(dt, now)
}

function render(_a: number, realDt: number) {
  const q = QUALITY[tier], realClock = time.real
  vigT = Math.max(0, vigT - 1.5 * realDt)
  const low = hp <= 2 && hp > 0 ? 0.35 + 0.15 * Math.sin(realClock * 5) : 0
  renderer.vig = Math.max(vigT, low, deadT > 0 ? 1 : 0)
  const wantDesat = deadT > 0 ? 1 : time.slow > 0 ? 0.85 : 0
  desat = lerp(desat, wantDesat, 1 - Math.exp(-12 * realDt)); renderer.desat = desat
  const ang = rig.cam.quaternion.angleTo(prevQ); prevQ.copy(rig.cam.quaternion)
  renderer.ghost = q.ghost ? clamp((ang / Math.max(realDt, 1e-3) - 1.5) / 8, 0, 0.45) : 0
  renderer.blur.set(clamp((ang / Math.max(realDt, 1e-3) - 1.5) / 8, 0, 0.45) * 0.06, 0)
  renderer.mode = impactQ > 0 ? impactQ-- : 0
  if (padOn) pad.setLuc(weapon.charge)
  if (state !== 'title') ui.setLid(lv.id === 1 ? rig.eyelid : 0)
  renderer.render(scene, rig.cam)
}
startLoop({ step: (h) => step(h), render, fpsCap: () => QUALITY[tier].fps });
(window as any).__xelve = { weapon, get state() { return state }, get hp() { return hp }, rig, lv, enemies: () => enemies, skip: (s: number) => { rig.s = s }, levels: CH1.length,
  /** test: spawn an enemy already walking, dx/dz from the player */
  spawn: (type: string, dx: number, dz: number) => { const e = ENEMIES[type](scene, new THREE.Vector3(dx, 0, player.z + dz)); e.state = 'approach'; wire(e); enemies.push(e); return e }, cam: rig.cam,
  /** test bot: kill every enemy within r metres */
  kill: (r = 99) => { for (const e of alive()) if (e.root.position.distanceTo(player) < r) { const at = e.root.position.clone().setY(1.4), d = new THREE.Vector3(0, 0, -1); const killed = e.takeHit(e.hp + 1, at, d, fx, true); bus.emit('hit', { dmg: 30, head: true, killed, at, dir: d, speed: 6, lastOfWave: false, blood: e.blood }) } } }
}
