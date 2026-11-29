# Hue Hush: notes
**Concept:** a gecko on a night-time lodge carpet of 9 colour bands whose hues drift. Lantern beams are announced (warn) then flash; inside the beam with a hue that doesn't match the floor under you = lose a heart (3 hearts). Dodge by moving out, or match by turning the colour dial. Crumbs give combo points (combo only grows while camouflaged). Spec: `progress/ideas/2026-11-29-hue-hush.md`.
**State:** playable, endless mode, persisted high score (`arcade:best:hue-hush`).
**Controls:** ←/→ move, ↑/↓ turn dial, Space start/restart, M mute. Touch: drag to move, hold the 🎨 buttons (only shown on coarse pointers).
**Tech:** rules in `logic.ts` (hue circle maths, beams, crumbs, ramps: tolerance, interval, warn time, beam count, drift). `game.ts` renders with flat planes; gecko colour uses the same HSV function as the floor so a match really looks matched. Test hooks via `command('start'|'match'|'mismatch'|'beam')`. `?seed=N` fixes the seed.
**Next steps:** decoy lanterns, patterned carpets / colour-blind pattern mode, daily seed, ambient music, gecko tongue-flick animation.
**Known issues:** the HUD stats row overlaps the Back link on very narrow phones (shared HUD CSS); hue buttons not shown on desktop with a mouse (keyboard works).
**Assets:** none, all procedural.
