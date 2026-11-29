# Phases

Each phase = one session. Status: [TODO] / [DONE] / [PARTIAL]. Every UI/look phase restates the bans from DESIGN.md.
APK only where it says `APK: yes`. `Deploy: yes` = Pages preview (web link, no install).

## P0a · Bản chơi thử 30 giây [DONE]
Read: CLAUDE.md, docs/DESIGN.md#effects, docs/spec/camera.md#2, prototype/*.ts (drafts, typecheck them first)
Do:
- Write prototype/main.ts wiring the drafts: title (tap → fullscreen + orientation lock + audio unlock) → `wake` → walk the corridor (glance at Ve's doodle at s 2.2–4) → encounter 1 at s=8.5 (3 Bóng from doors −9, −11.5, −15) → clear beat → encounter 2 at s=19 (doors −21, −23, far end) → stop at s=31, look at lift, end card.
- Look rule: walking = ahead; fighting = blend nearest enemy head + group centroid (spring does the smoothing).
- Hit sweep: weapon samples prev→cur vs Bóng capsule/head; dmg = (4 + 9·clamp(v/5,.2,2.2))·(head ? 2 : 1); per-enemy cooldown 80 ms.
- Feedback: hitstop (70/90 ms, real-time), camera slashKick + trauma, audio.hit/kill, blood + splash, smear pushes when tip speed > 3 (game time), impact frame [1,2] on kills and fast head hits, slow-mo 0.25× for 0.55 s + desat on the last kill of a wave, Bóng lunge → player hit (camera.hitTaken, vignette, HP −1; HP 0 → drain and restart the encounter).
- Tier switch live (render.resize, fx caps, 30 fps cap on Thấp, ghost amount from camera angular speed on Cao).
- Minimal GitHub Actions workflow: build → GitHub Pages on `[deploy]`.
- Fix whatever in the drafts doesn't work; keep their numbers unless clearly wrong.
Done when:
- [ ] `npm run build` passes; slice plays start→end in headless Chrome screenshot check (title, walking, fight, end card)
- [ ] Pages link works; report the link
Model: Sonnet 5.5 · medium — drafts + numbers already written; raise to Opus medium only if the feel is wrong after the user tests
Deploy: yes · Screenshots: ≤4

## P0b · Nền móng [DONE — phần còn lại đã làm ở các phase sau]
Read: CLAUDE.md, docs/spec/tech.md (all), prototype/ (skim structure)
Do:
- Move the approved prototype code into the src/ layout from tech.md (keep behaviour identical; prototype/ stays as reference, excluded from build). Apply the user's feedback on the slice from docs/INBOX.md first.
- src/core: fixed-step loop, time (timescale + hitstop API), input zones, save (versioned), settings (Đồ hoạ, Âm thanh, Nhạc, Giảm rung camera, Ngôn ngữ with English "Sắp ra mắt"), quality table + 2 s auto benchmark, i18n (vi.ts, `t(key)`, test that every key used exists).
- Capacitor Android: immersive fullscreen in MainActivity, sensorLandscape, cutout shortEdges, insets → CSS vars. Web: fullscreen + orientation lock on first tap, rotate overlay in portrait.
- GitHub Actions: on `[deploy]` build web → Pages; on `[deploy][apk]` build signed release APK → release tag `latest` asset `xelve.apk`. Generate keystore locally, set the 4 secrets with `gh secret set` if permitted; otherwise write exact steps for the user in the report.
- scripts/shots.mjs (Playwright) with the 6 viewports + overlap/outside/size checks; `npm run shots`.
- Boot: voxel-assembling XELVE logo as loading; voxel wipe helper for scene changes.
Done when:
- [ ] `npm run build` + `npm test` pass; the slice plays the same from src/
- [ ] Pages link works on a phone in landscape fullscreen
- [ ] APK built by Actions installs and runs fullscreen with no system bars
- [ ] `npm run shots` passes for the settings screen
Model: Sonnet 5.5 · medium — clear spec, mostly config
Deploy: yes · APK: yes (pipeline check) · Screenshots: ≤4

## P1 · Renderer & hiệu ứng [DONE]
Read: docs/DESIGN.md#rendering-look #effects, docs/spec/tech.md#quality-tiers
Do: finish low-res pipeline per tier; ink outline pass; grit textures (generated greyscale, 32–64 px); impact frame; smear meshes; ghost blur (TB) + directional blur (Cao); pooled particles + blood decals with tier caps; ASCII glyph material + dissolve; slow-mo colour drain shader (keeps blood/weapon colour). Bans: no bloom/glow/gradients.
Done when: [ ] effect test scene toggles every effect at all 3 tiers · [ ] 60 fps desktop at Cao, no allocations per frame in effects (check with a counter)
Model: Sonnet 5.5 · medium — look locked by the slice
Deploy: no · Screenshots: ≤4

## P2 · Camera [DONE]
Read: docs/spec/camera.md (all), docs/spec/notes.md#first-person-camera
Do: rail + speed profile, shot track with spring-blended look, all body layers from the table, trauma shake, moves library (wake, peek, coverDash, leap, dodge, pickup, cinematicCut), "Giảm rung camera". A debug scene that plays every move in sequence.
Done when: [ ] all moves play in the debug scene · [ ] no snaps except `cut:true` · [ ] hitstop freezes body layers but shake decays
Model: Sonnet 5.5 · medium — base rig already in the slice, spec has numbers
Deploy: yes · Screenshots: ≤3

## P3 · Combat lõi [DONE]
Read: docs/spec/weapon.md#5, docs/spec/combat.md#1-#4
Do: weapon runtime (finger→tip spring by inertia), swept voxel hit test, damage formula, feedback bus (hitstop/impact/smear/sound/camera), blood per enemy colour, Màu motes, player HP + checkpoint death, Khối rubbing.
Done when: [ ] heavy test weapon visibly lags the finger, light one sticks · [ ] unit tests for damage · [ ] slash feel matches the approved slice or better
Model: Opus 5.5 · medium — game feel; wrong calls here are expensive later
Deploy: yes · Screenshots: ≤3

## P4 · Âm thanh [DONE]
Read: docs/DESIGN.md#sound-direction, docs/spec/notes.md#sound, docs/spec/tech.md#audio
Do: audition page (`/audition.html`): whoosh by speed slider, impacts per material (3 variants), heavy charged hit, slow-mo in/out, footsteps per floor type, UI tap/toggle/back, Bóng sounds. Then the engine: buses, recipes, reverb per space (generated IR), limiter, music slot. Record chosen variants in DESIGN.md after the user picks (leave defaults if no answer).
Done when: [ ] audition page deployed · [ ] all game events mapped to sounds · [ ] min gap per sound, pause on hidden
Model: Sonnet 5.5 · medium
Deploy: yes · Screenshots: 0

## P5 · Quái chương 1 [DONE]
Read: docs/spec/combat.md#5 #4
Do: enemy registry, shared procedural locomotion (shuffle/limp, sprint, lunge), 5 types with telegraphs, weakpoints, deaths, nhieu static shader, vo splitting.
Done when: [ ] each type in Phòng tập debug spawn · [ ] every attack has pose + sound + flash telegraph
Model: Sonnet 5.5 · medium
Deploy: no · Screenshots: ≤4

## P6 · Xưởng (editor) [DONE]
Read: docs/spec/weapon.md#1-#4 #8, docs/DESIGN.md#ui, docs/spec/levels.md#tutorial-beats
Do: grid editor DOM (pinch zoom, pan, tools, mirror, Làm gọn, undo), part selector for Bản vẽ, ghost silhouettes, live 3D preview, 5 stat bars, "Thử" swing, save designs. Bans apply.
Done when: [ ] drawing on a 360-px-tall phone viewport is comfortable (cells ≥18 px) · [ ] shots pass · [ ] ugly random drawings still produce a clean mesh
Model: Opus 5.5 · medium — touch UX is easy to get wrong
Deploy: yes · Screenshots: ≤4

## P7 · Phân tích vũ khí & vật liệu [DONE]
Read: docs/spec/weapon.md#4 #6 #7
Do: analyze() (connectivity, mass, reach, inertia, thickness, tips, necks, class, regions) with unit tests; material registry with effects per region; status effects (Bỏng, Chảy máu, Đóng băng, Choáng, Đẩy lùi); breakable necks; economy (Màu, stock).
Done when: [ ] tests cover each rule · [ ] each material demonstrable in Phòng tập
Model: Sonnet 5.5 · medium
Deploy: no · Screenshots: ≤2

## P8 · Vũ khí nặng, Đỡ, Né [DONE]
Read: docs/spec/combat.md#1 #6, docs/spec/weapon.md#5
Do: Lực bar + charge timing, Đỡ, Phản đòn window, duel Né with slow-mo, counter windows, contextual left buttons.
Done when: [x] a test duel dummy exercises every move · [x] perfect parry feels distinct (hitstop+impact frame+sound)
Model: Opus 5.5 · medium — timing feel
Deploy: yes · Screenshots: ≤3

## P9 · Bản vẽ Dao, Kiếm, Búa [DONE]
Read: docs/spec/weapon.md#3
Do: blueprint registry + 3 blueprints (parts, anchors, ghosts, grips), equip flow.
Done when: [x] each blueprint drawable, equippable, swings correctly
Model: Sonnet 5.5 · medium
Deploy: no · Screenshots: ≤3

## P10 · Boss 1 — Người gác [DONE]
Read: docs/spec/combat.md#6, docs/spec/story.md (L5)
Do: lobby room, ring rail, moveset, phases, feint, round-walk opening, drops, radio line.
Done when: [ ] beatable with only Né, and with Phản đòn · [ ] every attack readable without arrows
Model: Sonnet 5.5 · medium (raise to high only if it fails twice)
Deploy: yes · APK: no · Screenshots: ≤3

## P11 · Boss 2 — Đống [DONE]
Read: docs/spec/combat.md#7, docs/spec/camera.md#3, docs/spec/story.md (L8)
Do: car-park arena, giant built from car meshes, 6 covers + destruction, throws/sweep/slam, leap + arm run + apex slow-mo, seams, phase 3 family car reveal.
Done when: [ ] full fight playable start→end · [ ] 30+ fps at Thấp on 240p
Model: Opus 5.5 · medium — biggest set piece
Deploy: yes · APK: yes · Screenshots: ≤4

## P12 · Chương 1: màn chơi & cốt truyện [DONE via P12b]
Done: L1–L4 (chapter runner, rooms, voice 1–4, pickups, Xưởng 3×3/5×5). Left → P12b: L5 wiring, L6, L7, L8 wiring + messages 5–6, remaining rooms (road), Ve's doodles/tutorial beats for L5/L8, end card.
Read: docs/spec/levels.md, docs/spec/story.md, docs/spec/camera.md#3
Do: room builders (corridor, office, stairwell, alley, lobby, road, carpark), L1–L8 data, voice messages, pickups, Ve's doodles, tutorial beats, chapter end card. If too big: L1–L4 first, mark PARTIAL.
Done when: [ ] Chapter 1 playable start→end · [ ] every setup/payoff in story.md present
Model: Sonnet 5.5 · medium
Deploy: yes · Screenshots: ≤4

## P13 · Menu, chế độ, cài đặt [DONE via P13b; Phòng tập polish optional]
Read: docs/spec/levels.md#app-flow, docs/DESIGN.md#ui #lexicon, docs/spec/combat.md#8
Do: main screen with live backdrop, chapter map with stains, Vô tận, Phòng tập, settings, thuật ngữ, icon set, transitions. Bans apply.
Done when: [ ] shots pass on all screens · [ ] no text where an icon works
Model: Sonnet 5.5 · medium
Deploy: yes · APK: yes · Screenshots: ≤4

## P14 · Hoàn thiện chương 1 [DONE]
Read: docs/INBOX.md, docs/PROGRESS.md
Do: perf on 240p tier, balance pass, bug sweep, release notes.
Done when: [ ] Thấp 30 fps steady in L8 headless profile · [ ] no open INBOX bugs
Model: Sonnet 5.5 · medium
Deploy: yes · APK: yes · Screenshots: ≤3

---
# Round 2 — user playtest feedback (2026-11-28)

## P15 · Nhịp chơi & camera chiến đấu [DONE]
Feedback: too much waiting, enemies too slow; camera looks at far enemies while one is attacking at the feet; view too low/"chill", arm shows too much.
Read: docs/spec/camera.md#2 #4, docs/spec/combat.md#3 #5, src/scenes/chapter.ts, src/enemies/base.ts, src/levels/ch1/*.ts (grep encounter data)
Do:
- **Pace:** enemy speeds ×1.7 (Bóng 0.6→1.0, khien 0.45→0.8, nhieu 0.7→1.15, vo sizes ×1.6; chay unchanged). Walk speed between encounters 1.6→2.6 m/s. Encounters overlap: next wave starts spawning when the current wave has ≤1 alive (not 0). Clear beat ≤ 0.8 s. No scripted wait > 1.2 s anywhere except story beats (signals play while walking, not standing). Spawn delays inside a wave ≤ 0.6 s apart.
- **Entries:** no enemy may appear inside the view. Every spawn enters from: a door/opening already in view (walks out), or from off-screen left/right edge (walk in sideways 1.5–3 m), or drops from above (only nhieu may "phase in"). Add `entry: 'door'|'left'|'right'|'drop'|'phase'` to wave data; validate in a test that spawn points are outside the camera frustum at spawn time unless entry is door/phase.
- **Look priority:** replace "nearest/centroid" with a threat score per enemy: closeness (strong), state windup/lunge (×3), below eye level & within 1.6 m (×2, pitch the head down to it, max −40°), off-screen penalty. Look target = highest score, spring half-life 90 ms when the target changes to a closer threat. A lunging enemy within 1.5 m must always be in view.
- **View:** eye height 1.62→1.72, default pitch −6° in fights; weapon rest pose higher and more forward (hand at ~y −0.12, z −0.42), forearm mesh mostly out of frame — the player sees hand + weapon, not the arm. FOV 78→84 in fights only (spring).
Done when:
- [ ] L1 start→end takes ≤ 60% of the old time (log it); no standing wait > 1.2 s outside story beats
- [ ] frustum test passes; enemies visibly walk in from sides/doors
- [ ] headless check: an enemy lunging at the feet is on screen in every frame of its windup
Model: Opus 5.5 · medium — game feel + camera judgment
Deploy: yes · Screenshots: ≤4

## P16 · Tầm chém & độ nhạy [DONE]
Feedback: reach tiny; a long slash needs a whole-screen swipe; normal swipes short and weak; boss 2 leap slashes clip through the body.
Read: docs/spec/weapon.md#5, src/combat/weapon.ts, src/combat/sweep.ts, src/scenes/boss2.ts (leap/seam parts only)
Do:
- **Mapping:** finger→weapon target is no longer 1:1. Use a gain curve: target offset = finger delta × gain, gain grows with finger speed (slow 1.6, fast 3.2, smooth curve), plus a swing arc: horizontal motion also rotates the weapon around the hand (yaw/roll up to 70°) so a short flick produces a wide arc. Range of target: x ±0.55, y −0.2..+0.35.
- **Reach:** arm extension on fast swings up to 0.45 m forward; enemy hit capsules +15% radius; add a 0.25 m "reach forgiveness" along the slash direction for the tip sample only. Encounter stop distance 1.05→1.35 m so enemies fight at weapon range.
- **Force feel:** a 6 cm flick at normal speed must produce tip speed > 4 m/s with Khối and Dao. Heavy weapons keep their lag (spring stiffness from inertia unchanged), only the gain changes.
- **Smear:** length follows the arc (more samples), so wide swings show a wide crescent.
- **Boss 2 contact:** Đống's body gets real colliders (boxes per car chunk + seam capsules). Weapon samples that enter a body collider stop at the surface: weapon pose is pushed back (no clipping), hit registers on contact, spawns sparks (hard-edged unlit quads, white + orange) and a scratch decal on the car surface along the slash path; seams bleed. Same rule for khien's sign and any metal prop (sparks + scratch, no blood).
- Expose all numbers in one data file `src/combat/feel.ts`.
Done when:
- [ ] unit test: 6 cm flick at 0.08 s → tip speed > 4 m/s (Khối); full-screen swipe no longer needed for a long arc
- [ ] boss 2 leap: weapon never passes inside the body (debug overlay check), sparks + scratches visible
Model: Opus 5.5 · medium — touch feel
Deploy: yes · Screenshots: ≤3

## P17 · Cốt truyện v2 (bí ẩn) [DONE]
Read: docs/spec/story.md (v2, whole file — the "Removed from v1" list is mandatory)
Do: replace all story content in code: signals msg.1–6 (header = source · time instead of only time), L2 wristbands prop, L4 watching TV frame, L5 radio line, L6 billboards countdown, L7 broadcast tower (replace hospital), L8 phase 3 tally wall + chapter end card with XEL · VE signatures, Chương 2 title "Đài phát". Remove every v1 family item and word (grep: Ve as sister, mẹ, chị, em, bệnh viện, xe gia đình, Chú Bảy). VE marks = orange doodles/arrows signed VE along every level.
Done when: [ ] grep for removed words in src/ returns nothing · [ ] every setup/payoff row exists in its level
Model: Sonnet 5.5 · medium
Deploy: no · Screenshots: ≤2

## P18 · Hướng dẫn có chữ [DONE]
Read: docs/DESIGN.md#ui (Tutorial prompts), docs/spec/levels.md#tutorial-beats
Do: a `tutorial` module: one-line prompt slab + icon, shown the first time each mechanic appears, hidden after the player performs it twice, stored in save. Prompts (i18n): Vuốt để chém · Vuốt nhanh để chém mạnh · Chém vào đầu để gây thêm sát thương · Mở Xưởng để vẽ vũ khí · Giữ để nạp Lực · Giữ Đỡ ngay khi nó đánh · Bấm ‹ › để né theo hướng nó vung · Bấm ‹ › để đổi chỗ nấp · Bấm ↑ để nhảy lên chém. Xưởng first open: 3 prompts in sequence (Vẽ vào lưới · Bật đối xứng · Bấm Thử). Keep Ve's doodles and ghost finger.
Done when: [ ] every prompt appears once at the right moment in a headless run · [ ] shots pass
Model: Sonnet 5.5 · medium
Deploy: no · Screenshots: ≤3

## P19 · Texture cho từng loại Voxel [DONE]
Read: docs/spec/weapon.md#6 #8, src/weapon/mesh.ts, src/weapon/materials/*
Do: each material gets its own texture (procedural canvas, 16–32 px, nearest, generated once and cached), mapped per voxel face. Two families:
- **2D phẳng** (flat graphic, 2–3 tones, hard pixel shapes): Voxel thô (orange with one darker pixel corner), Cao su (black with tread chevrons), Lõi Người gác (ink with blue crack lines).
- **2D realistic** (photo-like low-res noise, highlights, scratches): Chì (dull grey, soft dents), Nhôm (bright brushed streaks), Thuỷ tinh (pale cyan, white diagonal glints, slight transparency), Magie (silver-white with fine speckle), Đá khô (frosty white-blue, mist pixels), Đồng (copper with green oxide spots), Lõi Đống (rusted steel, paint flakes).
Texture id lives in each material file (registry rule). Xưởng palette swatches show the texture too.
Done when: [ ] a test weapon using all materials renders distinct and readable at Thấp (240p) and Cao · [ ] no per-frame texture creation
Model: Sonnet 5.5 · medium
Deploy: yes · Screenshots: ≤3

## P20 · UI kiểu game (thiết kế lại) [DONE]
Feedback: UI looks like generic AI web UI; must look like a game.
Read: docs/DESIGN.md#ui (v2 — whole section) and #bans, src/ui/*, src/scenes/menu*.ts
Do: implement the v2 concept on: tokens/base components (slab, skewed button, paper strip, voxel selector), "chém màn" transition, main screen, chapter map, HUD (HP, Lực, boss bar, contextual buttons), end/game-over cards, settings, Thuật ngữ. Keep layout anchoring and safe areas. Xưởng is P20b.
Done when:
- [ ] `npm run shots` passes on every screen at all 6 viewports
- [ ] no rectangle-with-border cards left; every screen uses slabs/strips; transition works and is interruptible
Model: Opus 5.5 · medium — first-time aesthetics, expensive if wrong
Deploy: yes · Screenshots: ≤4

## P20b · UI kiểu game: Xưởng & màn phụ [DONE]
Read: docs/DESIGN.md#ui, P20's components (src/ui/)
Do: apply the P20 components to Xưởng (grid frame as a technical drawing sheet, tool bar as skewed slabs, stat bars skewed), Vô tận HUD/cards, Phòng tập, signals UI, tutorial slab. Reuse only; no new styles.
Done when: [ ] shots pass · [ ] no leftover v1 styles (grep old class names)
Model: Sonnet 5.5 · medium
Deploy: yes · Screenshots: ≤3

## P21 · Icon app 3D (người chơi chọn 1 trong 3) [DONE]
Read: docs/DESIGN.md (palette, concept, bans), src/weapon/mesh.ts (reuse voxel mesh)
Do:
1. `scripts/icons/render.ts` (headless three.js via the existing playwright-core setup): render 3 icon concepts at 1024×1024, real 3D, good composition, readable at 48 px:
   - **1 · Vũ khí:** a voxel cleaver (Voxel thô + Chì) at a hero 3/4 angle, slight low camera, ink outline, on a paper background cut by one diagonal ink slab; one splash of purple blood pixels.
   - **2 · Voxel cam:** the single orange voxel, large, bevelled, floating, hard key light + ink shadow shape below, a diagonal slash cut across the background (black/paper halves).
   - **3 · Bóng:** a charcoal Bóng head and shoulders, low-poly, a slash cut across with purple blood pixels flying, paper background, orange voxel small in a corner.
   Each: no text (or at most "X" pixel glyph), no gradients/glow, strong silhouette.
2. Make `icons-preview.html` (contact sheet: each concept at 512, 192, 96, 48 px, on light and dark launcher backgrounds, plus a round-mask version) → deploy to Pages.
3. **Stop and ask the user in Vietnamese:** "Chọn icon 1, 2 hay 3?" with the Pages link. Wait for the reply in this same session.
4. When the user answers: generate Android adaptive icons (foreground/background layers, all mipmap densities, round), Play-store 512, favicon set + PWA icons from the chosen one; set the app name "XELVE"; build APK.
Done when: [ ] user picked; [ ] installed APK shows the new icon on the launcher (adaptive mask looks right)
Model: Opus 5.5 · medium — visual quality is the whole point
Deploy: yes · APK: yes · Screenshots: ≤4

---
# Round 3 — playtest after P21 (2026-11-29)
User could not pass Boss 1, so L6–L8 are untested by a human. Every phase below must leave all levels reachable.

## P22 · Sửa lỗi nhanh [DONE]
Read: src/scenes/boss1.ts (pad/defense wiring), src/ui/combatPad.ts, src/forge/forge.ts, src/camera/ (look target code from P15), wave/spawn data in src/levels/ch1/*.ts
Do:
1. **Black spike mid-screen** (user screenshot: a thin black vertical triangle from screen centre down to the floor, appears during play). Find the source (suspects: smear/speed-line mesh with stale or zero vertices, a degenerate decal, the outline hull of a hidden object, ghost blur). Fix the root cause; add a guard so dynamic meshes with < 2 valid samples are hidden.
2. **Đỡ missing in Boss 1** → the thrust can't be answered and the boss can't be beaten with a light weapon. In duels and boss fights Đỡ is always shown for every weapon (light weapon: block takes 1 chip damage instead of 0; Phản đòn window unchanged). The tutorial prompt must never mention a button that isn't on screen.
3. **Materials not gated**: Xưởng palette shows only materials the save has unlocked (others: lock icon, not selectable). Enforce stock and Màu cost (weapon.md §7): placing consumes, erasing refunds; show the remaining count small on each swatch. Saved designs using a locked/missing material fall back to Voxel thô when loaded.
4. **Remove all stats from Xưởng**: no stat bars, no numbers, no tap-to-show. The player learns by Thử. Keep analyze() internally.
5. **Camera turning too fast with many enemies**: cap look angular speed at 140°/s (ease in/out), target switch hysteresis: keep the current target ≥ 0.6 s unless a new enemy is in windup/lunge within 1.5 m.
6. **Fewer surprise side entries**: per wave max 1 side entry, ≥ 3 s between side entries in a level; the rest come from the front or visible doors.
7. Xưởng has an always-running requestAnimationFrame loop (`tick` in forge.ts) — make it run only when dirty.
8. **Walking through walls at level end**: add a test that samples every rail (all levels) and fails if any point is outside its room's walkable bounds; fix the offending rails (P25 replaces level ends with doors; here just stop the clipping).
Done when: [ ] each item checked in headless runs (screenshot the boss with Đỡ visible and Xưởng palette) · [ ] rail test passes
Model: Sonnet 5.5 · medium — clear bug list
Deploy: yes · Screenshots: ≤4

## P23 · Cảm giác vung & nhịp độ [DONE]
Feedback: swipes still feel flat because the weapon stays rigid while moving; pace should be a bit faster without making the player rush.
Read: src/combat/weapon.ts (orientation/rotation part only), src/combat/feel.ts, enemy defs, level speed profiles
Do (tune, do NOT rewrite the swing system):
- **Weapon rotates with the swing:** blade leans into the arc (roll toward swipe direction up to 65°, scaled by tip speed), yaw toward motion, small anticipation pull-back (40 ms, opposite direction) when a swipe starts, wrist snap overshoot (spring ζ≈0.45) when the swipe stops, follow-through so the blade ends past the finger. Heavy weapons rotate slower and overshoot more.
- **Hand reacts:** fist rotates with the blade; on hit the weapon recoils 4–8° against the swing direction (bigger on armour/metal).
- **Pace:** enemy speeds +20% over current values; player walk 2.0 m/s (not faster), short run bursts only where the level is a corridor chase. Waves flow (next wave at ≤1 alive, from P15); add a 0.4–0.8 s "breath" between waves so it isn't a blur.
Done when: [ ] side-by-side GIF/screens of a slow vs fast swipe show clearly different blade angles · [ ] L1–L3 timings logged (target: no dead time > 1.2 s, total within ±15% of P15's)
Model: Sonnet 5.5 · medium — tuning an existing system
Deploy: yes · Screenshots: ≤3

## P24 · Boss 1 làm lại — Người gác [DONE]
Feedback: doesn't look like a boss, ugly; fight feels like a turn-based game (he stands and waits); boring.
Read: docs/spec/combat.md#6, docs/spec/story.md (L5), src/bosses/ (gac*), src/scenes/boss1.ts, src/enemies/base.ts (rig only)
Do — rewrite combat.md#6 first with the design below, then build it:
- **Body:** 2.7 m tall, deliberately wrong proportions: huge inverted-V torso (shoulders ~3× hip width, chest deep), small head sunk between the shoulders, very long arms (knuckles near the knees), short bowed legs; one arm holds a baton longer than the player is tall, the other a riot shield made from the lobby's glass door (shatters in phase 2). Charcoal low-poly with its colour (blue) leaking from shoulder seams. Idle: chest heaves, shoulders roll, baton taps the floor.
- **Behaviour — never waits for the player:** continuous footwork on the ring (strafes, closes, backs off behind pillars), attacks chain into 2–4 hit combos with varied rhythm, mixes in:
  - overhead / sweep L/R / thrust (from v1),
  - **Lao tới**: rushes across the lobby → Né sideways (slow-mo at the last 300 ms only on the first one per phase),
  - **Ném**: throws a chair/desk piece → slash it in mid-air to break it (hitstop) or Né,
  - **Đập đất** (phase 2+): baton slam, shockwave along the floor → Đỡ,
  - **Khiên** (phase 1): frontal light hits bounce off the glass shield with sparks; heavy hits, Phản đòn, or hits during his wind-up get through. Phase 2 the shield shatters (big moment: hitstop, glass shards as Thuỷ tinh drop).
  - Phase 3: drops the baton, fights with both long arms, faster grabs (Đỡ to break the grab).
- Slow-mo only on the first instance of each attack type per phase (teaching), afterwards real time. Every attack readable by pose + sound.
- Openings come from the player's skill (Phản đòn, Né counters, breaking thrown objects), not from scripted idle walks.
- Đỡ, ‹ › always on screen. Checkpoint between phases (dying restarts the current phase, not the fight).
- Keep the drops and the radio line from story.md v2.
Done when: [ ] headless bot wins with only Né + light weapon and with Phản đòn · [ ] he is never idle > 1.2 s in phases 1–2 (log) · [ ] screenshots of each phase
Model: Sonnet 5.5 · medium — design is fully written above; raise to high only if it fails twice
Deploy: yes · Screenshots: ≤4

## P25 · Cửa qua màn & chuyển cảnh trắng [DONE — leftovers in P31]
Feedback: level ends by walking into a wall. Wanted: reach a door, open it, beyond is blinding white, step in, the whole screen is white, a grid draws itself in, next level appears.
Read: docs/spec/camera.md#3, src/scenes/chapter.ts (level end), src/ui/wipe.ts, room builders
Do:
- Every rail level ends at an **exit door** placed in the room geometry (office door, stairwell fire door, alley gate, lobby glass door, etc. — reuse the room's style). Rail stops 0.8 m before it.
- Sequence (~2.4 s, skippable by hold): head glances at the handle → the weapon hand pushes the door (hand moves forward, door swings with a heavy creak + latch click) → light floods in: everything beyond is overexposed white, exposure rises on the whole frame → walk through, screen reaches pure white (paper colour) → **ink grid lines draw in** (perspective floor grid from the vanishing point outward, then vertical lines, 600 ms, stroke-by-stroke, a soft pen-scratch sound) → the next level's geometry fades in from the grid (lines become edges) → control returns.
- Boss levels: the same door after the boss dies. Chapter end keeps the XEL · VE card after the door.
- Loading of the next level happens during the white/grid moment (replaces the old wipe for level changes; the menu still uses "chém màn").
Done when: [ ] all 8 level ends use a door (headless run through every level end, 1 screenshot mid-grid) · [ ] no frame shows the inside of a wall
Model: Sonnet 5.5 · medium — spec is precise
Deploy: yes · Screenshots: ≤3

## P26 · Kiểm tra toàn chương + APK [DONE — leftovers in P31]
Read: docs/PROGRESS.md (Round 3 entries), docs/INBOX.md
Do:
- Headless bot playthrough L1→L8 + Vô tận at Thấp and Cao using test hooks (auto-aim swipes, auto-Đỡ/Né), logging errors, stuck states (no progress 10 s), camera inside geometry, NaN positions, missing i18n keys. Fix everything found.
- Web preview only: `?moKhoa` URL flag unlocks every level/material/Bản vẽ (for the user to test later levels); never active in the APK build.
- Release APK.
Done when: [ ] bot finishes the whole chapter at both tiers with 0 errors · [ ] report lists every bug fixed
Model: Sonnet 5.5 · medium
Deploy: yes · APK: yes · Screenshots: ≤4

---
# Round 4 — playtest after P26 (2026-11-29). Priority: playable and fair before anything pretty.

## P27 · Chế độ nhà phát triển + bỏ cốt truyện + bỏ quái nhỏ [TODO]
Read: src/scenes/menu*.ts, src/ui/settingsPanel.ts, src/story/*, src/levels/ch1/*.ts, src/enemies/vo.ts, src/enemies/registry.ts, the `moKhoa` code from P26
Do:
1. **Dev mode, built to be deleted in one step:** everything in `src/dev/` (one folder) + exactly one import/registration line in main.ts. A "Nhà phát triển" toggle at the bottom of Cài đặt. When on: every level/boss/mode selectable from a dev panel, all Bản vẽ + materials unlocked with unlimited stock, god mode toggle, "thắng màn ngay" button, slow-mo toggle. Works in the APK too. Write `docs/REMOVE_DEV.md` with the exact delete steps (folder + line + i18n keys `dev.*`). Fold `moKhoa` into it.
2. **Remove the story completely:** no signals/messages, no XEL-07, no wristbands, no VE signatures, no tally wall, no radio lines, no billboard countdown text, no chapter-end signature card (keep a plain "Hết chương 1" card). Delete story i18n keys and story.md content (leave one line: "Story removed by user, 2026-11-29"). Keep wall doodles only as unsigned tutorial drawings.
3. **Remove the small enemies:** Bóng vỡ no longer splits (or remove the type entirely and replace its spawns with Bóng/Bóng chạy). No enemy smaller than 0.9 scale anywhere (Vô tận mini-boss scale-up is fine).
Done when: [ ] grep finds no story words (XEL-07, VE, msg., tín hiệu) in src/ · [ ] dev panel can start every level and both bosses · [ ] REMOVE_DEV.md steps tested in a scratch branch build (then discarded)
Model: Sonnet 5.5 · medium
Deploy: yes · Screenshots: ≤3

## P28 · Thả quái theo kịch bản + Bóng nhiễu tàng hình [TODO]
Feedback: spawns feel random; enemies at the feet can't be hit.
Read: docs/spec/combat.md#3 #5, wave data in src/levels/ch1/*.ts, src/scenes/chapter.ts (spawn + look), src/enemies/nhieu.ts
Do:
- Replace random/overlapping waves with **authored beats** per encounter, e.g. `[{at:0, type:'bong', from:'front', n:2}, {at:1.5, type:'bong', from:'right', n:1, cue:true}, {afterClear:true, from:'back', n:1, cue:true}, {afterClear:true, from:'front', n:3}]`. Rules: player always sees where each enemy comes from; side/back entries are announced (footstep sound from that side + camera glance 0.5 s before they appear); max 3 alive at once in L1–L4, 4 later.
- Rewrite every level's encounters (L1–L8) in this format, following the pattern the user described: approach → one from the side → clear → one from behind → a group in front.
- **Hit at the feet:** an enemy within 1.4 m is always hittable: its hit capsule extends down to the floor and the weapon target range extends downward (y to −0.45) when the look pitches down. Enemies stop at 1.3 m, never inside the player.
- **Bóng nhiễu:** light invisibility: far away it is ~85% transparent (dithered, not soft alpha), flickers a static-texture frame every 1–2 s; when it winds up an attack it becomes fully visible; always hittable even while faint.
Done when: [ ] every level uses beats; no enemy appears without a visible entry or a cue · [ ] bot test: an enemy standing at 1.3 m directly below eye line gets hit by a downward swipe
Model: Sonnet 5.5 · medium
Deploy: yes · Screenshots: ≤3

## P29 · Sửa cảm giác cầm & chém [TODO]
Feedback: after wild swiping the weapon drifts far from the finger; touching the screen already counts as a slash.
Read: src/combat/weapon.ts, src/combat/feel.ts, src/combat/swingRot.ts, src/combat/sweep.ts
Do:
- **No drift:** weapon target = anchor + gain(curve) × (finger − touchDownPoint), anchor reset on every touch-down, target clamped to the range; spring state reset to the target on touch-down if the error > 0.15 m; on release return to rest. Test: 200 random wild swipes, then hold still → weapon within 3 cm of the mapped point.
- **Touch ≠ slash:** touch-down = grip/ready only (no damage). A slash needs finger travel ≥ 4% of screen height within 120 ms AND tip speed over the threshold. Damage sweep is off until then. The raise animation on touch-down must not hit anything.
Done when: [ ] both unit tests pass · [ ] tapping an enemy does no damage; a short flick does
Model: Sonnet 5.5 · medium
Deploy: no · Screenshots: 0

## P30 · Boss 1: công bằng, dễ đọc, có di chuyển [TODO]
Feedback: shield ugly; can't tell where throws go; attacks too fast to block; boss moves but the player doesn't; reading the tutorial while fighting is hard.
Read: docs/spec/combat.md#6, src/bosses/gac*, src/scenes/boss1.ts, src/ui/combatPad.ts
Do:
- Remove the glass shield (and phase-2 shatter). Phase 2 change = faster combos + đập đất.
- **Teaching pause:** the first time each attack type appears, freeze at 0.05× right before impact, show the one-line prompt + pulse the correct button, resume only when the player presses it (or after 6 s). Second time: 0.3× slow-mo. After that: real time.
- **Readable timing:** all wind-ups ×1.6 in phase 1, ×1.3 phase 2, ×1.0 phase 3. Đỡ window 150→260 ms (Phản đòn perfect window stays 150 ms). Every wind-up has a sound + the weapon/arm held still for 250 ms at the top.
- **Throws readable:** the object is lifted on one side, flies on a visible arc, a hard-edged light bar flashes on the screen edge of the side it will hit + 0.4× slow-mo for 0.4 s; Né to the other side or slash it.
- **Player moves:** hold ‹ › = strafe around the ring (2 m/s, camera keeps the boss centred); tap = Né. The boss repositions but stays within a fair distance band (1.8–3.5 m); he only rushes from > 3.5 m.
Done when: [ ] headless bot wins with only Đỡ, and with only Né · [ ] each attack's first appearance pauses with the right prompt · [ ] screenshots: throw telegraph, teaching pause
Model: Sonnet 5.5 · high — fight fairness has failed twice; spec is exact
Deploy: yes · Screenshots: ≤3

## P31 · Hoàn tất kiểm tra + APK [TODO]
Read: P26 "Left" notes in docs/PROGRESS.md
Do: finish P25/P26 leftovers (boss2 bot, Vô tận hooks, L7 waves), run the bot through L1→L8 + Vô tận at Thấp and Cao after P27–P30, fix what breaks, release APK.
Done when: [ ] bot completes the chapter at both tiers with 0 errors
Model: Sonnet 5.5 · medium
Deploy: yes · APK: yes · Screenshots: ≤3
