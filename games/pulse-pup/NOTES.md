# Pulse Pup

## Concept
Top-down 2D herding toy. A pup with a gravity pulse (hold PULL / hold PUSH, shared energy meter) herds fluffy puffs into a pen before the timer ends. Ponds splash puffs back to the far side and cost 2.5s. Clearing a field starts the next, bigger one.

## State
Playable. Logic (`logic.ts`, 12 unit tests incl. fairness over many seeds + a herding bot), WebAudio sfx (`audio.ts`), keyboard + touch (drag joystick, PULL/PUSH buttons), e2e test. No assets (procedural).

## Next steps
1. Wind gusts and fence segments as obstacles; daily seed.
2. Puff-puff flocking (they currently ignore each other).
3. Colour-coded puffs that need different pulse types.

## Technical notes
- Camera auto-fits so the 18-unit-wide meadow is always visible (portrait phones zoom out).
- Test hooks via `command()`: `start`, `win-level`, `timeout`.

## Known issues
- HUD stats overlap the Back link on very narrow screens (shared CSS).
