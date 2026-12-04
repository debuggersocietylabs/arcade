import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Plugin } from 'vite';
import type { GameManifest } from '../src/shared/types';

const origin = new URL(process.env.ARCADE_SITE_URL ?? 'https://debuggersocietylabs.github.io/arcade/');
if (!origin.pathname.endsWith('/')) origin.pathname += '/';

const featured = ['harbor-city', 'last-sightline'];
const howTo: Record<string, [string, string]> = {
  'harbor-city': [
    'Walk to a nearby vehicle and press E to get in. Find jobs marked around the city, then follow the destination marker to get paid. Use your earnings for garage upgrades.',
    'On foot, double-tap W and keep it held to sprint. Double-click and hold to aim, or toggle aiming with V. Press Space on foot to fire, Q or 1–4 to select a weapon, and R to reload. While driving, hold Space to brake before getting out. The touch overlay replaces the movement keys and vehicle controls.',
  ],
  'last-sightline': [
    'Press Play for an endless rooftop pursuit. Stop armed suspects fleeing through a crowded Harbor City plaza and beat your saved high score. One civilian killed or three suspects escaped ends the game.',
    'Move the reticle with your mouse or arrow keys. Hold the mouse or trackpad button to scope, or toggle the scope with Z. Press Space to fire while scoped. On touch, tap a suspect or the diamond above them while scoped.',
  ],
  'detour-duty': [
    'Place cones in lanes approaching sinkholes to divert cars. Move the cones when a new hole opens, and always leave a clear route for ambulances.',
    'Use 1–5 to toggle a cone in that lane. On touch, tap the lane directly.',
  ],
  'echo-bat': [
    'Send a sonar ping to reveal the outline of the cave. Remember the next bend as the echo fades and keep clear of the walls.',
    'Steer up and down, then press Space when you need another look. On touch, drag to steer and tap to ping.',
  ],
  'hue-hush': [
    'Match the carpet’s current color before a lantern sweeps over you, or move clear of its beam. Keep changing color as the carpet shifts.',
    'Use left and right to move and up and down to cycle colors. On touch, drag to move and hold the color buttons.',
  ],
  'long-exposure': [
    'Aim at the meteor shower and hold the shutter to stack streaks in your photograph. Release it when headlights pass through the frame.',
    'Use the arrows or WASD to aim and hold Space to expose. On touch, drag the sky and use the shutter button.',
  ],
  'neon-runner': [
    'Switch lanes to dodge obstacles, jump over barriers, and collect coins as the highway gets faster.',
    'Use left and right or A and D to switch lanes. Press Space to jump. On touch, swipe to change lanes and tap to jump.',
  ],
  'plaza-rinse': [
    'Wash away slush before the evening lamps turn on. Watch where pedestrians are going and release the trigger before they cross your spray.',
    'Hold the mouse button to spray, or aim with WASD and hold Space. On touch, drag over the plaza to spray.',
  ],
  'pulse-pup': [
    'Pull the cloud-puffs together, then push them toward the pen. Give ponds a wide berth while you herd.',
    'Use Space or Z to pull and X or Shift to push. On touch, drag to steer and use the Pull and Push buttons.',
  ],
  'snowdrift-shift': [
    'Drive the plough into snowdrifts and push them off the road. Combine smaller drifts for a higher score, and reverse if you get boxed in.',
    'Use the arrows to steer, accelerate, or reverse. On touch, hold a finger in the direction you want to drive.',
  ],
};

const escape = (value: string) => value.replace(/[&<>"']/g, (char) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!);
const url = (path = '') => new URL(path, origin).href;
const guide = (slug: string) => `guide/${slug}/`;
const title = 'Arcade | Free Browser Games';
const description = 'Play free browser games with no download. Explore Harbor City, track fleeing suspects in Last Sightline, or try a quick puzzle, driving game, or arcade challenge.';

function metadata(pageTitle: string, summary: string, path = '', image?: string): string {
  const values: [string, string][] = [
    ['description', summary], ['og:title', pageTitle], ['og:description', summary],
    ['og:type', 'website'], ['og:url', url(path)], ['og:site_name', 'Arcade'],
    ['twitter:card', image ? 'summary_large_image' : 'summary'],
  ];
  if (image) values.push(['og:image', url(image)]);
  return `<title>${escape(pageTitle)}</title><link rel="canonical" href="${escape(url(path))}">` +
    values.map(([key, value]) => `<meta ${key.startsWith('og:') ? 'property' : 'name'}="${key}" content="${escape(value)}">`).join('');
}

function masthead(prefix: string): string {
  return `<header class="top"><a class="wordmark" href="${prefix}"><span aria-hidden="true">▦</span> Arcade</a>
    <nav aria-label="Arcade"><a href="${prefix}#featured">Featured</a><a href="${prefix}#explore">All games</a></nav></header>`;
}

const footer = `<footer><span>Arcade</span><a href="https://github.com/debuggersocietylabs/arcade">Source code</a>
  <a href="https://debuggersocietylabs.github.io/arcade-assets/CREDITS.md">Asset credits</a></footer>`;

function imageFor(game: GameManifest, path: string): string {
  return `<img src="${path}" width="1200" height="675" alt="${game.slug === 'harbor-city' ? 'A street in Harbor City with traffic and downtown towers' : 'A rooftop view over the Last Sightline city plaza with pedestrians and traffic'}">`;
}

function homepage(games: GameManifest[], images: Record<string, string>): string {
  const card = (game: GameManifest, prominent = false) => `<a class="card${prominent ? ' feature' : ''}" href="./${guide(game.slug)}" data-game="${game.slug}" style="--accent:${escape(game.color)}">
    ${prominent && images[game.slug] ? imageFor(game, `./${images[game.slug]}`) : `<span class="game-icon" aria-hidden="true">${escape(game.emoji)}</span>`}
    <div class="card-text"><h3>${escape(game.title)}</h3>${game.status === 'wip' ? '<span class="status">In development</span>' : ''}<p>${escape(game.description)}</p><span class="card-action">Game guide <span aria-hidden="true">↗</span></span></div></a>`;
  const primary = featured.flatMap(slug => games.filter(game => game.slug === slug));
  return `${masthead('./')}
  <main id="games"><div class="intro"><h1>Free browser games</h1><p>Explore an open-world city, take on rooftop missions, or find a quick arcade challenge. Play directly in your browser.</p></div>
  <section id="featured" aria-labelledby="featured-title"><h2 id="featured-title">Featured games</h2><div class="grid featured">${primary.map(game => card(game, true)).join('')}</div></section>
  <section id="explore" aria-labelledby="explore-title"><h2 id="explore-title">Explore more</h2><div class="grid catalog">${games.filter(game => !featured.includes(game.slug)).map(game => card(game)).join('')}</div></section></main>${footer}`;
}

function details(game: GameManifest, image?: string): string {
  const name = escape(game.title);
  const instructions = howTo[game.slug] ?? [game.description, game.controls];
  const path = guide(game.slug);
  const play = `../../games/${game.slug}/`;
  const structured = JSON.stringify({
    '@context': 'https://schema.org', '@type': 'VideoGame', name: game.title, description: game.description,
    url: url(path), playMode: 'https://schema.org/SinglePlayer', gamePlatform: 'Web browser',
    ...(image ? { image: url(image) } : {}),
  }).replaceAll('<', '\\u003c');
  return `<!doctype html><html lang="en"><head><meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    ${metadata(`${game.title} | Free Browser Game`, game.description, path, image)}
    <link rel="stylesheet" href="../../arcade.css"><script type="application/ld+json">${structured}</script></head>
    <body>${masthead('../../')}<main class="guide" style="--accent:${escape(game.color)}">
    <a class="back" href="../../">← All games</a>
    <div class="guide-intro"><div><h1>${name}</h1><p>${escape(game.description)}</p>
    <a class="play" href="${play}">Play ${name} <span aria-hidden="true">→</span></a></div>
    ${image ? imageFor(game, `../../${image}`) : ''}</div>
    <section class="instructions"><h2>How to play</h2><p>${escape(instructions[0])}</p><h2>Controls</h2>
    <p>${escape(instructions[1])}</p><p class="legend">${escape(game.controls)}</p></section>
    </main>${footer}</body></html>`;
}

export function arcadePages(root: string): Plugin {
  const games = () => readdirSync(resolve(root, 'games'), { withFileTypes: true })
    .filter(entry => entry.isDirectory() && !entry.name.startsWith('_'))
    .flatMap(({ name }) => {
      const path = resolve(root, 'games', name, 'game.json');
      if (!existsSync(path) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name)) return [];
      const game = JSON.parse(readFileSync(path, 'utf8')) as GameManifest;
      return game.slug === name ? [game] : [];
    }).sort((a, b) => b.added.localeCompare(a.added) || a.title.localeCompare(b.title));
  const images = () => Object.fromEntries(featured.flatMap(slug => {
    const path = `screenshots/${slug}.webp`;
    return existsSync(resolve(root, 'public', path)) ? [[slug, path]] : [];
  }));
  return {
    name: 'arcade-pages',
    transformIndexHtml(html, context) {
      if (context.filename !== resolve(root, 'index.html')) return html;
      const artwork = images();
      return html.replace('<!-- arcade-metadata -->', metadata(title, description, '', artwork[featured[0]!]))
        .replace('<!-- arcade-content -->', homepage(games(), artwork));
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = new URL(req.url ?? '/', 'http://localhost').pathname;
        const match = /^\/guide\/([a-z0-9-]+)(?:\/(?:index\.html)?)?$/.exec(path);
        if (!match) return next();
        const game = games().find(g => g.slug === match[1]);
        if (!game) return next();
        if (!path.endsWith('/') && !path.endsWith('/index.html')) {
          res.writeHead(308, { Location: `${path}/` });
          return res.end();
        }
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.end(details(game, images()[game.slug]));
      });
    },
    generateBundle() {
      const catalog = games();
      const artwork = images();
      for (const game of catalog) {
        this.emitFile({ type: 'asset', fileName: `${guide(game.slug)}index.html`, source: details(game, artwork[game.slug]) });
      }
      const urls = ['', ...catalog.map(game => guide(game.slug))].map(path => `  <url><loc>${escape(url(path))}</loc></url>`);
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n` });
    },
  };
}
