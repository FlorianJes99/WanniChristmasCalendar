// Draws one cute, individual gift per door as an inline SVG.
// Everything is derived from the door number, so a gift looks the same on every visit.
(() => {
  const INK = '#3b2a50'; // outline + face color

  const SCHEMES = [
    { body: '#ffc2a1', lid: '#f7a27d', ribbon: '#d63a64', pat: '#fff0e6' }, // peach + raspberry
    { body: '#a8e6cf', lid: '#7fd1b0', ribbon: '#ff6f61', pat: '#e8fff6' }, // mint + coral
    { body: '#c9b6f2', lid: '#ad98e6', ribbon: '#ffd966', pat: '#efe8ff' }, // lilac + butter
    { body: '#ffe29a', lid: '#f6cf6a', ribbon: '#2a9d8f', pat: '#fff6d6' }, // butter + teal
    { body: '#9fd3f5', lid: '#7bbbe8', ribbon: '#e63946', pat: '#e6f5ff' }, // sky + cherry
    { body: '#f7a8c4', lid: '#ee86aa', ribbon: '#fff3d6', pat: '#ffe3ee' }, // rose + cream
    { body: '#fff1d6', lid: '#f1dcb0', ribbon: '#2f7d5b', pat: '#ffffff' }, // cream + pine
    { body: '#d9486a', lid: '#bf3558', ribbon: '#ffd966', pat: '#f27a93' }, // cranberry + gold
  ];

  const SHAPES = {
    box:  { x: 18, y: 46, w: 64, h: 44, rx: 7,  lidX: 13, lidY: 35, lidW: 74, lidH: 15, face: 68 },
    tall: { x: 24, y: 34, w: 52, h: 56, rx: 8,  lidX: 19, lidY: 23, lidW: 62, lidH: 14, face: 62 },
    wide: { x: 12, y: 52, w: 76, h: 38, rx: 10, lidX: 8,  lidY: 41, lidW: 84, lidH: 14, face: 71 },
    tin:  { x: 20, y: 46, w: 60, h: 44, rx: 16, lidX: 16, lidY: 36, lidW: 68, lidH: 14, face: 67 },
    ball: { ball: true, lidY: 33, face: 64 },
  };
  const SHAPE_KEYS = ['box', 'tall', 'ball', 'wide', 'tin'];
  const PATTERNS = ['solid', 'stripes', 'dots', 'diag', 'stars', 'checks'];

  function rng(seed) { // mulberry32
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const f = (v) => v.toFixed(1);

  function star(cx, cy, outer, inner) {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? outer : inner;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      pts.push(`${f(cx + r * Math.cos(a))},${f(cy + r * Math.sin(a))}`);
    }
    return pts.join(' ');
  }

  function sparkle(cx, cy, r) { // four-pointed twinkle
    const k = r * 0.3;
    return `<polygon points="${cx},${cy - r} ${f(cx + k)},${f(cy - k)} ${cx + r},${cy} ${f(cx + k)},${f(cy + k)} ${cx},${cy + r} ${f(cx - k)},${f(cy + k)} ${cx - r},${cy} ${f(cx - k)},${f(cy - k)}" fill="#ffd25e" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round"/>`;
  }

  function eyes(style) {
    const hi = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="none"/>`;
    if (style === 1) // tall ovals
      return `<ellipse cx="-12" cy="0" rx="2.8" ry="4" stroke="none"/><ellipse cx="12" cy="0" rx="2.8" ry="4" stroke="none"/>${hi(-12.8, -1.8, 1)}${hi(11.2, -1.8, 1)}`;
    if (style === 2) // big shiny
      return `<circle cx="-12" cy="0" r="4.4" stroke="none"/><circle cx="12" cy="0" r="4.4" stroke="none"/>${hi(-13.4, -1.6, 1.5)}${hi(10.6, -1.6, 1.5)}${hi(-10.6, 1.6, 0.8)}${hi(13.4, 1.6, 0.8)}`;
    return `<circle cx="-12" cy="0" r="3.3" stroke="none"/><circle cx="12" cy="0" r="3.3" stroke="none"/>${hi(-13, -1.2, 1.1)}${hi(11, -1.2, 1.1)}`;
  }

  function mouth(style) {
    const line = 'fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"';
    if (style === 1) return `<path d="M-6 4 Q-3 9 0 4 Q3 9 6 4" ${line}/>`;                 // cat mouth
    if (style === 2) return `<path d="M-4.5 3.5 Q0 12 4.5 3.5 Z" stroke-width="1.6" stroke-linejoin="round"/>`; // open smile
    if (style === 3) return `<ellipse cx="0" cy="6" rx="2" ry="2.6" stroke="none"/>`;       // tiny "o"
    return `<path d="M-5 4 Q0 10 5 4" ${line}/>`;                                          // smile
  }

  function gift(n) {
    const r = rng(n * 7919 + 13);
    const scheme = SCHEMES[(n * 3) % SCHEMES.length];
    const s = SHAPES[SHAPE_KEYS[(n * 7 + (n >> 2)) % SHAPE_KEYS.length]];
    const pattern = PATTERNS[(n * 5 + (n >> 3)) % PATTERNS.length];
    const tilt = f(r() * 6 - 3);
    const eyeStyle = Math.floor(r() * 3);
    const mouthStyle = Math.floor(r() * 4);

    const bodyEl = (attrs) => s.ball
      ? `<circle cx="50" cy="62" r="30" ${attrs}/>`
      : `<rect x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" rx="${s.rx}" ${attrs}/>`;

    const patDefs = {
      stripes: `<pattern id="p${n}" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="7" height="14" fill="${scheme.pat}"/></pattern>`,
      dots: `<pattern id="p${n}" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r="2.6" fill="${scheme.pat}"/><circle cx="12" cy="12" r="2.6" fill="${scheme.pat}"/></pattern>`,
      diag: `<pattern id="p${n}" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="12" fill="${scheme.pat}"/></pattern>`,
      stars: `<pattern id="p${n}" width="20" height="20" patternUnits="userSpaceOnUse"><polygon points="${star(10, 10, 4.5, 2)}" fill="${scheme.pat}"/></pattern>`,
      checks: `<pattern id="p${n}" width="16" height="16" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="${scheme.pat}"/><rect x="8" y="8" width="8" height="8" fill="${scheme.pat}"/></pattern>`,
    };

    const topY = s.lidY;
    const stroke = `stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"`;
    const highlight = s.ball
      ? `<path d="M31 56 Q33 48 40 45" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".6"/>`
      : `<path d="M${s.x + 7} ${s.y + 9} v10" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".6"/>`;
    const lid = s.ball ? '' :
      `<rect x="${s.lidX}" y="${s.lidY}" width="${s.lidW}" height="${s.lidH}" rx="5" fill="${scheme.lid}" ${stroke}/>` +
      `<rect x="44" y="${s.lidY}" width="12" height="${s.lidH}" fill="${scheme.ribbon}" ${stroke}/>`;
    const bow =
      `<ellipse cx="40" cy="${topY - 5}" rx="10" ry="6.5" transform="rotate(-20 40 ${topY - 5})" fill="${scheme.ribbon}" ${stroke}/>` +
      `<ellipse cx="60" cy="${topY - 5}" rx="10" ry="6.5" transform="rotate(20 60 ${topY - 5})" fill="${scheme.ribbon}" ${stroke}/>` +
      `<circle cx="50" cy="${topY - 3}" r="4.5" fill="${scheme.ribbon}" ${stroke}/>`;
    const tag =
      `<path d="M54 ${topY - 4} Q64 ${topY - 12} 77 12" fill="none" stroke="${INK}" stroke-width="1.5"/>` +
      `<g transform="rotate(10 86 17)"><rect x="72" y="6" width="28" height="22" rx="5" fill="#fff6e3" ${stroke}/>` +
      `<circle cx="77" cy="11" r="1.8" fill="${INK}"/>` +
      `<text x="88" y="22.5" font-size="15" font-weight="800" text-anchor="middle" fill="${INK}">${n}</text></g>`;
    const face =
      `<g transform="translate(50 ${s.face})" fill="${INK}" stroke="${INK}">` +
      `<g class="e-normal">${eyes(eyeStyle)}</g>` +
      `<g class="e-sleep" fill="none" stroke-width="2.4" stroke-linecap="round"><path d="M-16 0 Q-12 4 -8 0"/><path d="M8 0 Q12 4 16 0"/></g>` +
      `<g class="e-happy" fill="none" stroke-width="2.4" stroke-linecap="round"><path d="M-16 2 Q-12 -3 -8 2"/><path d="M8 2 Q12 -3 16 2"/></g>` +
      `<ellipse cx="-19" cy="6" rx="4.5" ry="3" fill="#ff8fa3" opacity=".75" stroke="none"/>` +
      `<ellipse cx="19" cy="6" rx="4.5" ry="3" fill="#ff8fa3" opacity=".75" stroke="none"/>` +
      mouth(mouthStyle) + `</g>`;
    const sparks = `<g class="spark">${sparkle(10, 32, 6)}${sparkle(5, 52, 3.5)}${sparkle(93, 58, 4.5)}</g>`;

    return `<svg viewBox="0 0 100 100" aria-hidden="true" style="--tilt:${tilt}deg">` +
      (patDefs[pattern] ? `<defs>${patDefs[pattern]}</defs>` : '') +
      `<ellipse cx="50" cy="94" rx="32" ry="4" fill="#000" opacity=".22"/>` +
      bodyEl(`fill="${scheme.body}" ${stroke}`) +
      (patDefs[pattern] ? bodyEl(`fill="url(#p${n})" opacity=".7"`) : '') +
      highlight + lid + bow + tag + face + sparks + `</svg>`;
  }

  window.giftSvg = gift;
})();
