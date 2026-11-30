// Falling snow on a full-screen canvas. Skipped if the visitor prefers reduced motion.
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const canvas = document.getElementById('snow');
  const ctx = canvas.getContext('2d');
  let w, h, flakes;

  function resize() {
    const dpr = devicePixelRatio || 1;
    w = innerWidth; h = innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.min(180, Math.round((w * h) / 9000));
    flakes = Array.from({ length: count }, () => newFlake(true));
  }

  function newFlake(randomY) {
    const r = 1 + Math.random() * 3;
    return {
      x: Math.random() * w,
      y: randomY ? Math.random() * h : -r,
      r,
      speed: 0.4 + r * 0.35,        // bigger flakes fall faster, which reads as depth
      sway: 0.5 + Math.random() * 1.5,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.4 + Math.random() * 0.5,
    };
  }

  function tick(t) {
    ctx.clearRect(0, 0, w, h);
    for (const f of flakes) {
      f.y += f.speed;
      f.x += Math.sin(t / 1500 + f.phase) * f.sway * 0.4;
      if (f.y > h + f.r) Object.assign(f, newFlake(false), { x: Math.random() * w });
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,255,255,${f.alpha})`;
      ctx.fill();
    }
    requestAnimationFrame(tick);
  }

  addEventListener('resize', resize);
  resize();
  requestAnimationFrame(tick);
})();
