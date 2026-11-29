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

## 6. Boss 1 — Người gác (lobby duel, L5) — v3 (P29)
Code: src/bosses/gacMoves.ts (all numbers) · gacBrain.ts (pure) · gacBody.ts · gacFx.ts · gacTeach.ts (lessons) · nguoigac.ts (glue) · gacBot.ts · scenes/boss1.ts.
- **Body:** 2.7 m, deliberately wrong proportions: huge inverted-V torso, small head sunk between the shoulders, arms to the knees, short bowed legs. Right hand: a 2 m baton. **No shield** (removed P29). Charcoal low-poly; blue leaks from the shoulder seams and opens brighter in the last 150 ms before an impact.
- **Player moves (P29):** hold ‹ › longer than 0.22 s = strafe sideways at 2 m/s (±3.2 m); a tap is only the Né. He is placed relative to the player and stays where he is in the world (`brain.strafe`), the camera keeps looking at him. He keeps 1.8–3.5 m (`ringMin`/`keepMax`) and rushes only from further away (far = 4.8 m). Pillars are avoided in world space (`px`).
- **Footwork, never waits:** polar ring around the player; before every combo he strafes 0.25–0.65 rad, then closes to the range the next move needs (melee 2.1, mid 3.4, far 4.8). Logged: longest standing still per phase < 1.2 s.
- **Combos** of 1–4 moves from a shuffled bag per phase: overhead, sweep L/R (Né the other way), thrust, feint (phase 2+), **Lao tới** (crouch then rush → Né or Đỡ), **Ném**, **Đập đất** (phase 2+ → Đỡ), phase 3 **grabs** (Đỡ breaks it).
- **Readable timing:** wind-ups ×1.6 (phase 1), ×1.3 (phase 2), ×1.0 (phase 3) (`GAC.windupX`); the weapon / arm is held still for the last 250 ms of every wind-up (`GAC.hold`) with a sound. Đỡ window 260 ms (`DEFENSE.blockWindow`: a Đỡ pressed or only tapped that long before the impact counts); Phản đòn stays ≤ 150 ms.
- **Teaching pause:** per phase, the first time each attack type appears (feint = overhead) the game drops to 0.05× 0.3 s before the impact, shows the one-line prompt (`teach.*`), flashes the correct button(s) and resumes when the player presses a right answer (Né on the right side, Đỡ, or a slash for a throw) or after 6 s real (or when the blow is 0.06 s away). The second instance = 0.3× slow-mo (0.6 s real max), then real time. A Đỡ tapped during the pause counts from the resume.
- **Ném:** the piece is lifted high on one side (`throwSide`), flies a visible 1 m arc (0.85 s) to that side; a hard-edged light bar (`.edge`) flashes on that screen edge until it lands or breaks, + 0.4× slow-mo for 0.4 s at the launch. Né the other way, or slash it (he flinches 0.7 s = opening).
- **Openings come from skill:** Phản đòn → Choáng 1.5 s; correct Né on a counter move → he overcommits 0.6 s; broken thrown piece → 0.7 s; broken grab → 0.9 s. While reeling he lurches to 1.3 m (in blade reach) and takes ×1.5 inside the player's counter window. Light hits outside openings bounce off his guard (sparks, metal); heavy hits (full Lực) go through ×0.7; hits during a melee wind-up ×0.4.
- Phases at 100 / 66 / 33 % hp (1000). The phase change is a 1.1 s reel (not hittable); phase 3 he drops the baton. **Checkpoint:** player death restarts the current phase.
- Đỡ, ‹ › always on screen. Camera: looks at his chest, turn speed capped 140°/s; Né slides the camera sideways.
- Drops: Lõi Người gác, Bản vẽ Dao, Bản vẽ Kiếm (no Thuỷ tinh any more).
- Check: `node scripts/boss1.mjs` (bots ne / parry, plus a teaching-pause check) and the vitest fight simulation in nguoigac.test.ts.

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
