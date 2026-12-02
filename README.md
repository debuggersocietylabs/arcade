# Arcade

A growing collection of browser games (2D and 3D) built with **Babylon.js, TypeScript and Vite**, published with GitHub Pages.
Live site: https://debuggersocietylabs.github.io/arcade/ (after you finish [SETUP.md](SETUP.md)).

```bash
npm ci
npm run dev                 # http://localhost:5173
npm run new-game -- my-game --type 2d --title "My Game"
npm run check               # typecheck + unit tests + build + browser smoke tests
```

Adding a game = adding a folder under `games/`. It is built, tested and listed on the landing page automatically.
See [CLAUDE.md](CLAUDE.md) for conventions, [SETUP.md](SETUP.md) for GitHub Pages and scheduled Claude tasks, and `progress/` for the work queue and history.

| Game | Type | |
| --- | --- | --- |
| Neon Runner | 3D | Synthwave lane runner |
| Harbor City | 3D | Open-world city sandbox (work in progress, improved daily) |
| Echo Bat | 2D | Sonar-pinged cave flight: light the walls with echoes, fly blind |
| Hue Hush | 2D | Gecko camouflage: match the drifting carpet colour or dodge sweeping lantern beams |
| Pulse Pup | 2D | Gravity-pulse sheepdog: pull and push fluffy puffs into the pen, dodge ponds |
| Detour Duty | 3D | Road-crew traffic control: drop cones to steer cars around sudden sinkholes and keep ambulances moving |
| Long Exposure | 3D | Meteor photography: hold the shutter to stack Geminid streaks on one plate, but close it before headlights ruin the shot |
| Plaza Rinse | 3D | Pressure-wash a snowy plaza before the lamps come on while commuters tramp slush across it; never soak a passer-by |
| Snowdrift Shift | 3D | Snowplough sandbox: shove drifts off the road, merge them into heavy giants for big points, do not get snowed in |
