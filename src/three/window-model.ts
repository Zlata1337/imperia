/**
 * Параметрическая модель окна (процедурная геометрия, без загружаемых моделей).
 * Единицы — метры. Интерьер — +Z. Используется в «Солнечных часах» (герой) и в «Окне в руках» (конфигуратор).
 */
import { BoxGeometry, Group, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, Object3D, type Material } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export type Opening = 'fixed' | 'turn-left' | 'turn-right' | 'tilt-turn' | 'slide';
export type ProfileMaterial = 'alu' | 'pvc';
export interface WindowSpec { width: number; height: number; sashes: Opening[]; material: ProfileMaterial; color: string }
export type LayerKey = 'frame' | 'glass' | 'gasket' | 'sash' | 'hardware';

interface Rig { type: Opening; pivot: Group; cellW: number; parts: Record<Exclude<LayerKey, 'frame'>, Group> }

const DIM = {
  alu: { face: 0.05, depth: 0.075, sash: 0.056, mull: 0.07, r: 0.004 },
  pvc: { face: 0.066, depth: 0.07, sash: 0.078, mull: 0.09, r: 0.008 },
};

/** Explode: насколько каждый слой выдвигается вперёд (м) при полном «разборе». */
const EXPLODE: Record<Exclude<LayerKey, 'frame'>, number> = { glass: 0.24, gasket: 0.46, sash: 0.7, hardware: 0.95 };

export function buildWindow(spec: WindowSpec, opts: { shadows?: boolean } = {}) {
  const d = DIM[spec.material];
  const isAlu = spec.material === 'alu';
  const group = new Group();
  const geoms: { dispose(): void }[] = [];
  const mats: Material[] = [];

  const profile = new MeshStandardMaterial({ color: spec.color, metalness: isAlu ? 0.55 : 0.0, roughness: isAlu ? 0.38 : 0.42 });
  const rubber = new MeshStandardMaterial({ color: 0x141414, roughness: 0.92 });
  const spacer = new MeshStandardMaterial({ color: 0x8d9094, metalness: 0.6, roughness: 0.4 });
  const metal = new MeshStandardMaterial({ color: isAlu ? 0x1b1c1e : 0xf2f1ed, metalness: isAlu ? 0.7 : 0.1, roughness: 0.3 });
  const glass = new MeshPhysicalMaterial({ color: 0xe3ecef, metalness: 0, roughness: 0.03, transparent: true, opacity: 0.16, envMapIntensity: 1.4, depthWrite: false });
  mats.push(profile, rubber, spacer, metal, glass);

  const box = (w: number, h: number, z: number, mat: Material, rounded = true, cast = true) => {
    const g = rounded && Math.min(w, h, z) > d.r * 2.5 ? new RoundedBoxGeometry(w, h, z, 2, d.r) : new BoxGeometry(w, h, z);
    geoms.push(g);
    const m = new Mesh(g, mat);
    m.castShadow = !!opts.shadows && cast;
    m.receiveShadow = !!opts.shadows;
    return m;
  };
  /** Прямоугольная рамка из 4 брусков (внешний размер w×h, ширина лица f, глубина z). */
  const ring = (w: number, h: number, f: number, z: number, mat: Material, rounded = true, cast = true) => {
    const g = new Group();
    const top = box(w, f, z, mat, rounded, cast); top.position.y = h / 2 - f / 2;
    const bot = box(w, f, z, mat, rounded, cast); bot.position.y = -h / 2 + f / 2;
    const l = box(f, h - 2 * f, z, mat, rounded, cast); l.position.x = -w / 2 + f / 2;
    const r = box(f, h - 2 * f, z, mat, rounded, cast); r.position.x = w / 2 - f / 2;
    g.add(top, bot, l, r);
    return g;
  };

  const W = spec.width, H = spec.height, n = spec.sashes.length;
  const frame = new Group();
  frame.add(ring(W, H, d.face, d.depth, profile));
  const innerW = W - 2 * d.face, innerH = H - 2 * d.face;
  const cellW = (innerW - (n - 1) * d.mull) / n;
  for (let i = 1; i < n; i++) {
    const m = box(d.mull, innerH, d.depth * 0.96, profile);
    m.position.x = -innerW / 2 + i * cellW + (i - 0.5) * d.mull;
    frame.add(m);
  }
  group.add(frame);

  const rigs: Rig[] = [];
  const anchors = {} as Record<LayerKey, Object3D>;
  const anchor = (parent: Object3D, key: LayerKey, x: number, y: number, z = 0) => {
    if (anchors[key]) return;
    const a = new Object3D(); a.position.set(x, y, z); parent.add(a); anchors[key] = a;
  };
  anchor(frame, 'frame', W / 2, H / 2 - d.face / 2, 0);

  spec.sashes.forEach((type, i) => {
    const cx = -innerW / 2 + cellW / 2 + i * (cellW + d.mull);
    const fixed = type === 'fixed';
    const sw = cellW - 0.006, sh = innerH - 0.006;
    const face = fixed ? d.face * 0.42 : d.sash;
    const zFront = fixed ? 0.004 : d.depth * 0.18;

    const parts = { glass: new Group(), gasket: new Group(), sash: new Group(), hardware: new Group() };
    // Профиль створки (у глухой ячейки — штапик)
    parts.sash.add(ring(sw, sh, face, fixed ? d.depth * 0.5 : d.depth * 0.9, profile));
    // Стеклопакет: два стекла и дистанционная рамка
    const gw = sw - 2 * face + 0.02, gh = sh - 2 * face + 0.02;
    const p1 = box(gw, gh, 0.006, glass, false, false); p1.position.z = -0.014; p1.renderOrder = 2;
    const p2 = box(gw, gh, 0.006, glass, false, false); p2.position.z = 0.014; p2.renderOrder = 2;
    const sp = ring(gw - 0.004, gh - 0.004, 0.012, 0.018, spacer, false, false);
    parts.glass.add(sp, p1, p2);
    // Уплотнитель по периметру стекла
    parts.gasket.add(ring(gw + 0.004, gh + 0.004, 0.009, 0.034, rubber, false, false));
    // Ручка (только у открывающихся створок)
    if (!fixed) {
      const hingeRight = type === 'turn-right';
      const hx = hingeRight ? -sw / 2 + face / 2 : sw / 2 - face / 2;
      const plate = box(0.03, 0.075, 0.012, metal, false); plate.position.set(hx, 0, d.depth * 0.45 + 0.006);
      const lever = box(0.018, 0.12, 0.018, metal, false); lever.position.set(hx, -0.05, d.depth * 0.45 + 0.022);
      parts.hardware.add(plate, lever);
      if (type === 'slide') lever.position.y = 0;
    }

    // Шарнир: створка вращается вокруг своей стороны
    const pivot = new Group();
    const content = new Group();
    content.add(parts.sash, parts.glass, parts.gasket, parts.hardware);
    if (type === 'turn-left' || type === 'tilt-turn') { pivot.position.set(cx - sw / 2, 0, zFront); content.position.set(sw / 2, 0, 0); }
    else if (type === 'turn-right') { pivot.position.set(cx + sw / 2, 0, zFront); content.position.set(-sw / 2, 0, 0); }
    else pivot.position.set(cx, 0, zFront);
    if (type === 'tilt-turn') { pivot.position.set(cx, -sh / 2, zFront); content.position.set(0, sh / 2, 0); }
    pivot.add(content);
    group.add(pivot);
    rigs.push({ type, pivot, cellW, parts });

    anchor(parts.glass, 'glass', gw / 2, gh / 2 - 0.15, 0.02);
    anchor(parts.gasket, 'gasket', -gw / 2, gh / 2, 0.02);
    anchor(parts.sash, 'sash', sw / 2, -sh / 2 + 0.2, 0.04);
    if (!fixed) anchor(parts.hardware, 'hardware', type === 'turn-right' ? -sw / 2 + face / 2 : sw / 2 - face / 2, -0.11, d.depth * 0.45 + 0.03);
  });

  const base = rigs.map((r) => ({ x: r.pivot.position.x, z: r.pivot.position.z }));

  return {
    group,
    anchors,
    hasOpenable: rigs.some((r) => r.type !== 'fixed'),
    /** t: 0 — закрыто, 1 — открыто */
    setOpen(t: number) {
      rigs.forEach((r, i) => {
        r.pivot.rotation.set(0, 0, 0);
        r.pivot.position.x = base[i].x; r.pivot.position.z = base[i].z;
        if (r.type === 'turn-left') r.pivot.rotation.y = -1.15 * t;
        else if (r.type === 'turn-right') r.pivot.rotation.y = 1.15 * t;
        else if (r.type === 'tilt-turn') r.pivot.rotation.x = 0.2 * t;
        else if (r.type === 'slide') { r.pivot.position.z = base[i].z + 0.045 * Math.min(1, t * 4); r.pivot.position.x = base[i].x - r.cellW * 0.82 * t * (i === 0 ? -1 : 1); }
      });
    },
    /** e: 0 — собрано, 1 — разобрано на слои */
    setExplode(e: number) {
      rigs.forEach((r) => (Object.keys(EXPLODE) as (keyof typeof EXPLODE)[]).forEach((k) => { r.parts[k].position.z = EXPLODE[k] * e; }));
    },
    dispose() { geoms.forEach((g) => g.dispose()); mats.forEach((m) => m.dispose()); },
  };
}
export type WindowModel = ReturnType<typeof buildWindow>;
