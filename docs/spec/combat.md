# Combat spec — controls, enemies, bosses

Code: `src/combat/`, `src/enemies/` (registry, 1 file per type), `src/bosses/`.

## 1. Controls (landscape, two thumbs)
- **Right 60% of screen = weapon.** Touch down → weapon raises to ready (180 ms). Drag → weapon tip follows finger (spring, see weapon.md §5). Release → lowers. A slash is any segment where tip speed > 2.2 m/s; its direction = tip velocity direction.
- **Left 40%**: contextual buttons, 64 px min, bottom-left cluster:
  - **Đỡ** (hold) — only with nặng weapons (and vừa in duels). Perfect window: pressed ≤150 ms before an impact → **Phản đòn** (hitstop 160 ms, impact frame, attacker Choáng 1.2 s, free slow-mo 0.4 s).
  - **‹ ›** — duel: Né left/right. Boss arena: run to the next cover position.
  - **↑** — boss arena: leap (only when the boss is in reach; icon fades in).
- No virtual joystick. The body moves only on rails; the player decides *when*, never *where*.

## 2. Player
- HP 6 segments. Hits remove 1 (boss heavy 2). Regenerates 1 per 6 s out of combat. Checkpoint at every encounter start.
- Death: hitstop, colour drains to white from the edges, restart from checkpoint (no game-over screen, 1.2 s).

## 3. Encounter flow
Rail walk → encounter trigger → head turns to threat → body stops (or keeps running in runner sections) → waves → "clear" beat (breathing, glance at stains) → walk on. Levels mix ~70% stop-and-fight, 30% run-and-slash corridors.

## 4. Telegraphs (no arrows, no text)
Every enemy attack has: wind-up pose (readable silhouette), weapon/limb angle showing the side, a sound cue (scrape/inhale), and a 1-frame flash of the attacking limb's crack colour at the last 150 ms. Slow-mo is used only for dodge/parry moments in duels and boss throws.

## 5. Enemies (Chapter 1)
| Id | Name | Blood | HP | Behaviour | Teaches |
|---|---|---|---|---|---|
| bong | Bóng | tím | 30 | zombie shuffle (procedural limp, head lolls), lunge-grab at 1.2 m with 600 ms wind-up | basic slashing |
| chay | Bóng chạy | đỏ | 20 | sprints on all fours, leaps; vulnerable while airborne | timing, swipe up |
| nhieu | Bóng nhiễu | lam | 35 | body is TV static (ASCII/noise shader); phases out 1 s / in 1.4 s, only hittable when solid (clicks before solid) | rhythm |
| khien | Bóng khiên | đất | 50 | holds a road sign; blocks light hits (sparks, bounce); a Lực ≥ .9 or cùn hit breaks guard | heavy weapons/charge |
| vo | Bóng vỡ | lục | 40 | splits into 2 small (12 HP) on death; smalls split once more into 4 tiny (4 HP) | crowd, wide swings |
Death: hitstop + body breaks into ink chunks + glyphs (ASCII dissolve on Trung bình/Cao), big blood burst, Màu motes fly to the voxel in hand.
Weakpoints: head for all; nhieu core in chest when solid; khien hand holding the sign.

## 6. Boss 1 — Người gác (lobby duel, L5) — v2 (P24)
Code: src/bosses/gacMoves.ts (all numbers) · gacBrain.ts (pure) · gacBody.ts · gacFx.ts · nguoigac.ts (glue) · gacBot.ts · scenes/boss1.ts.
- **Body:** 2.7 m, deliberately wrong proportions: huge inverted-V torso (shoulders ~3× hip width, chest deep), small head sunk between the shoulder humps, arms to the knees, short bowed legs. Right hand: a 2 m baton (longer than the player). Left forearm: a riot shield cut from the lobby's glass door (frame + push bar). Charcoal low-poly; his colour (blue, blood-lam) leaks from the shoulder seams and opens brighter in the last 150 ms before an impact. Idle life: chest heaves, shoulders roll, baton taps the floor as he walks.
- **Footwork, never waits:** he lives on a polar ring around the player (0 = straight ahead). Before every combo he strafes 0.25–0.65 rad (backs off when closer than 2 m), then closes to the range the next move needs (melee 1.6 m, mid 3.6, far 4.8); for a rush he often backs off behind one of the two lobby pillars and steps out of its line. Inside a combo he keeps stepping between hits (gap 0.3/0.24/0.2 s). Logged: longest standing still per phase must stay < 1.2 s.
- **Combos** of 1–4 moves, drawn from a shuffled bag per phase (gacMoves `phases[].combos`):
  - overhead (Né either side), sweep L/R (baton angled to one side → Né the other way), thrust (Né / Đỡ), feint (phase 2+: overhead turns into a sweep 0.26 s in; the angle change is visible),
  - **Lao tới:** crouch 0.62 s, then a 0.5 s rush across the lobby → Né sideways (or Đỡ, 2 dmg soaked to 1),
  - **Ném:** picks a chair / desk piece, throws it (0.85 s flight) → slash it in mid-air (it breaks: hitstop, he flinches 0.7 s = opening) or Né,
  - **Đập đất** (phase 2+): two-handed slam, ink spikes run along the floor (0.42 s) → Đỡ (Phản đòn opens him; Né avoids it but opens nothing),
  - **Khiên** (phase 1): frontal light hits bounce off the glass with sparks and a glass sound; heavy hits (full Lực) go through ×0.7; Phản đòn, Né counters, and hits during a melee wind-up (×0.4) get through. Phase 2 starts with the shield shattering (hitstop 0.22 s, impact frame, glass shards; +6 Thuỷ tinh to the save). Phase 2–3 the baton / arms guard instead (same rules, metal sound).
  - **Phase 3:** drops the baton, fights with both long arms; fast grabs (0.4 s wind-up) → Đỡ breaks the grab (he staggers 0.9 s); Né avoids it but opens nothing.
- **Slow-mo** (0.3× for ≤ 0.6 s real, 0.3 s before impact) only on the first instance of each attack type per phase (teaching); afterwards real time. Every attack has its own pose + sound (telegraph / whoosh / rush / glass / heavy slam).
- **Openings come from skill:** Phản đòn → Choáng 1.5 s; correct Né on a counter move → he overcommits 0.6 s; broken thrown piece → 0.7 s; broken grab → 0.9 s. While reeling he lurches to 1.3 m (in blade reach) and takes ×1.5 inside the player's counter window. No scripted idle walks.
- Phases at 100 / 66 / 33 % hp (1000). The phase change is a 1.1 s reel (not hittable). **Checkpoint:** player death restarts the current phase (boss hp back to the phase start, player hp full), not the fight.
- Đỡ, ‹ › always on screen (a light weapon's Đỡ lets 1 chip through). Camera: looks at his chest (higher when he is close), turn speed capped 140°/s; Né slides the camera sideways.
- Drops: Lõi Người gác, Bản vẽ Dao, Bản vẽ Kiếm; radio line "Số 07 đã qua sảnh." (story.md).
- Check: `node scripts/boss1.mjs` (headless bot: ?bot=ne Né only + light weapon, ?bot=parry Phản đòn) and the vitest fight simulation in nguoigac.test.ts.

## 7. Boss 2 — Đống (car-park giant, L8)
~12 m tall, built from white cars. Arena has 6 cover positions on an arc (concrete pillars, a van, ticket booth…). The player moves between them with ‹ › (`coverDash`).
- Attacks: throws a car at the current cover (shadow grows on the ground + scrape sound → move away; staying = cover destroyed and -2 HP); ground sweep with arm (all covers on one side → jump-cut camera shows arm wind-up, move to the other side); slam (shockwave, Đỡ reduces).
- Covers get destroyed permanently (6 → as few as 2), raising pressure.
- Openings: after a throw, the arm stays down 2 s → **↑ leap** to the arm, run along it (rail), slow-mo at apex near the face: slash the seams (weakpoints = glowing-free cracks with its blood colour). Fall back to the nearest cover.
- From cover, a Lực-1 hit with Lõi Người gác sends sóng chém to chip seams (ranged poke).
- Phases: 3. Phase 3 it rips off its own roof panel, exposing the silver family car in its chest (story beat) = final weak point.
- Drops: Lõi Đống.

## 8. Modes
- **Vô tận** (after L3): circular arena (rotating set of 4 backdrops), waves of unlocked enemy types, every 5 waves a mini-boss variant. Rewards: Màu + common materials. Best wave saved.
- **Phòng tập** (after L2): dummy with damage numbers, spawn any unlocked enemy, quick-swap saved weapons, slow-mo toggle.
