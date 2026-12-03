import {
  BufferAttribute, BufferGeometry, Color, Group, IcosahedronGeometry,
  LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial, OrthographicCamera,
  Scene, SphereGeometry, Vector3, WebGLRenderer,
} from 'three';

const coordinates = [
  [-1.57, 0.79, 0.08], [1.50, 0.96, 0.12], [1.35, -1.08, 0.54],
  [0, 0, 0], [-2.10, 0.55, -0.75], [-0.55, 1.48, -0.64],
  [0.83, 1.61, -0.68], [2.30, 0.65, -0.75], [1.95, -0.31, -1.03],
  [2.00, -1.30, -0.62], [-1.97, -0.76, 0.51], [-1.52, -1.45, -0.42],
  [-0.43, -1.11, 0.57], [0.47, 0.41, 1.62], [0.52, -0.91, -1.15],
];
const edges = [
  [0, 3], [0, 4], [0, 5], [0, 10], [0, 13], [1, 3], [1, 5], [1, 6], [1, 7],
  [1, 8], [1, 13], [2, 3], [2, 9], [2, 12], [2, 14], [3, 5], [3, 8], [3, 10],
  [3, 12], [3, 13], [3, 14], [4, 5], [4, 10], [5, 6], [6, 7], [7, 8], [8, 9],
  [8, 14], [9, 14], [10, 11], [10, 12], [11, 12], [12, 14],
];
const colors = [0xc6ff64, 0x7dc8ff, 0xff967e];

export function mountGraph(frame: HTMLElement): (() => void) | undefined {
  const stage = frame.querySelector<HTMLElement>('.graph-stage')!;
  const labels = [...stage.querySelectorAll<HTMLAnchorElement>('.graph-node')];
  const button = frame.querySelector<HTMLButtonElement>('.graph-motion')!;
  const hint = frame.querySelector<HTMLElement>('.graph-hint')!;
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  } catch {
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
  renderer.domElement.setAttribute('aria-hidden', 'true');
  renderer.domElement.className = 'graph-canvas';
  stage.prepend(renderer.domElement);
  const scene = new Scene();
  const camera = new OrthographicCamera(-3, 3, 2, -2, 0.1, 40);
  camera.position.z = 9;
  const graph = new Group();
  scene.add(graph);
  const points = coordinates.map(([x, y, z]) => new Vector3(x, y, z));
  const links = new BufferGeometry();
  links.setAttribute('position', new BufferAttribute(new Float32Array(edges.flatMap(([a, b]) =>
    [...points[a].toArray(), ...points[b].toArray()])), 3));
  const lineMaterial = new LineBasicMaterial({ color: new Color('#cdbaff'), transparent: true, opacity: 0.59 });
  graph.add(new LineSegments(links, lineMaterial));

  const sphere = new SphereGeometry(1, 14, 10);
  const nodeMaterials = [...colors, 0xcbb9ff].map(color => new MeshBasicMaterial({ color }));
  points.forEach((point, index) => {
    if (index === 3) return;
    const node = new Mesh(sphere, nodeMaterials[index < 3 ? index : 3]);
    node.position.copy(point);
    node.scale.setScalar(index < 3 ? 0.09 : index % 2 ? 0.038 : 0.053);
    graph.add(node);
  });

  const core = new IcosahedronGeometry(0.63, 2);
  const coreMaterial = new MeshBasicMaterial({ color: '#e5c4ff', wireframe: true, transparent: true, opacity: 0.84 });
  graph.add(new Mesh(core, coreMaterial));
  const coreInner = new Mesh(sphere, new MeshBasicMaterial({ color: '#552bb0' }));
  coreInner.scale.setScalar(0.58);
  graph.add(coreInner);

  const events = new AbortController();
  const { signal } = events;
  const projected = new Vector3();
  let pointer: { id: number; x: number; y: number } | undefined;
  let tap: { id: number; x: number; y: number; link: HTMLAnchorElement } | undefined;
  let paused = false;
  let visible = true;
  let contextLost = false;
  let animation = 0;
  let elapsed = 0;
  let previous = 0;
  let tilt = -0.07;
  let turn = -0.18;

  const canAnimate = () => !paused && visible && !document.hidden &&
    !pointer && !tap && !stage.contains(document.activeElement) && !contextLost;
  function paint() {
    graph.rotation.set(tilt + Math.sin(elapsed * 0.6) * 0.09, turn + Math.sin(elapsed * 0.54) * 0.29, -0.02);
    graph.updateMatrixWorld(true);
    labels.forEach((label, index) => {
      projected.copy(points[index]).applyMatrix4(graph.matrixWorld).project(camera);
      label.style.setProperty('--live-x', `${(projected.x + 1) * 50}%`);
      label.style.setProperty('--live-y', `${(1 - projected.y) * 50}%`);
    });
    renderer.render(scene, camera);
  }

  function tick(now: number) {
    animation = 0;
    if (!canAnimate()) return;
    if (previous) elapsed += Math.min(now - previous, 40) / 1000;
    previous = now;
    paint();
    updateLoop();
  }

  function updateLoop() {
    if (canAnimate()) {
      if (!animation) animation = requestAnimationFrame(tick);
    } else {
      cancelAnimationFrame(animation);
      animation = previous = 0;
    }
  }

  function fit() {
    const { clientWidth: width, clientHeight: height } = stage;
    if (!width || !height || contextLost) return;
    const ratio = width / height;
    const halfWidth = Math.max(2.84, 1.97 * ratio);
    camera.left = -halfWidth;
    camera.right = halfWidth;
    camera.top = halfWidth / ratio;
    camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
    paint();
  }

  renderer.domElement.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
    renderer.domElement.setPointerCapture(event.pointerId);
    frame.classList.add('is-dragging');
    updateLoop();
  }, { signal });
  renderer.domElement.addEventListener('pointermove', (event) => {
    if (!pointer || pointer.id !== event.pointerId) return;
    turn += (event.clientX - pointer.x) * 0.009;
    tilt += (event.clientY - pointer.y) * 0.008;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    paint();
  }, { signal });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    renderer.domElement.addEventListener(type, (event) => {
      if ((event as PointerEvent).pointerId !== pointer?.id) return;
      pointer = undefined;
      frame.classList.remove('is-dragging');
      updateLoop();
    }, { signal });
  }

  for (const link of labels) {
    link.addEventListener('pointerdown', (event) => {
      if (event.pointerType !== 'touch' || !event.isPrimary) return;
      tap = { id: event.pointerId, x: event.clientX, y: event.clientY, link };
      updateLoop();
    }, { signal });
  }
  stage.addEventListener('pointercancel', (event) => {
    if (tap?.id !== event.pointerId) return;
    tap = undefined;
    updateLoop();
  }, { signal });
  stage.addEventListener('pointerup', (event) => {
    if (!tap || tap.id !== event.pointerId) return;
    const { x, y, link } = tap;
    tap = undefined;
    // A touch release can follow a captured canvas drag without a synthesized click.
    const releasedOn = document.elementFromPoint(event.clientX, event.clientY);
    if (link.contains(releasedOn) && Math.hypot(event.clientX - x, event.clientY - y) < 10) {
      event.preventDefault();
      link.click();
    }
    updateLoop();
  }, { signal });

  button.addEventListener('click', () => {
    paused = !paused;
    button.textContent = paused ? 'Resume motion' : 'Pause motion';
    updateLoop();
  }, { signal });
  frame.addEventListener('focusin', updateLoop, { signal });
  frame.addEventListener('focusout', () => queueMicrotask(updateLoop), { signal });
  document.addEventListener('visibilitychange', updateLoop, { signal });

  const resize = new ResizeObserver(fit);
  resize.observe(stage);
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    updateLoop();
  });
  visibility.observe(stage);
  const dispose = () => {
    if (contextLost) return;
    contextLost = true;
    updateLoop();
    events.abort();
    resize.disconnect();
    visibility.disconnect();
    frame.classList.remove('has-webgl', 'is-dragging');
    button.hidden = true;
    hint.textContent = 'Select a project node to explore';
    renderer.domElement.remove();
    renderer.dispose();
    [links, sphere, core].forEach(geometry => geometry.dispose());
    [lineMaterial, coreMaterial, coreInner.material, ...nodeMaterials].forEach(material => material.dispose());
  };
  renderer.domElement.addEventListener('webglcontextlost', dispose, { signal });

  fit();
  frame.classList.add('has-webgl');
  button.hidden = false;
  hint.textContent = 'Drag to rotate · Select a node to explore';
  updateLoop();
  return dispose;
}
