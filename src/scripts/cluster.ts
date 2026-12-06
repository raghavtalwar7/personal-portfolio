type Pod = { node: number; slot: number; color: number; x: number; y: number; vx: number; vy: number };
type Recovery = { at: number; color: number };
type Drag = { id: number; pod: Pod; startX: number; startY: number; x: number; y: number; vx: number; vy: number; moved: boolean };

const root = document.querySelector<HTMLElement>('.cluster');
if (root) {
  const canvas = root.querySelector('canvas')!;
  const ctx = canvas.getContext('2d')!;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const button = (action: string) => root.querySelector<HTMLButtonElement>('[data-' + action + ']')!;
  const ready = root.querySelector<HTMLElement>('[data-ready]')!;
  const status = root.querySelector<HTMLElement>('[data-status]')!;
  const scale = button('scale');
  const chaos = button('chaos');
  const rescue = button('rescue');
  const pause = button('pause');
  const pods: Pod[] = [];
  const recovery: Recovery[] = [];
  const capacity = 24;
  let desired = 18, width = 0, height = 0, time = 0, last = 0, frame = 0;
  let drained = -1, drainUntil = 0, paused = false, visible = false;
  let gameStart: number | undefined, nextRound = 0, score = 0;
  let drag: Drag | undefined;

  function palette() {
    const css = getComputedStyle(document.documentElement);
    const color = (name: string) => css.getPropertyValue('--' + name).trim();
    const theme = {
      line: color('control-line'), text: color('text'), surface: color('surface'), raised: color('raised'), ink: color('ink'),
      pods: ['sun', 'pink', 'mint', 'violet', 'blue'].map(color),
    };
    if ([theme.line, theme.text, theme.surface, theme.raised, theme.ink, ...theme.pods].every((value) => CSS.supports('color', value))) {
      return theme;
    }
  }
  let cachedPalette: ReturnType<typeof palette>;
  const nodeBox = (node: number) => {
    const gap = 8;
    const w = (width - gap * 2) / 3;
    return { x: node * (w + gap), y: 70, w, h: height - 76 };
  };
  const rows = () => Math.max(2, ...pods.map(({ slot }) => Math.floor(slot / 3) + 1));
  function position(node: number, slot: number, rowCount: number) {
    const box = nodeBox(node);
    return {
      x: box.x + box.w * ((slot % 3 + 0.5) / 3),
      y: box.y + 37 + (box.h - 44) * ((Math.floor(slot / 3) + 0.5) / rowCount),
    };
  }
  function slot() {
    const available = [0, 1, 2].filter((node) => node !== drained).map((node) => {
      const occupied = new Set(pods.filter((pod) => pod.node === node).map((pod) => pod.slot));
      return { node, occupied };
    }).sort((a, b) => a.occupied.size - b.occupied.size)[0];
    const index = Array.from({ length: 12 }, (_, i) => i).find((i) => !available.occupied.has(i));
    return index === undefined ? undefined : { node: available.node, slot: index };
  }
  function addPod(color: number, arriving = false) {
    const spot = slot();
    if (!spot) return false;
    const target = position(spot.node, spot.slot, rows());
    const origin = arriving && !reduced.matches ? { x: width / 2, y: 23 } : target;
    pods.push({ ...spot, color, ...origin, vx: 0, vy: 0 });
    return true;
  }
  function report() {
    ready.textContent = String(pods.length) + ' of ' + String(desired);
    scale.disabled = desired >= capacity;
    scale.setAttribute('aria-disabled', String(gameStart !== undefined || desired >= capacity));
    rescue.setAttribute('aria-disabled', String(recovery.length === 0));
  }
  function fail(pod: Pod, delay: number) {
    if (drag?.pod === pod) drag = undefined;
    pods.splice(pods.indexOf(pod), 1);
    recovery.push({ at: time + delay, color: pod.color });
  }
  function recover() {
    const pending = recovery.length;
    for (let index = recovery.length - 1; index >= 0; index--) {
      const pod = recovery[index];
      if (pod.at <= time && addPod(pod.color, true)) recovery.splice(index, 1);
    }
    if (recovery.length !== pending) report();
  }
  function randomPod() {
    return pods[Math.floor(Math.random() * pods.length)];
  }
  for (let i = 0; i < desired; i++) addPod(Math.floor(i / 3) % 5);

  function rounded(x: number, y: number, w: number, h: number, radius: number) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.fill();
  }
  function draw() {
    if (width < 100) return;
    // Canvas ignores invalid color assignments and can otherwise keep its default black.
    const colors = cachedPalette ??= palette();
    if (!colors) return;
    ctx.clearRect(0, 0, width, height);
    ctx.font = '650 12px "Instrument Sans Variable", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let node = 0; node < 3; node++) {
      const box = nodeBox(node);
      const center = box.x + box.w / 2;
      ctx.strokeStyle = colors.line;
      ctx.beginPath();
      ctx.moveTo(width / 2, 35);
      ctx.bezierCurveTo(width / 2, 54, center, 48, center, box.y);
      ctx.stroke();

      ctx.fillStyle = node === drained ? colors.raised : colors.surface;
      rounded(box.x + 0.5, box.y + 0.5, box.w - 1, box.h - 1, 13);
      ctx.setLineDash(node === drained ? [4, 4] : []);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = colors.text;
      ctx.fillText(node === drained ? 'Draining' : 'Node ' + String(node + 1), center, box.y + 20);
    }
    ctx.fillStyle = colors.raised;
    rounded(width / 2 - 60, 8, 120, 30, 11);
    ctx.fillStyle = colors.text;
    ctx.fillText('Control plane', width / 2, 23);

    const size = podSize();
    for (const pod of pods) {
      ctx.save();
      ctx.translate(pod.x, pod.y);
      if (!reduced.matches) ctx.rotate(Math.max(-0.45, Math.min(0.45, pod.vx * 0.025)));
      ctx.fillStyle = colors.pods[pod.color];
      ctx.shadowColor = ctx.fillStyle;
      ctx.shadowBlur = drag?.pod === pod ? 18 : 6;
      rounded(-size / 2, -size / 2, size, size, size * 0.27);
      ctx.shadowBlur = 0;
      ctx.fillStyle = colors.ink;
      for (const eye of [-0.16, 0.16]) {
        ctx.beginPath();
        ctx.arc(eye * size, -size * 0.06, size * 0.065, 0, 2 * Math.PI);
        ctx.fill();
      }
      rounded(-size * 0.12, size * 0.14, size * 0.24, size * 0.07, 2);
      ctx.restore();
    }
  }

  function podSize() {
    const box = nodeBox(0);
    return Math.min(38, box.w / 3 * 0.76, (box.h - 44) / rows() * 0.74);
  }
  function layout(snap = false) {
    const rowCount = rows();
    for (const pod of pods) {
      if (drag?.pod === pod) continue;
      const target = position(pod.node, pod.slot, rowCount);
      if (snap) {
        Object.assign(pod, target, { vx: 0, vy: 0 });
      } else {
        pod.vx = (pod.vx + (target.x - pod.x) * 0.038) * 0.85;
        pod.vy = (pod.vy + (target.y - pod.y) * 0.038) * 0.85;
        pod.x = Math.max(0, Math.min(width, pod.x + pod.vx));
        pod.y = Math.max(0, Math.min(height, pod.y + pod.vy));
      }
    }
  }

  function stopChaos() {
    gameStart = undefined;
    chaos.textContent = 'Start chaos';
    chaos.setAttribute('aria-pressed', 'false');
    if (document.activeElement === rescue) chaos.focus();
    rescue.hidden = true;
    report();
    status.textContent = 'Chaos score ' + String(score) + ' / ' + String(desired * 12) + '.';
  }
  function step() {
    if (drained >= 0 && time >= drainUntil) drained = -1;
    if (recovery.length) recover();
    if (gameStart !== undefined && time >= nextRound) {
      const round = Math.min(12, Math.round((nextRound - gameStart) / 1000));
      score += pods.length;
      if (round === 12) {
        stopChaos();
      } else {
        nextRound += 1000;
        for (let i = 0; i < 2; i++) {
          const pod = randomPod();
          if (pod) fail(pod, 4200);
        }
        report();
        status.textContent = String(12 - round) + 's left · Score ' + String(score);
      }
    }
  }
  function tick(timestamp: number) {
    frame = 0;
    if (!visible || paused || document.hidden) return;
    time += last ? Math.min(timestamp - last, 80) : 0;
    last = timestamp;
    step();
    layout(reduced.matches);
    draw();
    wake();
  }
  function wake() {
    if (frame || !visible || paused || document.hidden) return;
    if (!reduced.matches || recovery.length || gameStart !== undefined || drained >= 0) frame = requestAnimationFrame(tick);
  }
  function sleep() {
    cancelAnimationFrame(frame);
    frame = 0;
    last = 0;
  }
  function refresh(snap = reduced.matches) {
    if (snap) layout(true);
    draw();
    wake();
  }

  const point = (event: PointerEvent) => {
    const box = canvas.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };
  canvas.addEventListener('pointerdown', (event) => {
    if (paused || drag || event.button !== 0) return;
    const { x, y } = point(event);
    const pod = pods.findLast((item) => Math.hypot(item.x - x, item.y - y) <= podSize() * 0.75);
    if (!pod) return;
    drag = { id: event.pointerId, pod, startX: x, startY: y, x, y, vx: 0, vy: 0, moved: false };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (drag?.id !== event.pointerId) return;
    const { x, y } = point(event);
    drag.moved ||= Math.hypot(x - drag.startX, y - drag.startY) >= 5;
    drag.vx = Math.max(-35, Math.min(35, x - drag.x));
    drag.vy = Math.max(-35, Math.min(35, y - drag.y));
    Object.assign(drag, { x, y });
    if (drag.moved && !reduced.matches) {
      drag.pod.x = Math.max(0, Math.min(width, x));
      drag.pod.y = Math.max(0, Math.min(height, y));
    }
  });
  canvas.addEventListener('pointerup', (event) => {
    if (drag?.id !== event.pointerId) return;
    const { pod, moved, vx, vy } = drag;
    drag = undefined;
    if (moved) {
      Object.assign(pod, { vx, vy });
      if (gameStart === undefined) status.textContent = 'Pod tossed and returned to its node.';
    } else {
      fail(pod, 650);
      report();
      if (gameStart === undefined) status.textContent = 'Pod removed. The cluster will reschedule it.';
    }
    refresh();
  });
  canvas.addEventListener('lostpointercapture', (event) => {
    if (drag?.id === event.pointerId) drag = undefined;
  });

  function setPaused(value: boolean) {
    paused = value;
    pause.setAttribute('aria-pressed', String(paused));
    pause.textContent = paused ? 'Resume' : 'Pause';
    if (paused) {
      drag = undefined;
      sleep();
    } else wake();
  }

  button('throw').addEventListener('click', () => {
    setPaused(false);
    const pod = randomPod();
    if (!pod) return;
    pod.vx = pod.node === 2 ? -27 : 27;
    pod.vy = -32;
    if (gameStart === undefined) status.textContent = 'Pod tossed and returned to its node.';
    refresh();
  });
  button('kill').addEventListener('click', () => {
    setPaused(false);
    const pod = randomPod();
    if (!pod) return;
    fail(pod, 650);
    report();
    if (gameStart === undefined) status.textContent = 'Pod removed. The cluster will reschedule it.';
    refresh();
  });
  button('drain').addEventListener('click', () => {
    if (drained >= 0) return;
    setPaused(false);
    drained = Math.floor(Math.random() * 3);
    drainUntil = time + 3500;
    for (const pod of pods.filter(({ node }) => node === drained)) {
      const spot = slot();
      if (spot) Object.assign(pod, spot);
    }
    if (gameStart === undefined) status.textContent = 'Node ' + String(drained + 1) + ' drained. Its pods moved to the other nodes.';
    refresh();
  });
  scale.addEventListener('click', () => {
    if (gameStart !== undefined || desired >= capacity) return;
    setPaused(false);
    const added = Math.min(3, capacity - desired);
    for (let i = 0; i < added; i++) addPod((desired + i) % 5, true);
    desired += added;
    report();
    if (gameStart === undefined) status.textContent = 'Scaled up to ' + String(desired) + ' pods.';
    refresh();
  });
  chaos.addEventListener('click', () => {
    setPaused(false);
    if (gameStart !== undefined) {
      stopChaos();
      return;
    }
    gameStart = time;
    nextRound = time + 1000;
    score = 0;
    chaos.textContent = 'End chaos';
    chaos.setAttribute('aria-pressed', 'true');
    rescue.hidden = false;
    report();
    status.textContent = '12s left · Score 0. Use Rescue pods when pods go down.';
    wake();
  });
  rescue.addEventListener('click', () => {
    if (!recovery.length) return;
    setPaused(false);
    for (const pod of recovery) pod.at = time;
    recover();
    refresh();
  });
  pause.addEventListener('click', () => setPaused(!paused));
  reduced.addEventListener('change', () => refresh());
  function refreshPalette() {
    cachedPalette = undefined;
    refresh(false);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) sleep();
    else refreshPalette();
  });
  document.addEventListener('portfolio-theme', refreshPalette);
  window.addEventListener('pageshow', refreshPalette);
  function resizeCanvas() {
    const { width: w, height: h } = canvas.getBoundingClientRect();
    const ratio = Math.min(devicePixelRatio, 2);
    width = w;
    height = h;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    refresh(true);
  }
  new ResizeObserver(resizeCanvas).observe(canvas);
  canvas.addEventListener('contextrestored', resizeCanvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) wake();
    else sleep();
  }).observe(root);
  document.fonts.ready.then(draw);
  report();
}
