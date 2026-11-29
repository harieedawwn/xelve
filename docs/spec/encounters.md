# Encounter scripts — Chapter 1 (authored by the manager; implement exactly, tune numbers only)

## Rules
- A level = walk segments + **stops**. At a stop the body halts, enemies arrive in **beats**, never all at once.
- Beat triggers: `t+X` (seconds after the stop starts), `alive≤N` (when N or fewer remain), `clear` (all dead).
- `from`: `front` (walks in from far ahead, visible ≥2 s before reaching you), `doorN` (walks out of door N), `left`/`right` (enters from the side edge, 2.5 m out), `back` (from behind).
- `left/right/back` ALWAYS get a cue: footsteps on that side 0.6 s before, then the camera turns to it (≤140°/s). Back entries: body turns to face them, then turns back after they die.
- Max alive: L1–L2 = 2, L3–L4 = 3, L6–L7 = 4. If a beat would exceed it, it waits.
- After a stop is cleared: 0.6 s breath, then walk. Walk segments are 5–9 m (≈3–4 s at 2 m/s); no empty walk > 10 m.
- A new enemy type is always introduced **alone, from the front**, first.
- Doors: use the room's existing door indices; if a door doesn't exist near that stop, use `front`.

Format: `S1 @8 m` = stop 1 at rail distance 8.

## L1 · Hành lang (Bóng only, learn to swipe)
- S1 @7: `t+0 front bong` → `clear` → walk.
- S2 @14: `t+0 door0 bong` · `t+2.5 front bong` → `clear`.
- S3 @21: `t+0 front bong ×2 (1 s apart)` · `alive≤1 right bong` (cue) → `clear`.
- S4 @28: `t+0 back bong` (cue, body turns) → `clear` → turn forward · `t+0 front bong ×2` → `clear` → exit door.

## L2 · Văn phòng (Bóng, more pressure)
- S1 @7: `t+0 door0 bong` · `t+1.5 door1 bong` → `clear`.
- S2 @14: `t+0 front bong ×2` · `alive≤1 left bong` (cue) · `alive≤1 front bong` → `clear`. Pickup page (Xưởng 3×3) right after.
- S3 @23: `t+0 back bong` (cue) → `clear` · `t+0 front bong ×3 (0.8 s apart)` → `clear`.
- S4 @33: `t+0 door4 bong` · `t+1 door5 bong` · `alive≤1 right bong` · `alive≤1 front bong` → `clear` → exit.

## L3 · Cầu thang (introduce Bóng chạy)
- S1 @6: `t+0 front chay` (alone, teaches its leap) → `clear`.
- S2 @13: `t+0 front bong` · `t+2 front chay` · `alive≤1 door1 bong` → `clear`. Pickup Chì.
- Run segment @16–24: speed 3 m/s, `@19 front chay` attacks while running (no stop).
- S3 @26: `t+0 back chay` (cue) → `clear` · `t+0 front bong ×2` · `alive≤2 right chay` (cue) → `clear`. Pickup Nhôm.
- S4 @36: `t+0 front chay ×2 (1.5 s apart)` · `alive≤1 door3 bong ×2` → `clear` → exit.

## L4 · Con hẻm (introduce Bóng nhiễu)
- S1 @8: `t+0 front nhieu` (alone) → `clear`.
- S2 @15: `t+0 door1 bong` · `t+1.5 front nhieu` · `alive≤1 left bong` (cue) → `clear`. Pickup Magie.
- S3 @24: `t+0 front nhieu ×2 (2 s apart)` · `alive≤1 back bong` (cue) → `clear`.
- S4 @34: `t+0 front bong ×2` · `alive≤2 right nhieu` (cue) · `alive≤1 front chay` → `clear` → exit.

## L5 · Boss 1 (see combat.md#6 / P29). No extra enemies.

## L6 · Đường cái (introduce Bóng khiên; heavy hits matter)
- S1 @8: `t+0 front khien` (alone) → `clear`.
- S2 @16: `t+0 front bong ×2` · `alive≤1 door2 khien` → `clear`. Pickup Bản vẽ Búa.
- S3 @25: `t+0 left chay` (cue) · `t+1.5 front khien` · `alive≤1 front bong ×2` → `clear`. Pickup Cao su.
- S4 @34: `t+0 back bong` (cue) → `clear` · `t+0 front khien ×2 (2 s apart)` · `alive≤2 right nhieu` (cue) → `clear`. Pickup Lưới 8×8.
- S5 @43: `t+0 front chay ×2` · `alive≤1 front khien` · `alive≤1 front bong ×2` → `clear` → exit.

## L7 · Bãi đỗ xe (mix, highest density; Bóng vỡ = normal-size, no splitting)
- S1 @8: `t+0 front vo` (alone) → `clear`.
- S2 @15: `t+0 door0 bong` · `t+1 front vo` · `alive≤2 right chay` (cue) · `alive≤1 front khien` → `clear`. Pickup Đá khô.
- S3 @25: `t+0 front nhieu ×2` · `alive≤1 back vo` (cue) · `alive≤1 front bong ×2` → `clear`.
- S4 @34: `t+0 left khien` (cue) · `t+2 front vo ×2` · `alive≤2 front chay` · `alive≤1 right bong` (cue) → `clear`.
- S5 @43: `t+0 front khien ×2` · `alive≤2 front vo` · `alive≤1 back chay` (cue) · `alive≤1 front bong ×2` → `clear` → exit (to Boss 2).

## L8 · Boss 2. No extra enemies.
