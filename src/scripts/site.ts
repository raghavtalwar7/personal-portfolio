import { gsap } from 'gsap';

const motion = matchMedia('(prefers-reduced-motion: no-preference)');
const $$ = <T extends Element = HTMLElement>(selector: string, root: ParentNode = document) => [...root.querySelectorAll<T>(selector)];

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

const nav = dock.querySelector('nav')!;
const sectionLinks = $$<HTMLAnchorElement>('a', nav).flatMap((link) => {
  const section = document.getElementById(link.hash.slice(1));
  return section ? [{ link, section }] : [];
});
const home = document.querySelector<HTMLAnchorElement>('.dock-brand')!;
if (!sectionLinks.length) home.removeAttribute('aria-current');
const bar = document.querySelector<HTMLElement>('.progress')!;
const contact = document.getElementById('contact');
const contactTitle = document.getElementById('contact-title');
const timeline = document.querySelector<HTMLElement>('[data-timeline]');
const roles = $$('[data-experience-role]');
const experienceList = timeline?.querySelector<HTMLElement>('[data-experience-list]');
let activeRole: HTMLElement | undefined;
let currentLink: HTMLAnchorElement | undefined;
let lastScroll = scrollY;
let scheduled = false;
let contactProgress: number | undefined;

function positionPill() {
  const link = currentLink && nav.contains(currentLink) ? currentLink : undefined;
  nav.style.setProperty('--pill-x', String(link?.offsetLeft ?? 0) + 'px');
  nav.style.setProperty('--pill-y', String((link?.offsetTop ?? 0) + 3) + 'px');
  nav.style.setProperty('--pill-height', String(link ? link.offsetHeight - 6 : 0) + 'px');
  nav.style.setProperty('--pill-width', String(link?.offsetWidth ?? 0) + 'px');
}

function updateScroll() {
  scheduled = false;
  const maxScroll = document.documentElement.scrollHeight - innerHeight;
  bar.style.scale = String(scrollY / Math.max(1, maxScroll)) + ' 1';
  const delta = scrollY - lastScroll;
  if (Math.abs(delta) >= 5 || scrollY < 60) {
    dock.toggleAttribute('data-away', scrollY > 115 && delta > 0);
    lastScroll = scrollY;
  }

  if (sectionLinks.length) {
    const line = Math.min(innerHeight * 0.32, 245);
    let next = home;
    for (const { link, section } of sectionLinks) {
      if (section.getBoundingClientRect().top <= line) next = link;
    }
    if (maxScroll > 0 && scrollY >= maxScroll - 2) next = sectionLinks.at(-1)!.link;
    if (next !== currentLink) {
      currentLink?.removeAttribute('aria-current');
      currentLink = next;
      next.setAttribute('aria-current', 'location');
      positionPill();
    }
  }

  if (contact && contactTitle) {
    const box = contact.getBoundingClientRect();
    const start = scrollY + box.top - innerHeight;
    const end = Math.min(maxScroll, scrollY + box.top + box.height / 2 - innerHeight * 0.55);
    const progress = motion.matches ? gsap.utils.clamp(0, 1, (scrollY - start) / Math.max(1, end - start)) : undefined;
    if (progress !== contactProgress) {
      contactTitle.style.setProperty('--contact-weight', progress === undefined ? '' : (250 + progress * 550).toFixed(1));
      contactTitle.style.setProperty('--contact-width', progress === undefined ? '' : (75 + progress * 25).toFixed(1));
      contactProgress = progress;
    }
  }

  if (!timeline || !experienceList || !roles.length) return;
  const rect = experienceList.getBoundingClientRect();
  const activationLine = innerHeight * 0.46;
  const percent = Math.max(0, Math.min(1, (activationLine - rect.top) / rect.height));
  experienceList.style.setProperty('--timeline-fill', String(motion.matches ? percent * 100 : 100) + '%');
  const nextRole = roles.findLast((role) => role.getBoundingClientRect().top <= activationLine) ?? roles[0];
  if (nextRole === activeRole) return;
  activeRole?.removeAttribute('data-active');
  activeRole = nextRole;
  nextRole.setAttribute('data-active', '');
  timeline.querySelector('[data-active-period]')!.textContent = nextRole.dataset.period!;
  timeline.querySelector('[data-active-role]')!.textContent = nextRole.dataset.title!;
  const technologies = $$('[data-technology]', nextRole);
  timeline.querySelector('[data-active-technologies]')!.replaceChildren(...technologies.map((technology) =>
    Object.assign(document.createElement('li'), { textContent: technology.dataset.technology })));
}

function queueScrollUpdate() {
  if (scheduled) return;
  scheduled = true;
  requestAnimationFrame(updateScroll);
}

addEventListener('scroll', queueScrollUpdate, { passive: true });
addEventListener('resize', queueScrollUpdate);
motion.addEventListener('change', queueScrollUpdate);
new ResizeObserver(positionPill).observe(nav);
const updateDockClearance = () => {
  const top = parseFloat(getComputedStyle(dock).top);
  document.documentElement.style.setProperty('--dock-clearance', `${top + dock.offsetHeight + 16}px`);
};
new ResizeObserver(updateDockClearance).observe(dock, { box: 'border-box' });
updateDockClearance();
document.fonts.ready.then(positionPill);
updateScroll();

const themeButton = document.querySelector<HTMLButtonElement>('[data-theme-toggle]')!;
function updateThemeButton() {
  const light = document.documentElement.dataset.theme === 'light';
  themeButton.setAttribute('aria-pressed', String(light));
  themeButton.textContent = light ? '☾' : '☀';
  document.querySelector('meta[name=theme-color]')!.setAttribute('content', light ? '#f6f5ff' : '#0b0e2a');
}
function toggleTheme() {
  const theme = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem('portfolio-theme', theme); } catch {}
  updateThemeButton();
  document.dispatchEvent(new Event('portfolio-theme'));
}
themeButton.addEventListener('click', () => {
  if (motion.matches && typeof document.startViewTransition === 'function') {
    document.startViewTransition(toggleTheme);
  } else {
    toggleTheme();
  }
});
updateThemeButton();

const inViewport = (element: Element) => {
  const box = element.getBoundingClientRect();
  return box.bottom > 0 && box.top < innerHeight;
};
const observed = new IntersectionObserver((entries) => {
  for (const entry of entries) entry.target.classList.toggle('in-view', entry.isIntersecting);
});
$$('.aurora, .demo').forEach((element) => observed.observe(element));

const name = document.querySelector<HTMLButtonElement>('.kinetic-name');
const letters = name ? $$('.ch', name) : [];
const effects = gsap.matchMedia();
effects.add(motion.media, () => {
  const listeners = new AbortController();
  const options = { signal: listeners.signal };

  if (name) {
    name.disabled = false;
    name.setAttribute('data-entering', '');
    const entrance = gsap.from(letters, {
      yPercent: 110, rotate: 12, duration: 1, ease: 'back.out(1.7)', stagger: 0.04,
      onComplete: () => name.removeAttribute('data-entering'),
    });
    const bounce = gsap.to(letters, {
      yPercent: -22, duration: 0.18, stagger: { each: 0.03, repeat: 1, yoyo: true }, paused: true,
    });
    name.addEventListener('click', () => {
      entrance.progress(1);
      bounce.restart();
    }, options);
  }

  const track = document.querySelector('.marquee-track');
  if (track) {
    const loop = gsap.to(track, { xPercent: -50, duration: 28, ease: 'none', repeat: -1 });
    const restartTime = loop.duration() * 100;
    loop.totalTime(restartTime);
    loop.eventCallback('onReverseComplete', () => { loop.totalTime(restartTime); });
    const setSpeed = gsap.quickTo(loop, 'timeScale', { duration: 0.35 });
    let direction = 1;
    const settle = gsap.delayedCall(0.12, () => { setSpeed(direction); }).pause();
    let previousY = scrollY;
    let previousTime = performance.now();
    addEventListener('scroll', () => {
      const now = performance.now();
      const distance = scrollY - previousY;
      const elapsed = gsap.utils.clamp(16, 50, now - previousTime);
      previousY = scrollY;
      previousTime = now;
      if (!distance) return;
      direction = Math.sign(distance);
      setSpeed(direction * (1 + Math.min(Math.abs(distance) * 4 / elapsed, 6)));
      settle.restart(true);
    }, { ...options, passive: true });
  }

  return () => {
    listeners.abort();
    if (track) gsap.set(track, { clearProps: 'transform' });
    if (name) {
      name.disabled = true;
      name.removeAttribute('data-entering');
    }
  };
});

effects.add(`(hover: hover) and (pointer: fine) and ${motion.media}`, () => {
  const listeners = new AbortController();
  const options = { signal: listeners.signal };
  const weights = letters.map(() => 760);
  let pointer: { x: number; y: number } | undefined;
  let tracking = false;

  function updateNameWeight() {
    const boxes = letters.map((letter) => letter.getBoundingClientRect());
    let moving = false;
    letters.forEach((letter, index) => {
      const box = boxes[index];
      const distance = pointer ? Math.hypot(pointer.x - box.x - box.width / 2, pointer.y - box.y - box.height / 2) : Infinity;
      const near = Math.max(0, 1 - distance / 280);
      const target = 760 - near * 380;
      const difference = target - weights[index];
      weights[index] = Math.abs(difference) < 0.5 ? target : weights[index] + difference * 0.14;
      moving ||= weights[index] !== target;
      letter.style.fontVariationSettings = `"wght" ${weights[index].toFixed(0)}, "wdth" ${(76 + (weights[index] - 380) / 380 * 14).toFixed(1)}`;
    });
    if (!moving) {
      gsap.ticker.remove(updateNameWeight);
      tracking = false;
    }
  }

  function trackNameWeight() {
    if (tracking) return;
    tracking = true;
    gsap.ticker.add(updateNameWeight);
  }

  if (name) {
    addEventListener('pointermove', (event) => {
      if (event.pointerType !== 'mouse') return;
      pointer = { x: event.clientX, y: event.clientY };
      if (scrollY < innerHeight) trackNameWeight();
    }, { ...options, passive: true });
    addEventListener('scroll', () => { if (pointer && scrollY < innerHeight) trackNameWeight(); }, { ...options, passive: true });
    document.documentElement.addEventListener('pointerleave', () => {
      pointer = undefined;
      trackNameWeight();
    }, options);
  }

  const magneticButtons = $$('.magnetic');
  for (const button of magneticButtons) {
    button.addEventListener('pointermove', (event) => {
      if (event.pointerType !== 'mouse') return;
      const box = button.getBoundingClientRect();
      const x = event.clientX - box.left - box.width / 2 + Number(gsap.getProperty(button, 'x'));
      const y = event.clientY - box.top - box.height / 2 + Number(gsap.getProperty(button, 'y'));
      gsap.to(button, { x: x * 0.28, y: y * 0.4, duration: 0.3, overwrite: true });
    }, options);
    button.addEventListener('pointerleave', () => {
      gsap.to(button, { x: 0, y: 0, duration: 0.7, ease: 'elastic.out(1, .35)', overwrite: true });
    }, options);
  }

  for (const stage of $$('.stage')) {
    const card = stage.querySelector<HTMLElement>('.stage-card')!;
    stage.addEventListener('pointermove', (event) => {
      if (event.pointerType !== 'mouse') return;
      const box = stage.getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width;
      const y = (event.clientY - box.top) / box.height;
      card.style.setProperty('--spot-x', String(x * 100) + '%');
      card.style.setProperty('--spot-y', String(y * 100) + '%');
      card.toggleAttribute('data-spot', true);
      // Keep moving surfaces away from controls and leave the article's hit area stable.
      const interactive = (event.target as Element).closest('.demo, a');
      gsap.to(card, { rotateX: interactive ? 0 : (0.5 - y) * 13, rotateY: interactive ? 0 : (x - 0.5) * 15,
        transformPerspective: 1100, duration: 0.22, overwrite: true });
    }, options);
    const reset = () => {
      card.removeAttribute('data-spot');
      gsap.to(card, { rotateX: 0, rotateY: 0, duration: 0.24, overwrite: true });
    };
    stage.addEventListener('pointerleave', reset, options);
    stage.addEventListener('focusin', reset, options);
  }
  return () => {
    listeners.abort();
    gsap.ticker.remove(updateNameWeight);
    letters.forEach((letter) => letter.style.removeProperty('font-variation-settings'));
    if (magneticButtons.length) {
      gsap.killTweensOf(magneticButtons);
      gsap.set(magneticButtons, { clearProps: 'transform' });
    }
    for (const card of $$('.stage-card')) {
      card.removeAttribute('data-spot');
      gsap.killTweensOf(card);
      gsap.set(card, { clearProps: 'transform' });
    }
  };
});

const filterAnimations = new Set<Animation>();
const confettiAnimations = new Set<Animation>();
motion.addEventListener('change', () => {
  if (motion.matches) return;
  filterAnimations.forEach((animation) => animation.cancel());
  confettiAnimations.forEach((animation) => animation.cancel());
});

for (const select of $$<HTMLSelectElement>('[data-filter]')) {
  const results = document.getElementById(select.getAttribute('aria-controls')!)!;
  const cards = $$('[data-filter-item]', results).map((element) => ({
    element,
    categories: JSON.parse(element.dataset.filterItem!) as string[],
  }));
  function filterResults(announce = false) {
    const visibleBefore = new Map(
      cards.filter(({ element }) => !element.hidden).map(({ element }) => [element, element.getBoundingClientRect()]),
    );
    let count = 0;
    for (const { element, categories } of cards) {
      element.getAnimations().forEach((animation) => animation.cancel());
      element.hidden = !!select.value && !categories.includes(select.value);
      if (!element.hidden) count++;
    }
    if (announce) {
      select.closest('section')!.querySelector('[data-filter-status]')!.textContent =
        String(count) + (select.dataset.filter === 'technology' ? ' projects shown.' : ' certifications shown.');
    }
    if (announce && motion.matches) {
      for (const { element } of cards) {
        if (element.hidden || !inViewport(element)) continue;
        const before = visibleBefore.get(element);
        const after = element.getBoundingClientRect();
        const y = before ? Math.max(-18, Math.min(18, before.top - after.top)) : 12;
        const x = before ? Math.max(-18, Math.min(18, before.left - after.left)) : 0;
        if (!x && !y) continue;
        const animation = element.animate([{ translate: String(x) + 'px ' + String(y) + 'px', opacity: before ? 1 : 0.65 },
          { translate: '0 0', opacity: 1 }], { duration: 260, easing: 'ease-out' });
        filterAnimations.add(animation);
        const cleanup = () => filterAnimations.delete(animation);
        animation.onfinish = animation.oncancel = cleanup;
      }
    }
    queueScrollUpdate();
  }
  select.addEventListener('change', () => filterResults(true));
  filterResults();
}

function celebrate(anchor: HTMLElement, count: number) {
  if (!motion.matches || !inViewport(anchor)) return;
  const box = anchor.getBoundingClientRect();
  const colors = ['var(--sun)', 'var(--pink)', 'var(--mint)', 'var(--blue)', 'var(--violet)'];
  for (let index = 0; index < count; index++) {
    const bit = document.createElement('i');
    bit.className = 'confetti';
    bit.setAttribute('aria-hidden', 'true');
    bit.style.background = colors[index % colors.length];
    bit.style.left = String(box.left + box.width / 2) + 'px';
    bit.style.top = String(box.top + box.height / 2) + 'px';
    document.body.append(bit);
    const x = (Math.random() - 0.5) * 200;
    const animation = bit.animate([
      { transform: 'translate(0, 0) rotate(0deg)' },
      { transform: 'translate(' + String(x / 2) + 'px, -65px) rotate(180deg)', offset: 0.36 },
      { transform: 'translate(' + String(x) + 'px, 85px) rotate(450deg)', opacity: 0 },
    ], { duration: 650 + Math.random() * 250, easing: 'ease-out' });
    confettiAnimations.add(animation);
    const cleanup = () => { bit.remove(); confettiAnimations.delete(animation); };
    animation.onfinish = animation.oncancel = cleanup;
  }
}

for (const trophy of $$<HTMLDetailsElement>('.trophy')) {
  trophy.addEventListener('toggle', () => { if (trophy.open) celebrate(trophy.querySelector('summary')!, 12); });
}

const explorer = document.querySelector<HTMLElement>('[data-explorer]');
if (explorer) {
  const total = Number(explorer.dataset.total);
  const completed = new Set<string>();
  const output = explorer.querySelector('[data-explorer-count]')!;
  function trackDemo(event: Event) {
    const target = event.target as Element;
    const control = event.type === 'input' ? 'textarea' : '.demo button';
    if (!target.closest(control)) return;
    const project = target.closest<HTMLElement>('[data-demo-id]');
    if (!project || !target.closest('.demo')) return;
    const id = project.dataset.demoId!;
    if (completed.has(id)) return;
    completed.add(id);
    output.textContent = completed.size === total ? 'All ' + String(total) + ' demos explored!' :
      String(completed.size) + ' / ' + String(total) + ' demos';
    if (completed.size === total) celebrate(project.querySelector('.demo')!, 36);
  }
  const projects = document.getElementById('project-results')!;
  projects.addEventListener('click', trackDemo);
  projects.addEventListener('input', trackDemo);
}

for (const button of $$<HTMLButtonElement>('[data-copy]')) {
  const label = button.textContent;
  let reset = 0;
  button.addEventListener('click', async () => {
    clearTimeout(reset);
    try {
      await navigator.clipboard.writeText(button.dataset.copy!);
      button.textContent = 'Email copied';
    } catch {
      button.textContent = button.dataset.copy!;
    }
    reset = window.setTimeout(() => { button.textContent = label; }, 2500);
  });
}
