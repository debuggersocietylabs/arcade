# 2026-12-02 · New game: Plaza Rinse (3D pressure-washing)

**Type:** daily-new-game · **Games touched:** plaza-rinse

## What was done
- Researched (PC Gamer and Outlook India on the cozy/satisfying-task boom, Discord indie chart, Twinkl solstice date); spec in `progress/ideas/2026-12-02-plaza-rinse.md`.
- Pure logic with unit tests (tank, grime, walkers, complaints, bot balance on 6 seeds, idle loses), scene from library assets (sunset HDRI, PBR textures, lamps, bench, bin, hydrant, fir, gardener, four walkers with retargeted walk), WebAudio, keyboard/mouse/touch, e2e.
- Found and fixed: retargeted animations did nothing because `fit()` renamed bones (use identity names); phone view wasted space (portrait camera pans with the nozzle); hard-edged lamp pools (radial gradient).
- Screenshots at 1280x720 and 390x844 checked (start, play, over).

## State left behind
- Playable. Known gaps in NOTES.md. Note for other games: Long Exposure's `fit()` has the same bone-renaming issue (its stargazer stays in a rest pose).
