// L5 boss room — Người gác v2 (combat.md#6). Dev route: ?boss (&weapon=nhe|vua|nang, &bot=ne|parry headless bot).
// Wires the duel answers (Đỡ / Phản đòn / Né), the teaching pause, strafing, the thrown piece + edge bar, phases with a checkpoint, the boss bar, drops.
import * as THREE from 'three'
import { Renderer } from '../render/pipeline'
import { FX } from '../render/fx'
import { buildLobby, LOBBY } from '../levels/lobby'
import { Weapon } from '../combat/weapon'
import { PROFILES } from '../combat/profiles'
import { PlayerHP } from '../combat/player'
import { equippedDesign } from '../weapon/store'
import { sweep } from '../combat/sweep'
import { Bus } from '../combat/bus'
import { damage } from '../combat/damage'
import { Defense, DEFENSE, canBlockWith, type Side } from '../combat/defense'
import { capTurn, THREAT } from '../camera/threat'
import { Audio } from '../audio/engine'
import { NguoiGac, DATA } from '../bosses/nguoigac'
import { GacBot, type BotMode } from '../bosses/gacBot'
import { CombatPad } from '../ui/combatPad'
import { lessonFor, answers, type Lesson } from '../bosses/gacTeach'
import { startLoop } from '../core/loop'
import { bindFinger } from '../core/input'
import { Time } from '../core/time'
import { lerp, clamp } from '../camera/springs'
import { save, persist } from '../core/save'
import { grant } from '../story/drops'
import { completeLevel } from '../story/progress'
import { level } from '../levels/ch1'
import { doorFlood, doorGrid } from '../ui/doorfx'
import { el } from '../ui/dom'
import { Tutorial } from '../ui/tutorial'
import { t } from '../i18n'

export function startBoss1(canvas: HTMLCanvasElement, renderer: Renderer, audio: Audio) {
  renderer.resize('tb')
  const q = new URLSearchParams(location.search)
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.05, 50)
  cam.position.set(0, 1.5, 0); scene.add(cam)
  buildLobby(scene)
  const fx = new FX(scene, LOBBY.halfW, LOBBY.height); fx.withSparks(cam)
  const weapon = new Weapon(cam), bus = new Bus(), time = new Time(), def = new Defense(), php = new PlayerHP()
  const player = new THREE.Vector3(0, 0, 0), look = new THREE.Vector3(0, 1.6, -3), want = new THREE.Vector3()
  const boss = new NguoiGac(scene, fx, Number(q.get('seed') ?? 7)), brain = boss.brain
  boss.onSound = (n, p) => audio.play(n, p)
  let hp = php.hp, impactQ = 0, vig = 0, desat = 0, camX = 0, camXV = 0, dodgeT = 0, dodgeSide: Side = 1, kick = 0, won = false
  const stats = { parry: 0, dodge: 0, block: 0, hit: 0, broke: 0, deaths: 0, phases: [1] as number[], won: false, gained: [] as string[], secs: 0 }

  // UI: boss bar (name + fill), caption, hp pips
  const ui = document.getElementById('ui')!
  const bossbar = el('div', 'bossbar'), fill = el('div', 'fill'), track = el('div', 'track'), ticks = el('div', 'ticks')
  for (const f of DATA.phaseAt) { const i = el('i'); i.style.left = `${f * 100}%`; ticks.append(i) }
  track.append(fill, ticks); bossbar.append(el('b', '', t('boss.nguoigac')), track)
  const caption = el('div', 'caption'), pips = el('div', 'hp')
  for (let i = 0; i < 6; i++) pips.append(el('i'))
  const edgeL = el('div', 'edge l'), edgeR = el('div', 'edge r')
  ui.append(bossbar, caption, pips, edgeL, edgeR)
  const say = (key: Parameters<typeof t>[0], secs: number) => { caption.textContent = t(key); caption.classList.add('show'); setTimeout(() => caption.classList.remove('show'), secs * 1000) }
  const setPips = () => pips.querySelectorAll('i').forEach((e, i) => e.classList.toggle('off', i >= hp))

  const tut = new Tutorial(ui)
  // teaching pause: the first time each attack appears the game stands still (0.05×) until the right button is pressed (or 6 s)
  let lesson: Lesson | null = null
  const endLesson = (refreshTap = false) => {
    if (!lesson) return
    lesson = null; time.slow = 0; audio.slowOut(); tut.hide(); pad.hint([]); if (refreshTap) def.refreshTap(time.now)
  }
  const act = {
    block: (d: boolean) => { if (d) { if (brain.state === 'attack') tut.did('block'); def.press(time.now); if (def.guarding) audio.play('guard.up'); if (lesson && answers(lesson, { block: true })) endLesson(true) } else def.release(); weapon.guarding = def.guarding },
    dodge: (side: Side) => { tut.did('dodge'); const l = lesson; if (def.dodge(side, time.now)) { dodgeT = DEFENSE.dodgeTime; dodgeSide = side; audio.play('dodge') } if (l && answers(l, { dodge: side })) endLesson() },
  }
  let strafeDir: -1 | 0 | 1 = 0, strafeSeen = false
  const pad = new CombatPad({ block: act.block, dodge: act.dodge, leap: () => {}, hold: (s) => { strafeDir = s; if (s) tut.did('strafe') } })
  ui.append(pad.root, pad.luc)
  const w = q.get('weapon')
  if (w && PROFILES[w]) weapon.setProfile(PROFILES[w]); else { const d = equippedDesign(); if (d) weapon.setDesign(d); else weapon.setProfile(PROFILES.vua) }
  // Đỡ and ‹ › are always on screen in this fight (a light weapon's Đỡ lets 1 chip through)
  def.canBlock = canBlockWith(weapon.profile.cls, true); def.canDodge = true; def.light = weapon.profile.cls === 'nhe'
  pad.set({ block: true, dodge: true, leap: false, luc: weapon.profile.charged })
  bindFinger(canvas, weapon.finger, (d) => { weapon.touching = d; if (d && lesson && answers(lesson, { slash: true })) endLesson() })
  addEventListener('pointerdown', () => audio.unlock(), { once: true })
  audio.setSpace('hall')

  bus.on('hit', (e) => {
    if (e.blocked) { time.freeze(0.04); return }
    audio.hit(e.dmg / 10, e.head); time.freeze(e.killed ? 0.25 : 0.07); kick = 0.4
  })
  const flash = (side: -1 | 1 | 0) => { edgeL.classList.toggle('on', side < 0); edgeR.classList.toggle('on', side > 0) }
  boss.piece.onBreak = () => { flash(0); endLesson(); brain.throwBroken(); stats.broke++; audio.play('hit.heavy', 0.7); time.freeze(0.09); impactQ = 2 }
  const win = () => {
    won = true; stats.won = true
    time.slowmo(0.8, 0.25)
    stats.gained = grant(save(), 'nguoigac'); completeLevel(save(), level(5)!); persist()
    if (q.has('level')) setTimeout(() => doorGrid(doorFlood(900), (done) => { location.href = `${location.pathname}?level=6&go=1`; done() }, () => audio.play('pen.scratch')), 7000)
  }
  boss.onEvent = (ev) => {
    if (ev.e === 'dead') { flash(0); endLesson(); return win() }
    if (ev.e === 'phase') {
      flash(0); endLesson()
      stats.phases.push(ev.n); audio.play('duel.telegraph', 1.5); kick = 1.2; impactQ = 3; time.freeze(ev.n === 2 ? 0.22 : 0.14)
      return
    }
    if (ev.e === 'strike' && ev.m.id === 'nem') { flash(brain.throwSide); time.slowmo(DATA.throw.slow, DATA.throw.slowScale); audio.slowIn(); return }
    if (ev.e === 'teach') { lesson = lessonFor(ev.m); time.slowmo(DATA.teachMax, DATA.teachScale); audio.slowIn(); tut.say(lesson.pulse.length === 1 && lesson.pulse[0] === 'block' ? 'block' : 'dodge', lesson.key); pad.hint(lesson.pulse); return }
    if (ev.e === 'slow') { if (ev.m.id !== 'nem') { time.slowmo(DEFENSE.duelSlowReal, DEFENSE.duelSlowScale); audio.slowIn() } return }
    if (ev.e !== 'impact') return
    flash(0); endLesson()
    if (ev.m.id === 'dat') kick = 1
    const r = def.resolve(ev.m, time.now); stats[r.answer]++
    time.slow = Math.min(time.slow, 0.08)
    brain.answered(r.answer)
    if (r.answer === 'parry') { time.freeze(DEFENSE.parryHitstop); impactQ = 3; audio.play('parry', 1.2); pad.pulse('block'); time.slowmo(DEFENSE.parrySlow, DEFENSE.parrySlowScale); weapon.charge = 1; kick = 1 }
    else if (r.answer === 'block') { audio.play('block'); time.freeze(0.06); weapon.spend(); kick = 0.6 }
    else if (r.answer === 'dodge') audio.play('duel.whoosh')
    if (r.dmg > 0) {
      const dead = php.hit(r.dmg); hp = php.hp; setPips(); audio.playerHurt(); vig = 1; kick = 1.2
      if (dead) { stats.deaths++; php.reset(); hp = php.hp; setPips(); def.reset(); brain.checkpoint(); impactQ = 2 } // checkpoint: restart this phase
    }
  }
  addEventListener('resize', () => { cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); renderer.resize('tb') })

  // headless bot (P24 check): ?bot=ne | ?bot=parry
  const botMode = q.get('bot') as BotMode | null, bot = botMode ? new GacBot(botMode) : null
  const botStep = () => {
    if (!bot || won) return
    if (lesson) endLesson(true) // bots do not read prompts
    const o = bot.step(brain, time.now)
    if (o.dodge) act.dodge(o.dodge)
    if (o.press) act.block(true)
    if (o.release) act.block(false)
    if (o.breakThrow && boss.piece.alive) boss.piece.takeHit(0, boss.piece.pos.clone(), new THREE.Vector3(1, 0, 0), fx)
    if (o.swing && boss.hitCooldown <= 0) {
      const at = boss.body.root.position.clone().setY(1.7), dir = new THREE.Vector3(1, 0, 0), pr = weapon.profile
      const dmg = damage({ mContact: pr.contactMass, v: 6, shape: pr.shape })
      const killed = boss.takeHit(dmg, at, dir, fx, false)
      bus.emit('hit', { dmg: boss.blocked ? 0 : dmg, head: false, killed, blocked: boss.blocked, at, dir, speed: 6, lastOfWave: false, blood: boss.blood })
    }
  }

  startLoop({
    step: (h) => {
      const dt = time.tick(h, () => audio.slowOut()), now = time.now
      brain.counter = def.counterMult(now) > 1
      if (lesson && (brain.state !== 'attack' || brain.toImpact < 0.06 || time.slow <= 0)) endLesson(true) // timeout / the blow is about to land: back to real time
      if (strafeDir && !lesson) brain.strafe(strafeDir * DATA.strafe.speed * dt)
      boss.heavyNext = weapon.profile.charged && weapon.charge >= 0.85
      dodgeT = Math.max(0, dodgeT - dt)
      const side = dodgeT > 0 ? dodgeSide * 0.62 : 0
      camXV += ((side - camX) * 160 - camXV * 22) * dt; camX += camXV * dt
      player.x = brain.px
      cam.position.set(brain.px + camX, 1.5 - Math.abs(camX) * 0.12 - kick * 0.03, 0)
      // look: his chest (head when he is close), turn speed capped (camera.md: authored, never player look)
      if (boss.alive) { const p = boss.body.root.position; want.set(p.x, clamp(2.45 - brain.r * 0.2, 1.5, 2.05), p.z) }
      const next = look.clone().lerp(want, 1 - Math.exp(-7 * dt))
      capTurn(cam.position, look, next, THREAT.maxTurn * Math.max(dt, 1e-4), look)
      cam.lookAt(look)
      cam.rotateZ(clamp(-camXV * 0.025, -0.12, 0.12) + Math.sin(time.real * 60) * kick * 0.01)
      kick = Math.max(0, kick - h * 3)
      weapon.update(time.hitstop > 0 ? 0 : h, now)
      boss.update(dt, player)
      if (boss.alive) {
        if (!lesson && !strafeSeen && brain.state === 'move' && brain.stage === 0 && tut.show('strafe')) strafeSeen = true; else if (!lesson && tut.shown === 'strafe' && brain.state !== 'move') tut.hide()
        sweep(weapon, boss.piece.alive ? [boss, boss.piece] : [boss], fx, bus)
        if (!won) stats.secs += dt
      } else tut.hide()
      botStep()
      audio.swing(weapon.touching ? weapon.tipSpeed : 0, time.scale)
      if (weapon.tipSpeed > 3 && weapon.touching && dt > 0) fx.smearPush(weapon.inner, weapon.tip, now)
      fx.update(dt, now)
    },
    render: (_a, realDt) => {
      vig = Math.max(0, vig - 1.5 * realDt); renderer.vig = vig
      desat = lerp(desat, time.slow > 0 ? 0.85 : 0, 1 - Math.exp(-12 * realDt)); renderer.desat = desat
      renderer.mode = impactQ > 0 ? (impactQ-- > 1 ? 2 : 1) : 0
      pad.setLuc(weapon.profile.charged ? weapon.charge : 0)
      fill.style.transform = `scaleX(${clamp(boss.hp / boss.maxHp, 0, 1)})`
      renderer.render(scene, cam)
    },
    fpsCap: () => 60,
  })
  setPips()
  ;(window as any).__boss = { boss, brain, def, weapon, time, pad, get stats() { return { ...stats, hp, bossHp: brain.hp, phase: brain.stage + 1, state: brain.state, teaching: !!lesson, flying: brain.flying, px: brain.px, r: brain.r, maxIdle: brain.maxIdle } } }
}
