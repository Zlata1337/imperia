/**
 * «Окно в руках» — 3D-конфигуратор. Окно строится кодом по параметрам формы;
 * модель вращается, створки открываются по-настоящему, «Разобрать» раскладывает окно на слои с подписями.
 */
import { ACESFilmicToneMapping, DirectionalLight, Mesh, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Scene, ShadowMaterial, Vector3, WebGLRenderer } from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { buildWindow, type LayerKey, type Opening, type ProfileMaterial, type WindowModel } from './window-model';

export const COLORS: Record<string, { hex: string; name: string }> = {
  white: { hex: '#efeeea', name: 'Белый, RAL 9016' },
  anthracite: { hex: '#383e42', name: 'Антрацит, RAL 7016' },
  black: { hex: '#1f1f1f', name: 'Чёрный, RAL 9005' },
  bronze: { hex: '#5d4a3a', name: 'Бронза' },
};
const LABELS: Record<LayerKey, string> = { frame: 'Рама', glass: 'Стеклопакет', gasket: 'Уплотнитель', sash: 'Створка', hardware: 'Фурнитура' };

export function mountStudio(root: HTMLElement) {
  const host = root.querySelector<HTMLElement>('[data-canvas]')!;
  const form = root.querySelector<HTMLFormElement>('[data-studio-form]')!;
  const labelsEl = root.querySelector<HTMLElement>('[data-labels]')!;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  host.appendChild(renderer.domElement);

  const scene = new Scene();
  scene.environment = new PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.85;
  const key = new DirectionalLight('#fff1e0', 2.4); key.position.set(-3, 5, 6); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 20 }); key.shadow.bias = -0.0005; key.shadow.radius = 6;
  const rim = new DirectionalLight('#cfe0ff', 1.2); rim.position.set(4, 3, -5);
  scene.add(key, rim);
  const ground = new Mesh(new PlaneGeometry(30, 30), new ShadowMaterial({ opacity: 0.32 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

  const camera = new PerspectiveCamera(30, 1, 0.1, 100);
  const controls = new OrbitControls(camera, renderer.domElement);
  Object.assign(controls, { enableZoom: false, enablePan: false, enableDamping: true, dampingFactor: 0.08, minAzimuthAngle: -1.1, maxAzimuthAngle: 1.1, minPolarAngle: 1.1, maxPolarAngle: 1.62, rotateSpeed: 0.7 });
  controls.addEventListener('change', () => kick());

  let model: WindowModel | null = null;
  let H = 1.4;
  let openT = 0, openTarget = 0, exT = 0, exTarget = 0, visible = true, raf = 0, w = 0, h = 0;
  const labelNodes = {} as Record<LayerKey, HTMLElement>;
  (Object.keys(LABELS) as LayerKey[]).forEach((k) => { const s = document.createElement('span'); s.className = 'studio__label'; s.textContent = LABELS[k]; labelsEl.appendChild(s); labelNodes[k] = s; });

  const read = () => {
    const fd = new FormData(form);
    const material = (fd.get('material') as ProfileMaterial) || 'alu';
    const count = Number(fd.get('count') || 2);
    const sashes: Opening[] = [];
    for (let i = 0; i < count; i++) {
      let t = (fd.get(`sash${i}`) as Opening) || 'fixed';
      if (t === 'slide' && material !== 'alu') t = 'tilt-turn';
      sashes.push(t);
    }
    return { material, color: String(fd.get('color') || 'anthracite'), width: Number(fd.get('width') || 1500), height: Number(fd.get('height') || 1400), sashes };
  };

  function rebuild() {
    const s = read();
    if (model) { scene.remove(model.group); model.dispose(); }
    model = buildWindow({ width: s.width / 1000, height: s.height / 1000, sashes: s.sashes, material: s.material, color: COLORS[s.color]?.hex ?? '#383e42' }, { shadows: true });
    H = s.height / 1000;
    model.group.position.y = H / 2 + 0.02;
    scene.add(model.group);
    model.setOpen(openT); model.setExplode(exT);
    const target = new Vector3(0, H / 2 + 0.02, 0);
    const dist = Math.max(s.width / 1000 * 1.45, H * 1.85, 2.4) / Math.tan((camera.fov * Math.PI) / 360) * 0.62;
    const dir = camera.position.clone().sub(controls.target);
    if (dir.lengthSq() < 1e-6) dir.set(Math.sin(0.55), 0.12, Math.cos(0.55));
    controls.target.copy(target);
    camera.position.copy(target).addScaledVector(dir.normalize(), dist);
    controls.update();
    root.dispatchEvent(new CustomEvent('studio:change', { detail: s }));
    kick();
  }

  function resize() {
    w = host.clientWidth; h = host.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w / h < 0.9 ? 40 : 30;
    camera.updateProjectionMatrix();
    rebuild();
  }

  const v = new Vector3();
  function frame() {
    raf = 0;
    const k = reduce ? 1 : 0.09;
    openT += (openTarget - openT) * k; exT += (exTarget - exT) * k;
    if (model) { model.setOpen(openT); model.setExplode(exT); }
    controls.update();
    renderer.render(scene, camera);
    const show = Math.max(0, (exT - 0.55) / 0.45);
    (Object.keys(labelNodes) as LayerKey[]).forEach((key) => {
      const a = model?.anchors[key]; const n = labelNodes[key];
      if (!a || show <= 0) { n.style.opacity = '0'; return; }
      a.getWorldPosition(v).project(camera);
      n.style.opacity = String(show);
      n.style.transform = `translate(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * h}px)`;
    });
    if (!root.classList.contains('is-ready')) root.classList.add('is-ready');
    if (visible && (Math.abs(openTarget - openT) > 1e-3 || Math.abs(exTarget - exT) > 1e-3)) kick();
  }
  function kick() { if (!raf && visible) raf = requestAnimationFrame(frame); }

  form.addEventListener('input', () => rebuild());
  root.querySelector('[data-open]')?.addEventListener('click', (e) => {
    openTarget = openTarget ? 0 : 1; if (openTarget) exTarget = 0;
    (e.currentTarget as HTMLElement).setAttribute('aria-pressed', String(!!openTarget));
    root.querySelector('[data-explode]')?.setAttribute('aria-pressed', String(!!exTarget));
    kick();
  });
  root.querySelector('[data-explode]')?.addEventListener('click', (e) => {
    exTarget = exTarget ? 0 : 1; if (exTarget) openTarget = 0;
    (e.currentTarget as HTMLElement).setAttribute('aria-pressed', String(!!exTarget));
    root.querySelector('[data-open]')?.setAttribute('aria-pressed', String(!!openTarget));
    kick();
  });

  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) kick(); }).observe(host);
  new ResizeObserver(resize).observe(host);
  resize();
}
