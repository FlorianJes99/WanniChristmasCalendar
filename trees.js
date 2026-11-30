// Draws a row of small Christmas trees standing on the snow drift.
// Positions and sizes come from a fixed seed, so the scene looks the same on every visit.
(() => {
  const TREE_SEED = 7; // change for a different arrangement
  const holder = document.getElementById('trees');
  if (!holder) return;

  function seededRandom(seed) { // mulberry32
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const LIGHTS = ['#ff4d5e', '#ffd25e', '#6bb8ff', '#ffffff'];
  const ORNAMENTS = [[26, 34], [36, 30], [22, 56], [38, 52], [18, 80], [32, 76], [42, 82]];

  function starPoints(cx, cy, outer, inner) {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? outer : inner;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      pts.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`);
    }
    return pts.join(' ');
  }

  function treeSvg(rand) {
    const orns = ORNAMENTS.map(([x, y]) => {
      const color = LIGHTS[Math.floor(rand() * LIGHTS.length)];
      const delay = (rand() * 2).toFixed(2);
      return `<circle class="orn" cx="${x}" cy="${y}" r="2.4" fill="${color}" style="animation-delay:-${delay}s"/>`;
    }).join('');
    return `<svg viewBox="0 0 60 100" width="100%" height="100%" aria-hidden="true">
      <rect x="24" y="88" width="12" height="12" fill="#5a3b22"/>
      <polygon points="30,48 4,90 56,90" fill="#1d4f3a"/>
      <polygon points="30,28 8,68 52,68" fill="#276b4d"/>
      <polygon points="30,8 12,46 48,46" fill="#2f7f5a"/>
      <polygon points="30,8 24.6,19.4 27.5,21 30,18.5 32.5,21 35.4,19.4" fill="#f4f8fb"/>
      <polygon points="30,28 23.4,40 26.5,42 30,39 33.5,42 36.6,40" fill="#f4f8fb"/>
      <polygon points="30,48 22.2,60.6 25.5,62.5 30,59 34.5,62.5 37.8,60.6" fill="#f4f8fb"/>
      ${orns}
      <polygon points="${starPoints(30, 7, 6, 2.5)}" fill="#ffd25e"/>
    </svg>`;
  }

  function render() {
    const rand = seededRandom(TREE_SEED);
    const count = Math.max(5, Math.min(16, Math.round(innerWidth / 110)));
    const trees = [];
    for (let i = 0; i < count; i++) {
      const depth = rand();                       // 0 = front, 1 = back
      const x = ((i + 0.2 + rand() * 0.6) / count) * 100;
      const height = 120 - depth * 50;            // trees further back are smaller
      const bottom = 6 + depth * 26;              // ...and stand higher up the drift
      trees.push({ x, height, bottom, depth, svg: treeSvg(rand) });
    }
    trees.sort((a, b) => b.depth - a.depth);      // back ones first, so front ones overlap them
    holder.innerHTML = trees.map((t) =>
      `<div style="position:absolute;left:${t.x.toFixed(1)}%;bottom:${t.bottom.toFixed(0)}px;` +
      `height:${t.height.toFixed(0)}px;aspect-ratio:3/5;transform:translateX(-50%)">${t.svg}</div>`
    ).join('');
  }

  let timer;
  addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(render, 150); });
  render();
})();
