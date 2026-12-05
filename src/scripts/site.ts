import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
gsap.registerPlugin(ScrollTrigger);

const motionAllowed = '(prefers-reduced-motion: no-preference)';
const motion = gsap.matchMedia();
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const $$ = <T extends Element = HTMLElement>(s: string, root: ParentNode = document) => [...root.querySelectorAll<T & Element>(s)] as T[];

/* Command palette */
const dock = document.querySelector<HTMLElement>('.dock')!;
const palette = document.querySelector<HTMLDialogElement>('.palette')!;
const input = palette.querySelector('input')!;
const items = $$<HTMLLIElement>('li', palette);
let active = 0;
const shown = () => items.filter((li) => !li.hidden);
const mark = () => {
  const selected = shown()[active];
  items.forEach((li) => li.classList.toggle('active', li === selected));
  if (palette.open) selected?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
};
const filter = () => {
  items.forEach((li) => (li.hidden = !li.textContent!.toLowerCase().includes(input.value.toLowerCase().trim())));
  active = 0;
  mark();
};
const open = () => {
  if (palette.open) return;
  input.value = '';
  palette.showModal();
  filter();
};
$$('[data-open-palette]').forEach((b) => b.addEventListener('click', open));
addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); palette.open ? palette.close() : open(); }
});
input.addEventListener('input', filter);
input.addEventListener('keydown', (e) => {
  const n = shown().length;
  if (!n) return;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); active = (active + (e.key === 'ArrowDown' ? 1 : n - 1)) % n; mark(); }
  if (e.key === 'Enter') { e.preventDefault(); shown()[active].querySelector('a')!.click(); }
});
palette.addEventListener('click', (e) => { if (e.target === palette || (e.target as Element).closest('a')) palette.close(); });

// Clear the dock for tab stops while preserving fragment navigation to targets such as main.
document.addEventListener('focusin', (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement) || target.tabIndex < 0 || !target.matches(':focus-visible') || dock.contains(target) || palette.contains(target)) return;
  const rect = target.getBoundingClientRect();
  const dockRect = dock.getBoundingClientRect();
  if (rect.bottom + 5 > dockRect.top && rect.top < dockRect.bottom && rect.right > dockRect.left && rect.left < dockRect.right) {
    target.scrollIntoView({ block: 'center', behavior: 'instant' });
  }
});

/* Scroll progress */
const bar = document.querySelector<HTMLElement>('.progress')!;
const progress = () => (bar.style.scale = `${scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)} 1`);
addEventListener('scroll', progress, { passive: true });
progress();

motion.add(motionAllowed, (context) => {
  const listeners = new AbortController();
  const signal = listeners.signal;
  const cleanup: (() => void)[] = [];

  /* Name: each letter swells as the pointer gets close, and ripples on arrival */
  const name = document.querySelector<HTMLElement>('[data-kinetic]');
  if (name) {
    const letters = $$('.ch', name);
    gsap.from(letters, { yPercent: 110, rotate: 12, duration: 1, ease: 'back.out(1.7)', stagger: 0.04 });
    const state = letters.map(() => ({ w: 760 }));
    let px = -9999, py = -9999;
    addEventListener('pointermove', (e) => { px = e.clientX; py = e.clientY; }, { passive: true, signal });
    const ripple = context.add('ripple', () => gsap.fromTo(letters, { yPercent: 0 }, { yPercent: -22, duration: 0.18, yoyo: true, repeat: 1, stagger: 0.03 }));
    name.addEventListener('pointerdown', () => ripple(), { signal });
    const updateWeight = () => {
      if (scrollY > innerHeight) return;
      const boxes = letters.map((l) => l.getBoundingClientRect());
      letters.forEach((l, i) => {
        const b = boxes[i];
        const near = Math.max(0, 1 - Math.hypot(px - b.x - b.width / 2, py - b.y - b.height / 2) / 280);
        const target = 780 - near * 400;
        state[i].w += (target - state[i].w) * 0.14;
        l.style.fontVariationSettings = `"wght" ${state[i].w.toFixed(0)}, "wdth" ${(78 + ((state[i].w - 380) / 420) * 22).toFixed(1)}`;
      });
    };
    if (fine) gsap.ticker.add(updateWeight);
    cleanup.push(() => {
      gsap.ticker.remove(updateWeight);
      letters.forEach((letter) => letter.style.removeProperty('font-variation-settings'));
    });
  }

  /* Marquee follows scroll speed and direction */
  const track = document.querySelector<HTMLElement>('.marquee-track');
  if (track) {
    const loop = gsap.to(track, { xPercent: -50, duration: 28, ease: 'none', repeat: -1 });
    loop.totalTime(2800);
    ScrollTrigger.create({ onUpdate: (self) => {
      const v = self.getVelocity() / 250;
      gsap.to(loop, { timeScale: self.direction * (1 + Math.min(Math.abs(v), 6)), duration: 0.2, overwrite: true,
        onComplete: () => { gsap.to(loop, { timeScale: self.direction, duration: 0.8 }); } });
    } });
    cleanup.push(() => gsap.killTweensOf(loop));
  }

  const big = document.querySelector('.contact h2');
  if (big) gsap.fromTo(big, { fontVariationSettings: '"wght" 250, "wdth" 75' }, { fontVariationSettings: '"wght" 800, "wdth" 100', ease: 'none', scrollTrigger: { trigger: '.contact', start: 'top bottom', end: 'center 55%', scrub: true } });

  const timeline = document.querySelector<HTMLElement>('[data-experience-timeline]');
  const timelineProgress = timeline?.querySelector('[data-timeline-progress]');
  if (timeline && timelineProgress) {
    gsap.fromTo(timelineProgress, { scaleY: 0 }, {
      scaleY: 1,
      ease: 'none',
      scrollTrigger: { trigger: timeline, start: 'top center', end: 'bottom center', scrub: true },
    });
    const observer = new ResizeObserver(() => ScrollTrigger.refresh());
    observer.observe(timeline);
    cleanup.push(() => observer.disconnect());
  }

  if (fine) {
    const dot = document.querySelector<HTMLElement>('.cursor')!;
    const x = gsap.quickTo(dot, 'x', { duration: 0.28, ease: 'power3' });
    const y = gsap.quickTo(dot, 'y', { duration: 0.28, ease: 'power3' });
    addEventListener('pointermove', (e) => {
      x(e.clientX); y(e.clientY);
      dot.classList.add('on');
      dot.classList.toggle('big', !!(e.target as Element).closest('a, button, summary, canvas, input[type=range]'));
    }, { passive: true, signal });
    document.documentElement.addEventListener('pointerleave', () => dot.classList.remove('on'), { signal });
    cleanup.push(() => dot.classList.remove('on', 'big'));

    const magnetic = $$('.magnetic');
    magnetic.forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        gsap.to(el, { x: (e.clientX - r.x - r.width / 2) * 0.28, y: (e.clientY - r.y - r.height / 2) * 0.4, duration: 0.3 });
      }, { signal });
      el.addEventListener('pointerleave', () => gsap.to(el, { x: 0, y: 0, duration: 0.7, ease: 'elastic.out(1, .35)' }), { signal });
    });

    const tilted = $$('.tilt');
    tilted.forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        gsap.to(el, { rotateY: ((e.clientX - r.x) / r.width - 0.5) * 10, rotateX: -((e.clientY - r.y) / r.height - 0.5) * 10, transformPerspective: 900, duration: 0.4 });
      }, { signal });
      el.addEventListener('pointerleave', () => gsap.to(el, { rotateX: 0, rotateY: 0, duration: 0.6 }), { signal });
    });
    cleanup.push(() => {
      const targets = [...magnetic, ...tilted];
      gsap.killTweensOf(targets);
      if (targets.length) gsap.set(targets, { clearProps: 'transform' });
    });
  }

  return () => {
    listeners.abort();
    cleanup.forEach((dispose) => dispose());
  };
});

/* Hold each card inside its own stage when it fits above the dock. */
motion.add(`${motionAllowed} and (min-width: 900px) and (min-height: 760px)`, () => {
  const cards = $$('.stage-card');
  if (!cards.length) return;
  const update = () => {
    const dockTop = dock.getBoundingClientRect().top;
    for (const card of cards) {
      const stage = card.parentElement!;
      const stickyTop = parseFloat(getComputedStyle(stage).getPropertyValue('--sticky-top'));
      stage.toggleAttribute('data-sticky', stickyTop + card.offsetHeight + 12 <= dockTop);
    }
  };
  const observer = new ResizeObserver(update);
  cards.forEach((card) => observer.observe(card));
  observer.observe(dock);
  addEventListener('resize', update);
  update();
  return () => {
    observer.disconnect();
    removeEventListener('resize', update);
    cards.forEach((card) => card.parentElement!.removeAttribute('data-sticky'));
  };
});

/* Copy email */
const emailMotion = matchMedia(motionAllowed);
const confetti = new Map<HTMLElement, gsap.core.Timeline>();
emailMotion.addEventListener('change', (event) => {
  if (event.matches) return;
  confetti.forEach((timeline, bit) => { timeline.kill(); bit.remove(); });
  confetti.clear();
});
$$<HTMLButtonElement>('[data-copy]').forEach((button) => button.addEventListener('click', async () => {
  const label = button.textContent!;
  try { await navigator.clipboard.writeText(button.dataset.copy!); button.textContent = 'Email copied'; }
  catch { button.textContent = button.dataset.copy!; return; }
  if (emailMotion.matches) for (let i = 0; i < 28; i++) {
    const bit = document.createElement('i');
    bit.className = 'confetti';
    bit.style.background = ['#ffd23f', '#ff6fae', '#3ee6b0', '#fff'][i % 4];
    const r = button.getBoundingClientRect();
    bit.style.left = `${r.x + r.width / 2}px`; bit.style.top = `${r.y}px`;
    document.body.append(bit);
    const timeline = gsap.timeline({ onComplete: () => { bit.remove(); confetti.delete(bit); } })
      .to(bit, { x: (Math.random() - 0.5) * 360, y: -60 - Math.random() * 180, rotate: Math.random() * 720, duration: 0.6, ease: 'power2.out' })
      .to(bit, { y: '+=240', opacity: 0, duration: 0.8, ease: 'power2.in' });
    confetti.set(bit, timeline);
  }
  setTimeout(() => (button.textContent = label), 2200);
}));
