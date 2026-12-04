const root = document.querySelector<HTMLElement>('.cluster');
if (root) {
  const canvas = root.querySelector('canvas')!;
  const ctx = canvas.getContext('2d')!;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let still = reducedMotion.matches;
  const ready = root.querySelector<HTMLElement>('[data-ready]')!;
  const healedText = root.querySelector<HTMLElement>('[data-healed]')!;
  const colors = ['#ffd23f', '#ff6fae', '#3ee6b0'];
  type Pod = { node: number; slot: number; x: number; y: number; vx: number; vy: number; s: number; vs: number; born: number; color: string };
  type Bit = { x: number; y: number; vx: number; vy: number; life: number; color: string };
  let w = 0, h = 0, now = 0, healed = 0, drained = -1, drainUntil = 0, paused = false, visible = true, frame = 0;
  let mx = -999, my = -999;
  const pods: Pod[] = [], bits: Bit[] = [], pending: { at: number; color: string; from: number }[] = [];

  const nodeBox = (n: number) => { const gap = 10, nw = (w - gap * 4) / 3; return { x: gap + n * (nw + gap), y: h * 0.27, w: nw, h: h * 0.71 }; };
  const control = () => ({ x: w / 2, y: h * 0.09 });
  const place = (node: number, slot: number) => {
    const b = nodeBox(node), cols = 3, rows = 4;
    return { x: b.x + (b.w / cols) * ((slot % cols) + 0.5), y: b.y + 34 + ((b.h - 44) / rows) * (Math.floor(slot / cols) + 0.5) };
  };
  const freeSlot = (avoid: number) => {
    const load = [0, 1, 2].filter((n) => n !== avoid && n !== drained)
      .map((n) => ({ n, used: new Set(pods.filter((p) => p.node === n).map((p) => p.slot)) }))
      .filter((c) => c.used.size < 12).sort((a, b) => a.used.size - b.used.size)[0];
    if (!load) return;
    const slots = [...Array(12).keys()].filter((s) => !load.used.has(s));
    return { node: load.n, slot: slots[Math.floor(Math.random() * Math.min(slots.length, 4))] };
  };
  for (let i = 0; i < 18; i++) {
    const node = i % 3, slot = Math.floor(i / 3);
    pods.push({ node, slot, x: 0, y: 0, vx: 0, vy: 0, s: 1, vs: 0, born: -9999, color: colors[Math.floor(i / 6)] });
  }

  const report = () => {
    ready.textContent = `${pods.length} of 18`;
    healedText.textContent = healed ? `, ${healed} rescheduled` : '';
  };
  const kill = (p: Pod, delay = 650) => {
    pods.splice(pods.indexOf(p), 1);
    if (!still) for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2, v = 1.5 + Math.random() * 3.5;
      bits.push({ x: p.x, y: p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, color: p.color });
    }
    pending.push({ at: now + delay, color: p.color, from: p.node });
    report(); wake();
  };
  const schedule = () => {
    for (let i = pending.length - 1; i >= 0; i--) {
      if (pending[i].at > now && !still) continue;
      const spot = freeSlot(-1);
      if (!spot) continue;
      const c = control();
      const pos = still ? place(spot.node, spot.slot) : c;
      pods.push({ ...spot, x: pos.x, y: pos.y, vx: 0, vy: 0, s: still ? 1 : 0, vs: 0, born: now, color: pending[i].color });
      pending.splice(i, 1); healed++; report();
    }
  };

  function draw() {
    if (w < 100) return;
    ctx.clearRect(0, 0, w, h);
    const c = control();
    ctx.font = '600 12px "Instrument Sans Variable", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let n = 0; n < 3; n++) {
      const b = nodeBox(n), off = n === drained;
      ctx.strokeStyle = '#ffffff38'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(c.x, c.y + 18); ctx.bezierCurveTo(c.x, b.y - 10, b.x + b.w / 2, c.y + 30, b.x + b.w / 2, b.y); ctx.stroke();
      if (!still && !off) for (let k = 0; k < 2; k++) {
        const t = (now / 1700 + k / 2 + n / 7) % 1, u = 1 - t;
        const bz = (a: number, d: number, e: number, f: number) => u * u * u * a + 3 * u * u * t * d + 3 * u * t * t * e + t * t * t * f;
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(bz(c.x, c.x, b.x + b.w / 2, b.x + b.w / 2), bz(c.y + 18, b.y - 10, c.y + 30, b.y), 2.5, 0, 7); ctx.fill();
      }
      ctx.fillStyle = off ? '#0b104a66' : '#ffffff17';
      ctx.setLineDash(off ? [5, 5] : []);
      ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 18); ctx.fill(); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#e4e7ff'; ctx.fillText(off ? 'draining' : `node ${n + 1}`, b.x + b.w / 2, b.y + 18);
    }
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(c.x - 64, c.y - 18, 128, 36, 18); ctx.fill();
    ctx.fillStyle = '#151a5c'; ctx.fillText('control plane', c.x, c.y);
    const size = Math.min(nodeBox(0).w / 3 * 0.62, (nodeBox(0).h - 44) / 4 * 0.62, 46);
    for (const p of pods) {
      const s = size * Math.max(0, p.s);
      const hot = Math.hypot(mx - p.x, my - p.y) < size * 0.8;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.vx * 0.05 + (hot ? 0.2 : 0));
      const k = hot ? 1.25 : 1; ctx.scale(k, k);
      ctx.fillStyle = p.color; ctx.shadowColor = p.color; ctx.shadowBlur = hot ? 28 : 10;
      ctx.beginPath(); ctx.roundRect(-s / 2, -s / 2, s, s, Math.max(0, s * 0.3)); ctx.fill();
      ctx.shadowBlur = 0; ctx.fillStyle = '#151a5c';
      for (const ex of [-0.17, 0.17]) {
        ctx.beginPath(); ctx.ellipse(ex * s, -s * 0.05, s * 0.065, hot ? s * 0.11 : s * 0.075, 0, 0, 7); ctx.fill();
      }
      ctx.beginPath(); hot ? ctx.arc(0, s * 0.22, s * 0.08, 0, 7) : ctx.rect(-s * 0.1, s * 0.18, s * 0.2, s * 0.045); ctx.fill();
      ctx.restore();
    }
    for (const b of bits) { ctx.globalAlpha = Math.max(0, b.life); ctx.fillStyle = b.color; ctx.fillRect(b.x - 3, b.y - 3, 6, 6); }
    ctx.globalAlpha = 1;
  }

  function step() {
    if (drained >= 0 && now > drainUntil) drained = -1;
    schedule();
    for (const p of pods) {
      const t = place(p.node, p.slot);
      const bob = still ? 0 : Math.sin(now / 600 + p.slot + p.node * 3) * 2;
      const d = Math.hypot(p.x - mx, p.y - my) || 1;
      const push = d < 90 && d > 36 ? ((90 - d) / 90) * 0.9 : 0;
      p.vx = (p.vx + (t.x - p.x) * 0.035 + ((p.x - mx) / d) * push) * 0.82;
      p.vy = (p.vy + (t.y + bob - p.y) * 0.035 + ((p.y - my) / d) * push) * 0.82;
      p.x += p.vx; p.y += p.vy;
      p.vs = (p.vs + (1 - p.s) * 0.12) * 0.76; p.s += p.vs;
    }
    for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.x += b.vx; b.y += b.vy; b.vy += 0.12; b.life -= 0.025; if (b.life <= 0) bits.splice(i, 1); }
  }

  let last = 0;
  let drainTimer = 0;
  function tick(t: number) {
    frame = 0;
    now += last ? Math.min(t - last, 40) : 16; last = t;
    step(); draw(); wake();
  }
  function wake() {
    if (still) {
      schedule();
      pods.forEach((p) => Object.assign(p, place(p.node, p.slot), { vx: 0, vy: 0, s: 1, vs: 0 }));
      draw();
      return;
    }
    if (!paused && visible && !frame) frame = requestAnimationFrame(tick);
    else if (paused) draw();
    if (paused || !visible) last = 0;
  }
  function fit() {
    const r = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio, 2);
    w = r.width; h = r.height; canvas.width = w * dpr; canvas.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    pods.forEach((p) => Object.assign(p, place(p.node, p.slot)));
    draw(); wake();
  }
  const local = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.x, e.clientY - r.y]; };
  canvas.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') [mx, my] = local(e); });
  canvas.addEventListener('pointerleave', () => (mx = my = -999));
  canvas.addEventListener('click', (e) => {
    const [x, y] = local(e as PointerEvent);
    const hit = pods.find((p) => Math.hypot(p.x - x, p.y - y) < 30);
    if (hit && !paused) kill(hit);
  });
  const resume = () => { if (paused) pauseButton.click(); };
  root.querySelector('[data-kill]')!.addEventListener('click', () => { resume(); if (pods.length) kill(pods[Math.floor(Math.random() * pods.length)]); });
  root.querySelector('[data-drain]')!.addEventListener('click', () => {
    if (drained >= 0) return;
    resume();
    drained = Math.floor(Math.random() * 3); drainUntil = now + 4500;
    pods.filter((p) => p.node === drained).forEach((p) => {
      const spot = freeSlot(drained);
      if (spot) { Object.assign(p, spot); healed++; }
    });
    if (still) drainTimer = window.setTimeout(() => { drained = -1; draw(); }, 2500);
    report(); wake();
  });
  const pauseButton = root.querySelector<HTMLButtonElement>('[data-pause]')!;
  pauseButton.hidden = still;
  pauseButton.addEventListener('click', () => {
    paused = !paused; pauseButton.textContent = paused ? 'Play' : 'Pause'; pauseButton.setAttribute('aria-pressed', String(paused));
    cancelAnimationFrame(frame); frame = 0; last = 0; wake();
  });
  reducedMotion.addEventListener('change', (event) => {
    still = event.matches;
    pauseButton.hidden = still;
    cancelAnimationFrame(frame); frame = 0; last = 0;
    clearTimeout(drainTimer);
    if (still) {
      bits.length = 0;
      drained = -1;
    }
    wake();
  });
  new ResizeObserver(fit).observe(canvas);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (!visible) { cancelAnimationFrame(frame); frame = 0; last = 0; } else wake(); }).observe(canvas);
  document.fonts.ready.then(draw);
}
