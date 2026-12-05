/**
 * «Солнечные часы» — 3D-сцена первого экрана.
 * Светлая комната с панорамным алюминиевым окном. Прокрутка = время суток в Краснодаре (06:30 → 18:30):
 * солнце проходит по небу, тени импостов скользят по полу и стенам, меняется цвет света.
 */
import {
  ACESFilmicToneMapping, BackSide, Color, DirectionalLight, ExtrudeGeometry, HemisphereLight, Mesh, MeshStandardMaterial,
  PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Scene, Shape, ShaderMaterial, SphereGeometry, Vector3,
  WebGLRenderer, BoxGeometry, Path,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { buildWindow } from './window-model';

const KEYS = [0, 0.22, 0.5, 0.78, 1];
const SUN = ['#ff9f5a', '#ffd9b0', '#fff3e4', '#ffd29c', '#ff8a45'].map((c) => new Color(c));
const SUN_I = [2.2, 3.4, 3.8, 3.3, 2.0];
const SKY_TOP = ['#8aa3c7', '#86acd9', '#79a4da', '#90a9cf', '#5f6f9a'].map((c) => new Color(c));
const SKY_HOR = ['#f3c9a2', '#e6edf1', '#e3ecf3', '#f1d6b8', '#f2a36f'].map((c) => new Color(c));
const HEMI_I = [0.45, 0.7, 0.8, 0.68, 0.4];

function sample<T extends Color | number>(arr: T[], t: number): T {
  let i = 0; while (i < KEYS.length - 2 && t > KEYS[i + 1]) i++;
  const k = (t - KEYS[i]) / (KEYS[i + 1] - KEYS[i]);
  const a = arr[i], b = arr[i + 1];
  if (typeof a === 'number') return (a + ((b as number) - a) * k) as T;
  return (a as Color).clone().lerp(b as Color, k) as T;
}
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

export function mountDaylight(root: HTMLElement) {
  const host = root.querySelector<HTMLElement>('[data-canvas]')!;
  const timeEl = root.querySelector<HTMLElement>('[data-time]');
  const sunEl = root.querySelector<HTMLElement>('[data-sun]');
  const section = root.closest<HTMLElement>('[data-hero]') ?? root;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = innerWidth < 760;

  const renderer = new WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 1.75));
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  host.appendChild(renderer.domElement);

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.22;

  // Комната: ширина 9, высота 3.3, глубина 8. Стена с проёмом — в плоскости z = 0, интерьер — z > 0.
  const RW = 9, RH = 3.3, RD = 8;
  const OW = 5.2, OH = 2.75, SILL = 0.22;
  const plaster = new MeshStandardMaterial({ color: '#e9e4db', roughness: 0.95 });
  const floorMat = new MeshStandardMaterial({ color: '#cbbfae', roughness: 0.78 });
  const stone = new MeshStandardMaterial({ color: '#d8d1c4', roughness: 0.9 });

  const wallShape = new Shape();
  wallShape.moveTo(-RW / 2, 0); wallShape.lineTo(RW / 2, 0); wallShape.lineTo(RW / 2, RH); wallShape.lineTo(-RW / 2, RH); wallShape.lineTo(-RW / 2, 0);
  const hole = new Path();
  hole.moveTo(-OW / 2, SILL); hole.lineTo(-OW / 2, SILL + OH); hole.lineTo(OW / 2, SILL + OH); hole.lineTo(OW / 2, SILL); hole.lineTo(-OW / 2, SILL);
  wallShape.holes.push(hole);
  const wall = new Mesh(new ExtrudeGeometry(wallShape, { depth: 0.4, bevelEnabled: false }), plaster);
  wall.position.z = -0.4; wall.castShadow = true; wall.receiveShadow = true;
  scene.add(wall);

  const plane = (w: number, h: number, mat: MeshStandardMaterial) => { const m = new Mesh(new PlaneGeometry(w, h), mat); m.receiveShadow = true; scene.add(m); return m; };
  const floor = plane(RW, RD, floorMat); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, RD / 2);
  const ceil = plane(RW, RD, plaster); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, RH, RD / 2);
  const left = plane(RD, RH, plaster); left.rotation.y = Math.PI / 2; left.position.set(-RW / 2, RH / 2, RD / 2);
  const right = plane(RD, RH, plaster); right.rotation.y = -Math.PI / 2; right.position.set(RW / 2, RH / 2, RD / 2);
  // Терраса снаружи и горизонт
  const terrace = new Mesh(new PlaneGeometry(60, 40), stone); terrace.rotation.x = -Math.PI / 2; terrace.position.set(0, -0.02, -20.4); terrace.receiveShadow = true; scene.add(terrace);
  const parapet = new Mesh(new BoxGeometry(30, 0.9, 0.25), stone); parapet.position.set(0, 0.45, -7.5); parapet.castShadow = true; scene.add(parapet);

  // Мебель — для масштаба: низкая каменная скамья и столик
  const bench = new Mesh(new RoundedBoxGeometry(2.6, 0.42, 0.6, 3, 0.03), new MeshStandardMaterial({ color: '#bdb3a4', roughness: 0.85 }));
  bench.position.set(-2.2, 0.21, 1.6); bench.castShadow = true; bench.receiveShadow = true; scene.add(bench);
  const table = new Mesh(new RoundedBoxGeometry(0.8, 0.36, 0.8, 3, 0.02), new MeshStandardMaterial({ color: '#2a2a2a', roughness: 0.5, metalness: 0.2 }));
  table.position.set(1.9, 0.18, 2.6); table.castShadow = true; table.receiveShadow = true; scene.add(table);

  // Небо — градиентная сфера
  const skyMat = new ShaderMaterial({
    side: BackSide, depthWrite: false,
    uniforms: { top: { value: new Color() }, horizon: { value: new Color() } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 horizon; varying vec3 vP; void main(){ float h = clamp(vP.y*1.6+0.08,0.0,1.0); gl_FragColor = vec4(mix(horizon, top, pow(h,0.7)), 1.0); }',
  });
  const sky = new Mesh(new SphereGeometry(90, 32, 16), skyMat); scene.add(sky);

  // Окно: панорамное, алюминий, графит
  const win = buildWindow({ width: OW, height: OH, sashes: ['fixed', 'turn-left', 'fixed'], material: 'alu', color: '#2b2d30' }, { shadows: true });
  win.group.position.set(0, SILL + OH / 2, -0.2);
  scene.add(win.group);

  // Свет
  const hemi = new HemisphereLight('#dfe8f2', '#b8a58c', 0.6); scene.add(hemi);
  const sun = new DirectionalLight('#fff', 3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 70 });
  sun.shadow.bias = -0.0004; sun.shadow.radius = 4; sun.shadow.normalBias = 0.025;
  sun.target.position.set(0, 0, 2.6);
  scene.add(sun, sun.target);

  const camera = new PerspectiveCamera(40, 1, 0.1, 200);
  const look = new Vector3(0, 1.45, 0);

  let target = reduce ? 0.7 : 0.08, cur = target, px = 0, py = 0, tpx = 0, tpy = 0, scrollP = 0;
  let visible = true, raf = 0, w = 0, h = 0;

  function resize() {
    w = host.clientWidth; h = host.clientHeight;
    renderer.setSize(w, h, false);
    const aspect = w / h;
    camera.aspect = aspect;
    camera.fov = aspect < 0.8 ? 62 : aspect < 1.2 ? 50 : 40;
    camera.updateProjectionMatrix();
    kick();
  }

  function apply(t: number) {
    const hour = 6.5 + 12 * t;
    const az = (-68 + 136 * t) * Math.PI / 180;
    const el = (7 + 52 * Math.sin(Math.PI * t)) * Math.PI / 180;
    const dir = new Vector3(Math.cos(el) * Math.sin(az), Math.sin(el), -Math.cos(el) * Math.cos(az));
    sun.position.copy(sun.target.position).addScaledVector(dir, 40);
    sun.color.copy(sample(SUN, t));
    sun.intensity = sample(SUN_I, t);
    hemi.intensity = sample(HEMI_I, t);
    hemi.color.copy(sample(SKY_TOP, t)).lerp(new Color('#ffffff'), 0.5);
    skyMat.uniforms.top.value.copy(sample(SKY_TOP, t));
    skyMat.uniforms.horizon.value.copy(sample(SKY_HOR, t));
    win.setOpen(clamp((t - 0.35) / 0.3) * clamp((0.95 - t) / 0.2)); // створка приоткрывается днём и закрывается к вечеру
    if (timeEl) { const H = Math.floor(hour), M = Math.round((hour - H) * 60 / 5) * 5; timeEl.textContent = `${String(H + (M === 60 ? 1 : 0)).padStart(2, '0')}:${String(M % 60).padStart(2, '0')}`; }
    if (sunEl) sunEl.textContent = `${Math.round(el * 180 / Math.PI)}°`;
  }

  function frame() {
    raf = 0;
    cur += (target - cur) * (reduce ? 1 : 0.085);
    px += (tpx - px) * 0.06; py += (tpy - py) * 0.06;
    apply(cur);
    const aspect = w / h;
    const z = (aspect < 0.8 ? 7.4 : aspect < 1.2 ? 6.8 : 6.3) - 1.3 * scrollP;
    camera.position.set(px * 0.35, 1.55 + py * 0.12, z);
    camera.lookAt(look.x + px * 0.15, look.y, look.z);
    renderer.render(scene, camera);
    if (!root.classList.contains('is-ready')) root.classList.add('is-ready');
    if (visible && (Math.abs(target - cur) > 1e-4 || Math.abs(tpx - px) > 1e-3 || Math.abs(tpy - py) > 1e-3)) kick();
  }
  function kick() { if (!raf && visible) raf = requestAnimationFrame(frame); }

  function onScroll() {
    const r = section.getBoundingClientRect();
    const span = Math.max(1, r.height - innerHeight);
    scrollP = clamp(-r.top / span);
    if (!reduce) target = 0.08 + 0.9 * scrollP;
    root.style.setProperty('--p', scrollP.toFixed(3));
    kick();
  }
  function onPointer(e: PointerEvent) {
    if (reduce || e.pointerType !== 'mouse') return;
    tpx = (e.clientX / innerWidth) * 2 - 1; tpy = -((e.clientY / innerHeight) * 2 - 1);
    kick();
  }

  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) kick(); });
  io.observe(host);
  new ResizeObserver(resize).observe(host);
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('pointermove', onPointer, { passive: true });
  document.addEventListener('visibilitychange', () => { visible = !document.hidden; if (visible) kick(); });
  resize(); onScroll(); cur = target; kick();
}
