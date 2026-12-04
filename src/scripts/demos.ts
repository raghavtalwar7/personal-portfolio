import { gsap } from 'gsap';
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

document.querySelectorAll<HTMLElement>('[data-repair]').forEach((demo) => {
  const button = demo.querySelector<HTMLButtonElement>('[data-go]')!;
  const verdict = demo.querySelector<HTMLElement>('.verdict')!;
  const lineTweens = new WeakMap<HTMLElement, gsap.core.Tween>();
  const steps = {
    old: { next: 'new', button: 'Repair the code', verdict: 'Build broken: the API moved' },
    new: { next: 'fixed', button: 'Start over', verdict: 'Build passing again' },
    fixed: { next: 'old', button: 'Upgrade the library', verdict: 'Build passing' },
  } as const;
  const renderLines = (state: keyof typeof steps) => {
    demo.querySelectorAll<HTMLElement>('.swap').forEach((line, i) => {
      lineTweens.get(line)?.kill();
      lineTweens.delete(line);
      const text = line.dataset[state]!;
      if (reducedMotion.matches || line.textContent === text) { line.textContent = text; return; }
      const t = { n: 0 };
      const tween = gsap.to(t, {
        n: text.length,
        duration: 0.5,
        delay: i * 0.1,
        ease: 'none',
        onUpdate: () => { line.textContent = text.slice(0, Math.round(t.n)) + (t.n < text.length ? '▌' : ''); },
        onComplete: () => { lineTweens.delete(line); },
      });
      lineTweens.set(line, tween);
    });
  };
  reducedMotion.addEventListener('change', (event) => {
    if (!event.matches) return;
    gsap.killTweensOf(demo);
    gsap.set(demo, { clearProps: 'transform' });
    renderLines(demo.dataset.state as keyof typeof steps);
  });
  button.addEventListener('click', () => {
    const now = steps[demo.dataset.state as keyof typeof steps];
    demo.dataset.state = now.next;
    button.textContent = now.button;
    verdict.textContent = now.verdict;
    renderLines(now.next);
    if (!reducedMotion.matches && now.next === 'new') gsap.fromTo(demo, { x: -9 }, { x: 0, duration: 0.5, ease: 'elastic.out(1, .2)' });
  });
});

document.querySelectorAll<HTMLElement>('[data-carbon]').forEach((demo) => {
  const area = demo.querySelector('textarea')!;
  const out = ['tokens', 'energy', 'co2'].map((k) => demo.querySelector<HTMLElement>(`[data-${k}]`)!);
  const update = () => {
    const text = area.value.trim();
    // Same formula as the extension's content script
    const tokens = text ? Math.max(1, Math.ceil(0.6 * (text.length / 4) + 0.4 * text.split(/\s+/).length)) : 0;
    const wh = tokens * 0.003;
    out[0].textContent = String(tokens);
    out[1].textContent = wh.toFixed(3);
    out[2].textContent = (wh * 0.475).toFixed(4);
    demo.style.setProperty('--fill', String(Math.min(1, tokens / 120)));
  };
  area.addEventListener('input', update);
  update();
});

document.querySelectorAll<HTMLElement>('[data-bike]').forEach((demo) => {
  const verdict = demo.querySelector<HTMLElement>('.verdict')!;
  const stolen = demo.querySelector<HTMLButtonElement>('[data-stolen]')!;
  let owner = 0, flagged = false;
  const name = () => ['Alex', 'Sam'][owner];
  demo.querySelector('[data-transfer]')!.addEventListener('click', () => {
    if (flagged) {
      verdict.textContent = 'Transfer blocked: this bike is reported stolen';
      if (!reducedMotion.matches) gsap.fromTo(verdict, { x: -10 }, { x: 0, duration: 0.5, ease: 'elastic.out(1, .2)' });
      return;
    }
    owner = 1 - owner;
    demo.classList.toggle('moved', owner === 1);
    verdict.textContent = `${name()} is the registered owner`;
  });
  stolen.addEventListener('click', () => {
    flagged = !flagged;
    demo.classList.toggle('flagged', flagged);
    stolen.setAttribute('aria-pressed', String(flagged));
    stolen.textContent = flagged ? 'Mark recovered' : 'Report stolen';
    verdict.textContent = flagged ? `Stolen: registered to ${name()}` : `${name()} is the registered owner`;
  });
  reducedMotion.addEventListener('change', (event) => {
    if (!event.matches) return;
    gsap.killTweensOf(verdict);
    gsap.set(verdict, { clearProps: 'transform' });
  });
});

document.querySelectorAll<HTMLElement>('[data-scam]').forEach((demo) => {
  const area = demo.querySelector('textarea')!;
  const verdict = demo.querySelector<HTMLElement>('.verdict')!;
  const list = demo.querySelector<HTMLElement>('.reasons')!;
  const checks: [RegExp, string, number][] = [
    [/\b(urgent|now|today|immediately|expires?|blocked|suspended|on hold)\b/i, 'Pressure to act quickly', 0.3],
    [/(₹|\$|€|\bpay\b|\bfee\b|\bupi\b|cashback|prize|refund)/i, 'Talks about money', 0.3],
    [/(https?:\/\/|www\.)\S+/i, 'Contains a link', 0.2],
    [/\.(top|xyz|click|loan)\b/i, 'Unusual web address ending', 0.2],
    [/\b(otp|pin|password|approve|verify|kyc)\b/i, 'Asks you to approve or share something sensitive', 0.3],
  ];
  const update = () => {
    const hits = checks.filter(([re]) => re.test(area.value));
    const score = Math.min(1, hits.reduce((sum, h) => sum + h[2], 0));
    demo.style.setProperty('--risk', String(score));
    demo.dataset.level = score >= 0.7 ? 'high' : score >= 0.3 ? 'mid' : 'low';
    verdict.textContent = score >= 0.7 ? 'Likely a scam' : score >= 0.3 ? 'Suspicious' : 'No warning signs found here';
    list.replaceChildren(...hits.map((h) => Object.assign(document.createElement('li'), { textContent: h[1] })));
  };
  area.addEventListener('input', update);
  demo.querySelectorAll<HTMLButtonElement>('[data-sample]').forEach((b) => b.addEventListener('click', () => { area.value = b.dataset.sample!; update(); }));
  update();
});
