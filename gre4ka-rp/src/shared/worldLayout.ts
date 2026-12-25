import {
  CollisionShape,
  ElevationSurface,
  InteriorFurnitureDef,
  InteriorLayoutDef,
  InteriorRoomDef,
  InteriorWallSegment,
  InteriorWindowDef,
} from './types';
import { SIGNAL_INTERSECTIONS } from './trafficAndNav';

export interface ExteriorBuildingDef {
  id: string;
  interiorId: string;
  name: string;
  district: string;
  x: number;
  z: number;
  w: number;
  h: number;
  d: number;
  facade: 'white' | 'purple' | 'warm' | 'glass' | 'beige' | 'brick';
  sign?: {
    text: string;
    bg: string;
    fg: string;
    border: string;
    glow?: boolean;
    side?: 'front' | 'back' | 'left' | 'right';
  };
}

// === ALL 22 BUILDINGS IN GRE4KA RP (EXACT MATCH WITH CITY BUILDER) ===
export const EXTERIOR_BUILDINGS: ExteriorBuildingDef[] = [
  // 1. Downtown
  { id: 'bld_bank', interiorId: 'int_bank', name: 'GRE4KA BANK', district: 'Центр города', x: 26, z: -28, w: 22, h: 26, d: 18, facade: 'glass', sign: { text: 'GRE4KA BANK', bg: '#141726', fg: '#4ade80', border: '#22c55e', glow: true, side: 'front' } },
  { id: 'bld_electronics', interiorId: 'int_electronics', name: 'G-STORE', district: 'Центр города', x: 22, z: -11, w: 10, h: 8, d: 10, facade: 'glass', sign: { text: 'G-STORE', bg: '#0c2330', fg: '#22d3ee', border: '#06b6d4', glow: true, side: 'left' } },
  { id: 'bld_media', interiorId: 'int_media', name: 'GRE4KA NEWS', district: 'Центр города', x: -28, z: -28, w: 20, h: 14, d: 18, facade: 'warm', sign: { text: 'GRE4KA NEWS', bg: '#2b1320', fg: '#f9a8d4', border: '#ec4899', glow: true, side: 'front' } },
  { id: 'bld_clothing', interiorId: 'int_clothing', name: 'БУТИК СТИЛЬ', district: 'Центр города', x: 28, z: 26, w: 20, h: 32, d: 18, facade: 'glass', sign: { text: 'БУТИК СТИЛЬ', bg: '#231029', fg: '#f0abfc', border: '#e879f9', glow: true, side: 'left' } },
  { id: 'bld_downtown_apt', interiorId: 'int_downtown_apt', name: 'Апартаменты «Север»', district: 'Центр города', x: -28, z: 26, w: 18, h: 18, d: 18, facade: 'purple', sign: { text: 'АПАРТАМЕНТЫ', bg: '#1d1629', fg: '#ddd6fe', border: '#a78bfa', side: 'right' } },

  // 2. Residential
  { id: 'bld_shop', interiorId: 'int_shop', name: 'ОРБИТА 24/7', district: 'Жилой район', x: -28, z: 86, w: 22, h: 13, d: 16, facade: 'purple', sign: { text: 'ОРБИТА 24/7', bg: '#1b1628', fg: '#fde68a', border: '#f59e0b', glow: true, side: 'back' } },
  { id: 'bld_jobs', interiorId: 'int_jobs', name: 'Центр занятости', district: 'Жилой район', x: 28, z: 86, w: 22, h: 16, d: 16, facade: 'warm', sign: { text: 'РАБОТА', bg: '#1e1b29', fg: '#fef08a', border: '#eab308', glow: true, side: 'back' } },
  { id: 'bld_res_apt1', interiorId: 'int_res_apt1', name: 'Дом на Закатной, 4', district: 'Жилой район', x: -28, z: 108, w: 18, h: 14, d: 12, facade: 'purple', sign: { text: 'ЗАКАТНАЯ 4', bg: '#1f182c', fg: '#e9d5ff', border: '#a78bfa', side: 'back' } },
  { id: 'bld_res_apt2', interiorId: 'int_res_apt2', name: 'Дом Бульварный, 8', district: 'Жилой район', x: 28, z: 108, w: 18, h: 12, d: 12, facade: 'beige', sign: { text: 'БУЛЬВАРНАЯ 8', bg: '#26201a', fg: '#fde68a', border: '#f59e0b', side: 'back' } },

  // 3. Auto District
  { id: 'bld_dealership', interiorId: 'int_dealership', name: 'Car Dealership', district: 'Автомобильный район', x: 92, z: -26, w: 26, h: 9, d: 18, facade: 'white', sign: { text: 'Car Dealership', bg: '#1d1228', fg: '#ff77c2', border: '#f472b6', glow: true, side: 'front' } },
  { id: 'bld_taxipark', interiorId: 'int_taxipark', name: 'ТАКСОПАРК', district: 'Автомобильный район', x: 78, z: -2, w: 10, h: 6.5, d: 8, facade: 'warm', sign: { text: 'ТАКСОПАРК', bg: '#241f0c', fg: '#fde047', border: '#eab308', glow: true, side: 'left' } },
  { id: 'bld_sto', interiorId: 'int_sto', name: 'СТО ВЕКТОР', district: 'Автомобильный район', x: 98, z: 22, w: 18, h: 8, d: 16, facade: 'white', sign: { text: 'СТО ВЕКТОР', bg: '#131d2c', fg: '#7dd3fc', border: '#38bdf8', glow: true, side: 'left' } },
  { id: 'bld_drivingschool', interiorId: 'int_drivingschool', name: 'АВТОШКОЛА', district: 'Автомобильный район', x: 78, z: 30, w: 12, h: 7.5, d: 10, facade: 'beige', sign: { text: 'АВТОШКОЛА', bg: '#0c2130', fg: '#7dd3fc', border: '#0ea5e9', side: 'left' } },

  // 4. Government District
  { id: 'bld_police', interiorId: 'int_police', name: 'POLICE · МВД', district: 'Государственный квартал', x: -96, z: -24, w: 18, h: 11, d: 16, facade: 'beige', sign: { text: 'POLICE · МВД', bg: '#102033', fg: '#7dd3fc', border: '#38bdf8', side: 'right' } },
  { id: 'bld_dps', interiorId: 'int_dps', name: 'ППС · ДПС', district: 'Государственный квартал', x: -78, z: -22, w: 9, h: 7, d: 16, facade: 'beige', sign: { text: 'ППС · ДПС', bg: '#0f2438', fg: '#93c5fd', border: '#2563eb', side: 'right' } },
  { id: 'bld_hospital', interiorId: 'int_hospital', name: 'Hospital · EMS', district: 'Государственный квартал', x: -124, z: 30, w: 18, h: 22, d: 16, facade: 'white', sign: { text: 'Hospital · EMS', bg: '#f8fafc', fg: '#ef4444', border: '#ef4444', side: 'right' } },
  { id: 'bld_government', interiorId: 'int_government', name: 'ПРАВИТЕЛЬСТВО', district: 'Государственный квартал', x: -94, z: 34, w: 18, h: 13, d: 18, facade: 'beige', sign: { text: 'ПРАВИТЕЛЬСТВО', bg: '#1e1b2d', fg: '#ddd6fe', border: '#8b5cf6', side: 'right' } },
  { id: 'bld_army', interiorId: 'int_army', name: 'АРМИЯ · КПП', district: 'Государственный квартал', x: -136, z: -16, w: 16, h: 9, d: 14, facade: 'brick', sign: { text: 'АРМИЯ · КПП', bg: '#122417', fg: '#86efac', border: '#22c55e', side: 'right' } },

  // 5. Industrial District
  { id: 'bld_warehouse', interiorId: 'int_warehouse', name: 'СКЛАД', district: 'Промышленный район', x: -96, z: -92, w: 24, h: 10, d: 14, facade: 'brick', sign: { text: 'СКЛАД', bg: '#261812', fg: '#fb923c', border: '#ea580c', side: 'front' } },

  // 6. Rich Villas & Security
  { id: 'bld_security', interiorId: 'int_security', name: 'ЧОП «ЩИТ»', district: 'Квартал Вилл', x: 108, z: 92, w: 18, h: 8, d: 16, facade: 'white', sign: { text: 'ЧОП «ЩИТ»', bg: '#1c1528', fg: '#e9d5ff', border: '#a78bfa', side: 'left' } },
  { id: 'bld_villa', interiorId: 'int_villa', name: 'Вилла «Аметист»', district: 'Квартал Вилл', x: 96, z: 114, w: 18, h: 7, d: 14, facade: 'beige', sign: { text: 'ВИЛЛА АМЕТИСТ', bg: '#21152c', fg: '#f5d0fe', border: '#c084fc', side: 'back' } },

  // 7. Suburban Cottage
  { id: 'bld_cottage', interiorId: 'int_cottage', name: 'Дом у сосен', district: 'Пригород и набережная', x: 84, z: -92, w: 14, h: 7, d: 12, facade: 'warm', sign: { text: 'ДОМ У СОСЕН', bg: '#19261d', fg: '#bbf7d0', border: '#4ade80', side: 'front' } },
];

// === EXTERIOR COMPOUND COLLIDERS (Boxes & Cylinders matching REAL shapes!) ===
export const EXTERIOR_COMPOUND_COLLIDERS: CollisionShape[] = [
  // All 22 building solid shells
  ...EXTERIOR_BUILDINGS.map<CollisionShape>((b) => ({
    id: `col_${b.id}`,
    kind: 'box',
    tag: 'building',
    buildingId: b.id,
    cx: b.x,
    cz: b.z,
    w: b.w + 0.5,
    d: b.d + 0.5,
    minY: 0,
    maxY: b.h + 0.6,
  })),

  // Bus stop at (11, 42) rotated -PI/2 => back glass runs along X=11.9, bench inside at X=11.42
  { id: 'col_busstop_back', kind: 'box', tag: 'barrier', cx: 11.9, cz: 42, w: 0.22, d: 4.9, minY: 0, maxY: 2.8 },
  { id: 'col_busstop_bench', kind: 'box', tag: 'furniture', cx: 11.42, cz: 42, w: 0.55, d: 3.2, minY: 0, maxY: 0.65 },
  { id: 'col_busstop_post1', kind: 'box', tag: 'pillar', cx: 11.9, cz: 39.65, w: 0.22, d: 0.22, minY: 0, maxY: 2.85 },
  { id: 'col_busstop_post2', kind: 'box', tag: 'pillar', cx: 11.9, cz: 44.35, w: 0.22, d: 0.22, minY: 0, maxY: 2.85 },

  // Plaza fountain basin rim (walkable outer slab, solid inner water cylinder!)
  { id: 'col_fountain_basin', kind: 'cylinder', tag: 'fountain', cx: -14, cz: 14, radius: 4.55, minY: 0, maxY: 0.85 },

  // Gas station canopy pillars (pass-through space underneath!)
  { id: 'col_gas_pillar_w', kind: 'box', tag: 'pillar', cx: 73.5, cz: -42, w: 0.6, d: 0.6, minY: 0, maxY: 4.8 },
  { id: 'col_gas_pillar_e', kind: 'box', tag: 'pillar', cx: 82.5, cz: -42, w: 0.6, d: 0.6, minY: 0, maxY: 4.8 },

  // Dealership portal sign posts (walk/drive cleanly between them!)
  { id: 'col_dealer_post_n', kind: 'box', tag: 'pillar', cx: 74, cz: -18, w: 0.72, d: 0.72, minY: 0, maxY: 8.2 },
  { id: 'col_dealer_post_s', kind: 'box', tag: 'pillar', cx: 74, cz: -8, w: 0.72, d: 0.72, minY: 0, maxY: 8.2 },

  // Dealership showcase parked cars
  { id: 'col_showcase_car_1', kind: 'box', tag: 'vehicle', cx: 86, cz: -9, w: 4.55, d: 1.98, rotY: -Math.PI * 0.35, minY: 0, maxY: 1.4 },
  { id: 'col_showcase_car_2', kind: 'box', tag: 'vehicle', cx: 95, cz: -9, w: 4.6, d: 2.02, rotY: -Math.PI * 0.55, minY: 0, maxY: 1.4 },

  // Industrial factory chimneys (cylinders!)
  { id: 'col_chimney_1', kind: 'cylinder', tag: 'pillar', cx: -106, cz: -84, radius: 1.65, minY: 0, maxY: 26 },
  { id: 'col_chimney_2', kind: 'cylinder', tag: 'pillar', cx: -82, cz: -86, radius: 1.65, minY: 0, maxY: 26 },

  // Industrial shipping containers (exact footprint!)
  { id: 'col_cont_1', kind: 'box', tag: 'container', cx: -86, cz: -104, w: 6.9, d: 2.7, minY: 0, maxY: 2.9 },
  { id: 'col_cont_2', kind: 'box', tag: 'container', cx: -98, cz: -106, w: 6.9, d: 2.7, minY: 0, maxY: 2.9 },
  { id: 'col_cont_3', kind: 'box', tag: 'container', cx: -112, cz: -104, w: 6.9, d: 2.7, minY: 0, maxY: 2.9 },
  { id: 'col_cont_4', kind: 'box', tag: 'container', cx: -112, cz: -96, w: 6.9, d: 2.7, minY: 0, maxY: 2.9 },

  // Entertainment plaza stage back arch wall (stage deck itself is walkable!)
  { id: 'col_stage_arch', kind: 'box', tag: 'stage', cx: 0, cz: -98.8, w: 16.4, d: 0.7, minY: 1.2, maxY: 6.2 },
  { id: 'col_stage_side_l', kind: 'box', tag: 'stage', cx: -7.9, cz: -94, w: 0.35, d: 10, minY: 0, maxY: 1.15 },
  { id: 'col_stage_side_r', kind: 'box', tag: 'stage', cx: 7.9, cz: -94, w: 0.35, d: 10, minY: 0, maxY: 1.15 },
  { id: 'col_stage_back_base', kind: 'box', tag: 'stage', cx: 0, cz: -98.9, w: 16, d: 0.35, minY: 0, maxY: 1.3 },

  // Traffic light poles at all 9 SIGNAL_INTERSECTIONS (exact pole cylinders!)
  ...SIGNAL_INTERSECTIONS.flatMap<CollisionShape>((sig) => [
    { id: `col_tl_${sig.id}_ns1`, kind: 'cylinder', tag: 'traffic_light', cx: sig.x + 6.8, cz: sig.z + 9.2, radius: 0.24, minY: 0, maxY: 5.3 },
    { id: `col_tl_${sig.id}_ns2`, kind: 'cylinder', tag: 'traffic_light', cx: sig.x - 6.8, cz: sig.z - 9.2, radius: 0.24, minY: 0, maxY: 5.3 },
    { id: `col_tl_${sig.id}_ew1`, kind: 'cylinder', tag: 'traffic_light', cx: sig.x + 9.2, cz: sig.z - 6.8, radius: 0.24, minY: 0, maxY: 5.3 },
    { id: `col_tl_${sig.id}_ew2`, kind: 'cylinder', tag: 'traffic_light', cx: sig.x - 9.2, cz: sig.z + 6.8, radius: 0.24, minY: 0, maxY: 5.3 },
  ]),

  // Pier safety end-posts (decorative small posts)
  { id: 'col_pier_post_l', kind: 'cylinder', tag: 'pillar', cx: 124.5, cz: -90.3, radius: 0.2, minY: 0, maxY: 1.2 },
  { id: 'col_pier_post_r', kind: 'cylinder', tag: 'pillar', cx: 124.5, cz: -85.7, radius: 0.2, minY: 0, maxY: 1.2 },
];

// === WALKABLE ELEVATION SURFACES (Curbs, Plaza, Stage w/ Ramp, Wooden Pier) ===
const BLOCK_CENTERS = [-90, -30, 30, 90];
export const ELEVATION_SURFACES: ElevationSurface[] = [
  // Raised city block sidewalks (y = 0.14 curb step-up!)
  ...BLOCK_CENTERS.flatMap((bx) =>
    BLOCK_CENTERS.map<ElevationSurface>((bz) => ({
      id: `elev_block_${bx}_${bz}`,
      label: 'Тротуар квартала',
      kind: 'slab',
      minX: bx - 23,
      maxX: bx + 23,
      minZ: bz - 23,
      maxZ: bz + 23,
      topY: 0.14,
    })),
  ),
  // Plaza circular slab around fountain
  { id: 'elev_plaza_slab', label: 'Ступень площади', kind: 'cylinder', minX: -21.8, maxX: -6.2, minZ: 6.2, maxZ: 21.8, cx: -14, cz: 14, radius: 7.7, topY: 0.30 },
  // Wooden fishing pier over lake
  { id: 'elev_pier', label: 'Пирс для рыбалки', kind: 'slab', minX: 107, maxX: 125, minZ: -90.6, maxZ: -85.4, topY: 0.475 },
  // Entertainment stage deck + front ramp
  { id: 'elev_stage', label: 'Сцена площади', kind: 'slab', minX: -7.7, maxX: 7.7, minZ: -98.6, maxZ: -89.2, topY: 1.28 },
  { id: 'elev_stage_ramp', label: 'Лестница сцены', kind: 'ramp', minX: -3.2, maxX: 3.2, minZ: -89.2, maxZ: -85.6, topY: 1.28, rampAxis: 'z', rampFromY: 0.14, rampToY: 1.28 },
];

export function getElevationAt(x: number, z: number, activeInteriorId: string | null): number {
  if (activeInteriorId) return 0; // All building interiors sit cleanly on floor y = 0
  let maxY = 0;
  for (const s of ELEVATION_SURFACES) {
    if (s.kind === 'cylinder') {
      if (s.cx !== undefined && s.cz !== undefined && s.radius !== undefined) {
        if (Math.hypot(x - s.cx, z - s.cz) <= s.radius) {
          maxY = Math.max(maxY, s.topY);
        }
      }
      continue;
    }
    if (x >= s.minX && x <= s.maxX && z >= s.minZ && z <= s.maxZ) {
      if (s.kind === 'ramp' && s.rampAxis === 'z' && s.rampFromY !== undefined && s.rampToY !== undefined) {
        const t = Math.max(0, Math.min(1, (s.maxZ - z) / Math.max(0.01, s.maxZ - s.minZ)));
        maxY = Math.max(maxY, s.rampFromY + t * (s.rampToY - s.rampFromY));
      } else if (s.kind === 'ramp' && s.rampAxis === 'x' && s.rampFromY !== undefined && s.rampToY !== undefined) {
        const t = Math.max(0, Math.min(1, (s.maxX - x) / Math.max(0.01, s.maxX - s.minX)));
        maxY = Math.max(maxY, s.rampFromY + t * (s.rampToY - s.rampFromY));
      } else {
        maxY = Math.max(maxY, s.topY);
      }
    }
  }
  return maxY;
}

export function pointHitsShape(
  shape: CollisionShape,
  px: number,
  pz: number,
  py: number,
  radius: number,
  openDoors?: Set<string>,
): boolean {
  if (shape.passThrough) return false;
  if (shape.dynamicDoorId && openDoors?.has(shape.dynamicDoorId)) return false;

  const minY = shape.minY ?? 0;
  const maxY = shape.maxY ?? 10;
  // Character height clearance check: ignore low objects you stand on top of or high overhangs above head
  if (py + 1.75 <= minY || py >= maxY - 0.15) return false;

  const cx = shape.cx ?? 0;
  const cz = shape.cz ?? 0;

  if (shape.kind === 'cylinder') {
    const r = shape.radius ?? 0.5;
    return Math.hypot(px - cx, pz - cz) < r + radius;
  }

  // Oriented or axis-aligned box
  const hw = (shape.w ?? 1) / 2;
  const hd = (shape.d ?? 1) / 2;
  let lx = px - cx;
  let lz = pz - cz;
  if (shape.rotY) {
    const cos = Math.cos(-shape.rotY);
    const sin = Math.sin(-shape.rotY);
    const rx = lx * cos - lz * sin;
    const rz = lx * sin + lz * cos;
    lx = rx;
    lz = rz;
  }
  const closestX = Math.max(-hw, Math.min(hw, lx));
  const closestZ = Math.max(-hd, Math.min(hd, lz));
  const dx = lx - closestX;
  const dz = lz - closestZ;
  return dx * dx + dz * dz < radius * radius;
}

// === HELPER BUILDERS FOR DISTINCT MULTI-ROOM INTERIORS ===
function makeResidentialLayout(id: string, luxury = false, compact = false): InteriorLayoutDef {
  const rooms: InteriorRoomDef[] = [
    { id: `${id}_hall`, name: 'Прихожая', minX: -3, maxX: 3, minZ: 3, maxZ: compact ? 6.5 : 7, floorColor: luxury ? '#d6d3d1' : '#a8a29e' },
    { id: `${id}_living`, name: 'Гостиная', minX: -8, maxX: 0, minZ: -2, maxZ: 3, floorColor: luxury ? '#fef3c7' : '#d6b48c' },
    { id: `${id}_kitchen`, name: 'Кухня', minX: 0, maxX: 8, minZ: -2, maxZ: 3, floorColor: '#e2e8f0' },
    { id: `${id}_bedroom`, name: 'Спальня', minX: -8, maxX: 1, minZ: compact ? -6.5 : -7, maxZ: -2, floorColor: luxury ? '#ede9fe' : '#c4b5fd' },
    { id: `${id}_bath`, name: 'Санузел', minX: 1, maxX: 8, minZ: compact ? -6.5 : -7, maxZ: -2, floorColor: '#cffafe' },
  ];
  const walls: InteriorWallSegment[] = [
    // Horizontal divider between living/kitchen and bedroom/bath (with doorways!)
    { id: `${id}_w_h1`, cx: -6.2, cz: -2, w: 3.6, d: 0.28 },
    { id: `${id}_w_h2`, cx: -0.6, cz: -2, w: 3.2, d: 0.28 },
    { id: `${id}_w_h3`, cx: 5.5, cz: -2, w: 5.0, d: 0.28 },
    // Vertical divider between bedroom & bathroom
    { id: `${id}_w_v1`, cx: 1.0, cz: -4.5, w: 0.28, d: 5.0 },
    // Low hallway divider
    { id: `${id}_w_v2`, cx: 3.2, cz: 4.8, w: 0.28, d: 3.2 },
    { id: `${id}_w_v3`, cx: -3.2, cz: 4.8, w: 0.28, d: 3.2 },
  ];
  const furniture: InteriorFurnitureDef[] = [
    // Living room: sofa, coffee table, plant, wardrobe in hall
    { id: `${id}_sofa`, kind: 'sofa', x: -6.2, z: 0.6, w: 1.2, h: 0.9, d: 3.2, color: luxury ? '#7e22ce' : '#475569', solid: true },
    { id: `${id}_ctable`, kind: 'table', x: -3.8, z: 0.6, w: 1.2, h: 0.5, d: 2.0, color: '#78350f', solid: true },
    { id: `${id}_wardrobe`, kind: 'wardrobe', x: -5.5, z: 5.8, w: 2.2, h: 2.3, d: 0.85, color: '#5c3d2e', solid: true },
    // Kitchen: counter unit + dining table
    { id: `${id}_kitchen`, kind: 'kitchen_unit', x: 5.2, z: -1.1, w: 4.2, h: 0.95, d: 0.95, color: luxury ? '#1e293b' : '#cbd5e1', solid: true },
    { id: `${id}_dtable`, kind: 'table', x: 4.5, z: 1.4, w: 2.0, h: 0.78, d: 1.3, color: '#713f12', solid: true },
    // Bedroom: bed + nightstand + wardrobe
    { id: `${id}_bed`, kind: 'bed', x: -5.8, z: -4.8, w: 2.3, h: 0.68, d: 2.8, color: luxury ? '#c084fc' : '#60a5fa', solid: true },
    { id: `${id}_bed_cab`, kind: 'wardrobe', x: -1.0, z: -6.0, w: 2.0, h: 2.2, d: 0.8, color: '#451a03', solid: true },
    // Bathroom: shower, sink, toilet
    { id: `${id}_shower`, kind: 'shower', x: 6.8, z: -5.8, w: 1.8, h: 2.2, d: 1.8, color: '#bae6fd', solid: true },
    { id: `${id}_sink`, kind: 'sink', x: 3.4, z: -6.2, w: 1.2, h: 0.9, d: 0.75, color: '#f8fafc', solid: true },
    { id: `${id}_toilet`, kind: 'toilet', x: 2.2, z: -4.4, w: 0.7, h: 0.78, d: 0.8, color: '#f1f5f9', solid: true },
    { id: `${id}_plant`, kind: 'plant', x: 6.8, z: 5.4, w: 0.8, h: 1.4, d: 0.8, color: '#22c55e', solid: true },
  ];
  const windows: InteriorWindowDef[] = [
    { side: 'west', offset: -4.5, width: 2.6, height: 1.6, sillY: 1.2 },
    { side: 'west', offset: 0.5, width: 2.8, height: 1.6, sillY: 1.2 },
    { side: 'east', offset: 0.5, width: 2.6, height: 1.6, sillY: 1.2 },
  ];
  return {
    id,
    hasFloor: true,
    hasCeiling: true,
    rooms,
    walls,
    furniture,
    windows,
    actionStation: { x: -5.5, z: 4.5, label: 'Гардероб и хранение' },
  };
}

// === ALL 22 DISTINCT MULTI-ROOM INTERIOR LAYOUTS ===
export const INTERIOR_LAYOUTS: Record<string, InteriorLayoutDef> = {
  // 1. Маркет 24/7 «Орбита» (Торговый зал, касса, полки, склад)
  int_shop: {
    id: 'int_shop',
    hasFloor: true,
    hasCeiling: true,
    rooms: [
      { id: 'shop_sales', name: 'Торговый зал', minX: -8, maxX: 8, minZ: -2.2, maxZ: 7, floorColor: '#d6d3d1' },
      { id: 'shop_storage', name: 'Складское помещение', minX: -8, maxX: 8, minZ: -7, maxZ: -2.2, floorColor: '#78716c' },
    ],
    walls: [
      { id: 'shop_div_l', cx: -4.8, cz: -2.2, w: 6.4, d: 0.28 },
      { id: 'shop_div_r', cx: 4.8, cz: -2.2, w: 6.4, d: 0.28 },
    ],
    furniture: [
      { id: 'shop_counter', kind: 'counter', x: 0, z: 1.2, w: 4.6, h: 1.05, d: 1.15, color: '#78350f', solid: true },
      { id: 'shop_shelf_l', kind: 'shelf', x: -5.2, z: 1.6, w: 1.1, h: 2.1, d: 5.2, color: '#fde047', solid: true },
      { id: 'shop_shelf_r', kind: 'shelf', x: 5.2, z: 1.6, w: 1.1, h: 2.1, d: 5.2, color: '#bae6fd', solid: true },
      { id: 'shop_crate_1', kind: 'crate', x: -5.8, z: -5.2, w: 2.0, h: 1.4, d: 1.6, color: '#b45309', solid: true },
      { id: 'shop_crate_2', kind: 'crate', x: 5.6, z: -5.2, w: 2.0, h: 1.4, d: 1.6, color: '#92400e', solid: true },
      { id: 'shop_fridge', kind: 'shelf', x: 0, z: -6.2, w: 5.8, h: 2.4, d: 0.9, color: '#38bdf8', emissive: '#0284c7', solid: true },
    ],
    windows: [
      { side: 'west', offset: 2.0, width: 3.6, height: 1.8, sillY: 1.0 },
      { side: 'east', offset: 2.0, width: 3.6, height: 1.8, sillY: 1.0 },
    ],
    actionStation: { x: 0, z: 2.9, label: 'Касса магазина' },
  },

  // 2. Полицейское управление (Приёмная, регистрация, кабинеты, допросная, КПЗ, комната отдыха, архив)
  int_police: {
    id: 'int_police',
    hasFloor: true,
    hasCeiling: true,
    rooms: [
      { id: 'pol_lobby', name: 'Приёмная', minX: -4, maxX: 4, minZ: 1.5, maxZ: 8, floorColor: '#475569' },
      { id: 'pol_cells', name: 'Камеры КПЗ', minX: -10, maxX: -4, minZ: -1.5, maxZ: 8, floorColor: '#334155' },
      { id: 'pol_rest', name: 'Комната отдыха', minX: 4, maxX: 10, minZ: -1.5, maxZ: 8, floorColor: '#64748b' },
      { id: 'pol_interrog', name: 'Комната допросов', minX: -10, maxX: -3.2, minZ: -8, maxZ: -1.5, floorColor: '#334155' },
      { id: 'pol_offices', name: 'Кабинеты МВД и СО', minX: -3.2, maxX: 3.2, minZ: -8, maxZ: -1.5, floorColor: '#475569' },
      { id: 'pol_archive', name: 'Архив дел', minX: 3.2, maxX: 10, minZ: -8, maxZ: -1.5, floorColor: '#3f3f46' },
    ],
    walls: [
      // Corridor back divider (doorways at x=-7, x=0, x=7)
      { id: 'pol_wh_1', cx: -9.2, cz: -1.5, w: 1.6, d: 0.28 },
      { id: 'pol_wh_2', cx: -3.6, cz: -1.5, w: 3.2, d: 0.28 },
      { id: 'pol_wh_3', cx: 3.6, cz: -1.5, w: 3.2, d: 0.28 },
      { id: 'pol_wh_4', cx: 9.2, cz: -1.5, w: 1.6, d: 0.28 },
      // Vertical walls between back rooms
      { id: 'pol_wv_1', cx: -3.2, cz: -4.75, w: 0.28, d: 6.5 },
      { id: 'pol_wv_2', cx: 3.2, cz: -4.75, w: 0.28, d: 6.5 },
      // Holding cells bars separating lobby west side
      { id: 'pol_bars_wall', cx: -4.2, cz: 3.2, w: 0.22, d: 6.4, isGlass: true, passThrough: false },
      // Rest room wall separating east side (doorway near z=0.5)
      { id: 'pol_rest_wall', cx: 4.2, cz: 4.5, w: 0.28, d: 6.2 },
    ],
    furniture: [
      { id: 'pol_rec_desk', kind: 'counter', x: 0, z: 2.2, w: 4.6, h: 1.05, d: 1.15, color: '#1e293b', solid: true },
      { id: 'pol_cell_bars', kind: 'bars', x: -7.1, z: 2.5, w: 5.4, h: 3.4, d: 0.16, color: '#94a3b8', solid: true },
      { id: 'pol_cell_bench', kind: 'bench', x: -8.6, z: 5.5, w: 1.1, h: 0.55, d: 2.8, color: '#475569', solid: true },
      { id: 'pol_int_table', kind: 'table', x: -6.8, z: -5.2, w: 2.4, h: 0.85, d: 1.4, color: '#1e293b', solid: true },
      { id: 'pol_mvd_desk', kind: 'desk', x: 0, z: -5.6, w: 2.8, h: 0.9, d: 1.2, color: '#0f172a', solid: true },
      { id: 'pol_arch_shelf1', kind: 'shelf', x: 5.5, z: -6.8, w: 3.2, h: 2.5, d: 0.85, color: '#475569', solid: true },
      { id: 'pol_arch_shelf2', kind: 'shelf', x: 8.8, z: -4.2, w: 0.9, h: 2.5, d: 3.6, color: '#334155', solid: true },
      { id: 'pol_rest_sofa', kind: 'sofa', x: 8.4, z: 4.6, w: 1.2, h: 0.88, d: 3.4, color: '#0369a1', solid: true },
      { id: 'pol_monitor', kind: 'monitor', x: 0, z: -7.6, w: 4.2, h: 1.6, d: 0.18, color: '#0ea5e9', emissive: '#0284c7', solid: false },
    ],
    windows: [
      { side: 'west', offset: -4.5, width: 2.4, height: 1.3, sillY: 1.8 },
      { side: 'east', offset: 3.8, width: 3.0, height: 1.6, sillY: 1.2 },
    ],
    actionStation: { x: 0, z: 3.8, label: 'Дежурная часть Полиции' },
  },

  // 3. Пост ППС / ДПС
  int_dps: {
    id: 'int_dps',
    hasFloor: true,
    hasCeiling: true,
    rooms: [
      { id: 'dps_duty', name: 'Дежурный зал', minX: -8, maxX: 8, minZ: -1.5, maxZ: 7, floorColor: '#334155' },
      { id: 'dps_armory', name: 'Склад радаров и архив', minX: -8, maxX: 0, minZ: -7, maxZ: -1.5, floorColor: '#1e293b' },
      { id: 'dps_briefing', name: 'Комната инструктажа', minX: 0, maxX: 8, minZ: -7, maxZ: -1.5, floorColor: '#475569' },
    ],
    walls: [
      { id: 'dps_wh_1', cx: -5.6, cz: -1.5, w: 4.6, d: 0.28 },
      { id: 'dps_wh_2', cx: 0.0, cz: -1.5, w: 2.8, d: 0.28 },
      { id: 'dps_wh_3', cx: 5.6, cz: -1.5, w: 4.6, d: 0.28 },
      { id: 'dps_wv_1', cx: 0.0, cz: -4.3, w: 0.28, d: 5.4 },
    ],
    furniture: [
      { id: 'dps_counter', kind: 'counter', x: 0, z: 1.8, w: 5.2, h: 1.05, d: 1.2, color: '#0f172a', solid: true },
      { id: 'dps_radar_rack', kind: 'cabinet', x: -5.8, z: -5.8, w: 2.8, h: 2.2, d: 0.9, color: '#2563eb', solid: true },
      { id: 'dps_brief_table', kind: 'table', x: 4.4, z: -4.8, w: 3.4, h: 0.85, d: 1.6, color: '#1e293b', solid: true },
      { id: 'dps_board', kind: 'monitor', x: 4.2, z: -6.7, w: 3.8, h: 1.6, d: 0.16, color: '#38bdf8', emissive: '#2563eb', solid: false },
    ],
    windows: [
      { side: 'west', offset: 2.4, width: 3.2, height: 1.5, sillY: 1.2 },
      { side: 'east', offset: 2.4, width: 3.2, height: 1.5, sillY: 1.2 },
    ],
    actionStation: { x: 0, z: 3.4, label: 'Дежурная часть ДПС / Склад' },
  },

  // 4. Правительство (Главный холл, регистрация, кабинеты, зал заседаний, офисы руководства)
  int_government: {
    id: 'int_government',
    hasFloor: true,
    hasCeiling: true,
    rooms: [
      { id: 'gov_hall', name: 'Главный холл', minX: -10, maxX: 10, minZ: -1.5, maxZ: 9, floorColor: '#7c746a' },
      { id: 'gov_conf', name: 'Зал заседаний', minX: -10, maxX: -2, minZ: -9, maxZ: -1.5, floorColor: '#6b5e54' },
      { id: 'gov_office', name: 'Офис губернатора', minX: -2, maxX: 10, minZ: -9, maxZ: -1.5, floorColor: '#5e5669' },
    ],
    walls: [
      { id: 'gov_wh_1', cx: -8.6, cz: -1.5, w: 2.8, d: 0.32 },
      { id: 'gov_wh_2', cx: -2.0, cz: -1.5, w: 4.6, d: 0.32 },
      { id: 'gov_wh_3', cx: 6.8, cz: -1.5, w: 6.4, d: 0.32 },
      { id: 'gov_wv_1', cx: -2.0, cz: -5.2, w: 0.32, d: 7.4 },
    ],
    furniture: [
      { id: 'gov_desk', kind: 'counter', x: 0, z: 1.6, w: 6.2, h: 1.1, d: 1.25, color: '#4a3123', solid: true },
      { id: 'gov_sofa_l', kind: 'sofa', x: -7.4, z: 4.6, w: 1.35, h: 0.9, d: 3.4, color: '#58387a', solid: true },
      { id: 'gov_sofa_r', kind: 'sofa', x: 7.4, z: 4.6, w: 1.35, h: 0.9, d: 3.4, color: '#58387a', solid: true },
      { id: 'gov_plant_l', kind: 'plant', x: -8.8, z: 0.4, w: 0.8, h: 1.4, d: 0.8, color: '#2d6a4f', solid: true },
      { id: 'gov_plant_r', kind: 'plant', x: 8.8, z: 0.4, w: 0.8, h: 1.4, d: 0.8, color: '#2d6a4f', solid: true },
      { id: 'gov_col_l', kind: 'pillar', x: -6.2, z: 0.8, w: 1.0, h: 5.0, d: 1.0, color: '#8f8578', solid: true },
      { id: 'gov_col_r', kind: 'pillar', x: 6.2, z: 0.8, w: 1.0, h: 5.0, d: 1.0, color: '#8f8578', solid: true },
      { id: 'gov_conf_table', kind: 'table', x: -6.0, z: -5.6, w: 4.6, h: 0.85, d: 2.2, color: '#4d3222', solid: true },
      { id: 'gov_lead_desk', kind: 'desk', x: 4.2, z: -6.4, w: 3.2, h: 0.9, d: 1.4, color: '#3e291f', solid: true },
    ],
    windows: [
      { side: 'west', offset: -5.0, width: 3.0, height: 2.2, sillY: 1.2 },
      { side: 'east', offset: -5.0, width: 3.0, height: 2.2, sillY: 1.2 },
      { side: 'west', offset: 3.8, width: 3.0, height: 2.2, sillY: 1.2 },
    ],
    actionStation: { x: 0, z: 3.3, label: 'Паспортный стол Правительства' },
  },

  // 5. Больница (Приёмное отделение, регистратура, кабинеты врачей, палаты, процедурная)
  int_hospital: {
    id: 'int_hospital',
    hasFloor: true,
    hasCeiling: true,
    rooms: [
      { id: 'hosp_rec', name: 'Приёмное и регистратура', minX: -10, maxX: 10, minZ: -1.5, maxZ: 8, floorColor: '#8d9ca6' },
      { id: 'hosp_ward', name: 'Палата пациентов', minX: -10, maxX: -2.2, minZ: -8, maxZ: -1.5, floorColor: '#7a9aa6' },
      { id: 'hosp_proc', name: 'Процедурная', minX: -2.2, maxX: 4.0, minZ: -8, maxZ: -1.5, floorColor: '#78969c' },
      { id: 'hosp_mz', name: 'Кабинет Минздрава', minX: 4.0, maxX: 10, minZ: -8, maxZ: -1.5, floorColor: '#8f757a' },
    ],
    walls: [
      { id: 'hosp_wh_1', cx: -8.6, cz: -1.5, w: 2.8, d: 0.28 },
      { id: 'hosp_wh_2', cx: -2.4, cz: -1.5, w: 3.8, d: 0.28 },
      { id: 'hosp_wh_3', cx: 3.6, cz: -1.5, w: 3.0, d: 0.28 },
      { id: 'hosp_wh_4', cx: 9.0, cz: -1.5, w: 2.0, d: 0.28 },
      { id: 'hosp_wv_1', cx: -2.2, cz: -4.75, w: 0.28, d: 6.5 },
      { id: 'hosp_wv_2', cx: 4.0, cz: -4.75, w: 0.28, d: 6.5 },
    ],
    furniture: [
      { id: 'hosp_counter', kind: 'counter', x: 0, z: 1.8, w: 5.4, h: 1.05, d: 1.2, color: '#992828', solid: true },
      { id: 'hosp_bed_1', kind: 'bed', x: -8.2, z: -5.4, w: 1.5, h: 0.72, d: 2.6, color: '#4d7c8a', solid: true },
      { id: 'hosp_bed_2', kind: 'bed', x: -4.6, z: -5.4, w: 1.5, h: 0.72, d: 2.6, color: '#4d7c8a', solid: true },
      { id: 'hosp_proc_tbl', kind: 'table', x: 0.9, z: -5.4, w: 2.2, h: 0.85, d: 1.2, color: '#64748b', solid: true },
      { id: 'hosp_mz_desk', kind: 'desk', x: 7.0, z: -5.6, w: 2.6, h: 0.88, d: 1.2, color: '#5c2630', solid: true },
      { id: 'hosp_cab', kind: 'cabinet', x: -8.4, z: 1.4, w: 1.8, h: 2.2, d: 0.8, color: '#56707a', solid: true },
      { id: 'hosp_wait_l', kind: 'bench', x: -6.8, z: 4.6, w: 2.8, h: 0.55, d: 0.95, color: '#2b6f8a', solid: true },
      { id: 'hosp_wait_r', kind: 'bench', x: 6.8, z: 4.6, w: 2.8, h: 0.55, d: 0.95, color: '#2b6f8a', solid: true },
      { id: 'hosp_cross', kind: 'cross', x: 0, z: -7.7, w: 1.8, h: 1.8, d: 0.14, color: '#dc2626', emissive: '#b91c1c', solid: false },
    ],
    windows: [
      { side: 'west', offset: -4.5, width: 2.8, height: 1.7, sillY: 1.1 },
      { side: 'east', offset: -4.5, width: 2.8, height: 1.7, sillY: 1.1 },
    ],
    actionStation: { x: 0, z: 3.4, label: 'Регистратура больницы' },
  },

  // 6. Центральный Банк
  int_bank: {
    id: 'int_bank',
    hasFloor: true,
    hasCeiling: true,
    rooms: [
      { id: 'bank_hall', name: 'Клиентский зал', minX: -9, maxX: 9, minZ: -1.8, maxZ: 8, floorColor: '#1e293b' },
      { id: 'bank_vault', name: 'Хранилище', minX: -9, maxX: 9, minZ: -8, maxZ: -1.8, floorColor: '#0f172a' },
    ],
    walls: [
      { id: 'bank_glass_div', cx: 0, cz: -1.8, w: 10.6, d: 0.2, isGlass: true },
      { id: 'bank_wall_l', cx: -7.4, cz: -1.8, w: 3.2, d: 0.3 },
      { id: 'bank_wall_r', cx: 7.4, cz: -1.8, w: 3.2, d: 0.3 },
    ],
    furniture: [
      { id: 'bank_counter', kind: 'counter', x: 0, z: 0.8, w: 7.8, h: 1.1, d: 1.15, color: '#14532d', solid: true },
      { id: 'bank_vault_door', kind: 'vault', x: 0, z: -7.5, w: 4.0, h: 4.0, d: 0.5, color: '#94a3b8', solid: true },
      { id: 'bank_sofa_l', kind: 'sofa', x: -6.2, z: 4.6, w: 1.2, h: 0.85, d: 3.2, color: '#166534', solid: true },
      { id: 'bank_sofa_r', kind: 'sofa', x: 6.2, z: 4.6, w: 1.2, h: 0.85, d: 3.2, color: '#166534', solid: true },
    ],
    windows: [
      { side: 'west', offset: 3.0, width: 3.4, height: 2.0, sillY: 1.2 },
      { side: 'east', offset: 3.0, width: 3.4, height: 2.0, sillY: 1.2 },
    ],
    actionStation: { x: 0, z: 2.5, label: 'Кассы и оплата штрафов' },
  },

  // 7. Автосалон Car Dealership
  int_dealership: {
    id: 'int_dealership',
    hasFloor: true,
    hasCeiling: true,
    rooms: [
      { id: 'dl_show', name: 'Шоурум автомобилей', minX: -11, maxX: 11, minZ: -2, maxZ: 8, floorColor: '#1f162a' },
      { id: 'dl_sales', name: 'Зона оформления сделок', minX: -11, maxX: 11, minZ: -8, maxZ: -2, floorColor: '#2e1065' },
    ],
    walls: [
      { id: 'dl_div_l', cx: -7.6, cz: -2, w: 6.4, d: 0.24, isGlass: true },
      { id: 'dl_div_r', cx: 7.6, cz: -2, w: 6.4, d: 0.24, isGlass: true },
    ],
    furniture: [
      { id: 'dl_pod_l', kind: 'podium', x: -5.8, z: 2.2, w: 5.2, h: 0.26, d: 5.2, color: '#f472b6', emissive: '#ec4899', solid: false },
      { id: 'dl_pod_r', kind: 'podium', x: 5.8, z: 2.2, w: 5.2, h: 0.26, d: 5.2, color: '#a855f7', emissive: '#9333ea', solid: false },
      { id: 'dl_desk', kind: 'counter', x: 0, z: -4.8, w: 4.8, h: 1.0, d: 1.2, color: '#3b0764', solid: true },
      { id: 'dl_sofa', kind: 'sofa', x: -7.2, z: -5.2, w: 1.2, h: 0.85, d: 3.0, color: '#db2777', solid: true },
    ],
    windows: [
      { side: 'west', offset: 2.0, width: 5.0, height: 2.4, sillY: 0.8 },
      { side: 'east', offset: 2.0, width: 5.0, height: 2.4, sillY: 0.8 },
    ],
    actionStation: { x: 0, z: -3.2, label: 'Каталог автомобилей' },
  },

  // 8. Автомастерская «Вектор» (СТО)
  int_sto: {
    id: 'int_sto',
    hasFloor: true,
    hasCeiling: true,
    rooms: [
      { id: 'sto_bay', name: 'Ремонтный бокс', minX: -9, maxX: 9, minZ: -2.2, maxZ: 8, floorColor: '#3f3f46' },
      { id: 'sto_parts', name: 'Склад запчастей', minX: -9, maxX: 9, minZ: -8, maxZ: -2.2, floorColor: '#27272a' },
    ],
    walls: [
      { id: 'sto_div_l', cx: -5.8, cz: -2.2, w: 6.4, d: 0.28 },
      { id: 'sto_div_r', cx: 5.8, cz: -2.2, w: 6.4, d: 0.28 },
    ],
    furniture: [
      { id: 'sto_lift_l1', kind: 'pillar', x: -5.8, z: 2.2, w: 0.45, h: 3.4, d: 0.45, color: '#f97316', solid: true },
      { id: 'sto_lift_l2', kind: 'pillar', x: -3.2, z: 2.2, w: 0.45, h: 3.4, d: 0.45, color: '#f97316', solid: true },
      { id: 'sto_lift_r1', kind: 'pillar', x: 3.2, z: 2.2, w: 0.45, h: 3.4, d: 0.45, color: '#f97316', solid: true },
      { id: 'sto_lift_r2', kind: 'pillar', x: 5.8, z: 2.2, w: 0.45, h: 3.4, d: 0.45, color: '#f97316', solid: true },
      { id: 'sto_tools', kind: 'cabinet', x: 0, z: -6.8, w: 6.2, h: 2.0, d: 1.0, color: '#dc2626', solid: true },
      { id: 'sto_desk', kind: 'desk', x: -5.4, z: -5.0, w: 2.4, h: 0.95, d: 1.1, color: '#18181b', solid: true },
    ],
    windows: [],
    actionStation: { x: 0, z: 0.8, label: 'Ремонт и тюнинг авто' },
  },

  // 9. G-Store (Электроника)
  int_electronics: {
    id: 'int_electronics',
    hasFloor: true,
    hasCeiling: true,
    rooms: [
      { id: 'el_show', name: 'Торговый зал G-Store', minX: -7, maxX: 7, minZ: -1.8, maxZ: 6, floorColor: '#0f172a' },
      { id: 'el_srv', name: 'Сервисный уголок', minX: -7, maxX: 7, minZ: -6, maxZ: -1.8, floorColor: '#1e293b' },
    ],
    walls: [
      { id: 'el_div_l', cx: -4.4, cz: -1.8, w: 4.8, d: 0.24, isGlass: true },
      { id: 'el_div_r', cx: 4.4, cz: -1.8, w: 4.8, d: 0.24, isGlass: true },
    ],
    furniture: [
      { id: 'el_tbl_l', kind: 'table', x: -3.8, z: 1.5, w: 2.8, h: 0.95, d: 1.1, color: '#164e63', solid: true },
      { id: 'el_tbl_r', kind: 'table', x: 3.8, z: 1.5, w: 2.8, h: 0.95, d: 1.1, color: '#164e63', solid: true },
      { id: 'el_counter', kind: 'counter', x: 0, z: -3.6, w: 3.8, h: 1.0, d: 1.0, color: '#06b6d4', solid: true },
    ],
    windows: [{ side: 'west', offset: 1.8, width: 3.0, height: 1.8, sillY: 1.0 }],
    actionStation: { x: 0, z: -1.9, label: 'Стенд G-Phone' },
  },

  // 10. Бутик одежды «Стиль»
  int_clothing: {
    id: 'int_clothing',
    hasFloor: true,
    hasCeiling: true,
    rooms: [
      { id: 'cl_show', name: 'Зал одежды', minX: -8, maxX: 8, minZ: -2, maxZ: 7, floorColor: '#2e1d36' },
      { id: 'cl_fit', name: 'Примерочные', minX: -8, maxX: 8, minZ: -7, maxZ: -2, floorColor: '#3b0764' },
    ],
    walls: [
      { id: 'cl_div_l', cx: -5.2, cz: -2, w: 5.4, d: 0.26 },
      { id: 'cl_div_r', cx: 5.2, cz: -2, w: 5.4, d: 0.26 },
    ],
    furniture: [
      { id: 'cl_rack_l', kind: 'rack', x: -5.4, z: 1.8, w: 1.1, h: 1.9, d: 4.8, color: '#a855f7', solid: true },
      { id: 'cl_rack_r', kind: 'rack', x: 5.4, z: 1.8, w: 1.1, h: 1.9, d: 4.8, color: '#ec4899', solid: true },
      { id: 'cl_mirror', kind: 'mirror', x: 0, z: -6.4, w: 3.2, h: 2.8, d: 0.16, color: '#e0e7ff', emissive: '#e879f9', solid: true },
      { id: 'cl_pad', kind: 'podium', x: 0, z: -4.2, w: 2.6, h: 0.12, d: 2.6, color: '#e879f9', emissive: '#d946ef', solid: false },
      { id: 'cl_counter', kind: 'counter', x: 0, z: 2.4, w: 3.6, h: 1.0, d: 1.0, color: '#4a044e', solid: true },
    ],
    windows: [
      { side: 'west', offset: 2.0, width: 3.2, height: 2.0, sillY: 0.9 },
      { side: 'east', offset: 2.0, width: 3.2, height: 2.0, sillY: 0.9 },
    ],
    actionStation: { x: 0, z: -4.0, label: 'Примерочная и покупки' },
  },

  // 11. СМИ GRE4KA News
  int_media: {
    id: 'int_media',
    hasFloor: true,
    hasCeiling: true,
    rooms: [
      { id: 'md_news', name: 'Редакция', minX: -8, maxX: 8, minZ: -1.5, maxZ: 7, floorColor: '#27272a' },
      { id: 'md_studio', name: 'Эфирная студия', minX: -8, maxX: 8, minZ: -7, maxZ: -1.5, floorColor: '#1f162a' },
    ],
    walls: [
      { id: 'md_glass', cx: -4.6, cz: -1.5, w: 6.4, d: 0.22, isGlass: true },
      { id: 'md_wall', cx: 4.8, cz: -1.5, w: 6.2, d: 0.28 },
    ],
    furniture: [
      { id: 'md_desk_l', kind: 'desk', x: -4.5, z: 2.2, w: 2.8, h: 0.88, d: 1.3, color: '#831843', solid: true },
      { id: 'md_desk_r', kind: 'desk', x: 4.5, z: 2.2, w: 2.8, h: 0.88, d: 1.3, color: '#831843', solid: true },
      { id: 'md_studio_tbl', kind: 'table', x: 0, z: -4.8, w: 3.8, h: 0.88, d: 1.4, color: '#ec4899', solid: true },
      { id: 'md_screen', kind: 'monitor', x: 0, z: -6.7, w: 5.2, h: 2.0, d: 0.18, color: '#f472b6', emissive: '#db2777', solid: false },
    ],
    windows: [{ side: 'west', offset: 2.5, width: 3.0, height: 1.6, sillY: 1.2 }],
    actionStation: { x: 0, z: 1.2, label: 'Редакция GRE4KA News' },
  },

  // 12. Центр занятости (Биржа труда)
  int_jobs: {
    id: 'int_jobs',
    hasFloor: true,
    hasCeiling: true,
    rooms: [
      { id: 'jb_hall', name: 'Зал приёма соискателей', minX: -8, maxX: 8, minZ: -1.5, maxZ: 7, floorColor: '#e7e5e4' },
      { id: 'jb_office', name: 'Кабинет кураторов', minX: -8, maxX: 8, minZ: -7, maxZ: -1.5, floorColor: '#fef3c7' },
    ],
    walls: [
      { id: 'jb_div_l', cx: -4.8, cz: -1.5, w: 6.2, d: 0.28 },
      { id: 'jb_div_r', cx: 4.8, cz: -1.5, w: 6.2, d: 0.28 },
    ],
    furniture: [
      { id: 'jb_counter', kind: 'counter', x: 0, z: 1.4, w: 5.4, h: 1.05, d: 1.2, color: '#a16207', solid: true },
      { id: 'jb_bench_l', kind: 'bench', x: -5.2, z: 4.4, w: 2.8, h: 0.55, d: 0.9, color: '#eab308', solid: true },
      { id: 'jb_bench_r', kind: 'bench', x: 5.2, z: 4.4, w: 2.8, h: 0.55, d: 0.9, color: '#eab308', solid: true },
      { id: 'jb_desk', kind: 'desk', x: 0, z: -5.2, w: 3.0, h: 0.88, d: 1.2, color: '#78350f', solid: true },
    ],
    windows: [{ side: 'east', offset: 2.5, width: 3.0, height: 1.6, sillY: 1.2 }],
    actionStation: { x: 0, z: 3.0, label: 'Стойка биржи труда' },
  },

  // 13. Таксопарк GRE4KA
  int_taxipark: {
    id: 'int_taxipark',
    hasFloor: true,
    hasCeiling: true,
    rooms: [
      { id: 'tx_disp', name: 'Диспетчерская', minX: -7, maxX: 7, minZ: -1.5, maxZ: 6, floorColor: '#27272a' },
      { id: 'tx_rest', name: 'Комната отдыха водителей', minX: -7, maxX: 7, minZ: -6, maxZ: -1.5, floorColor: '#3f3f46' },
    ],
    walls: [
      { id: 'tx_div_l', cx: -4.2, cz: -1.5, w: 5.2, d: 0.28 },
      { id: 'tx_div_r', cx: 4.2, cz: -1.5, w: 5.2, d: 0.28 },
    ],
    furniture: [
      { id: 'tx_counter', kind: 'counter', x: 0, z: 1.2, w: 4.4, h: 1.05, d: 1.15, color: '#a16207', solid: true },
      { id: 'tx_sofa', kind: 'sofa', x: -4.6, z: -4.2, w: 1.2, h: 0.88, d: 2.8, color: '#eab308', solid: true },
      { id: 'tx_table', kind: 'table', x: 3.2, z: -4.0, w: 2.2, h: 0.8, d: 1.2, color: '#18181b', solid: true },
    ],
    windows: [{ side: 'west', offset: 1.8, width: 2.8, height: 1.5, sillY: 1.2 }],
    actionStation: { x: 0, z: 2.8, label: 'Диспетчерская таксопарка' },
  },

  // 14. Автошкола GRE4KA
  int_drivingschool: {
    id: 'int_drivingschool',
    hasFloor: true,
    hasCeiling: true,
    rooms: [
      { id: 'ds_rec', name: 'Стойка записи', minX: -8, maxX: 8, minZ: -1.5, maxZ: 7, floorColor: '#e2e8f0' },
      { id: 'ds_class', name: 'Учебный класс ПДД', minX: -8, maxX: 8, minZ: -7, maxZ: -1.5, floorColor: '#dbeafe' },
    ],
    walls: [
      { id: 'ds_div_l', cx: -4.8, cz: -1.5, w: 6.2, d: 0.28 },
      { id: 'ds_div_r', cx: 4.8, cz: -1.5, w: 6.2, d: 0.28 },
    ],
    furniture: [
      { id: 'ds_counter', kind: 'counter', x: 0, z: 1.4, w: 4.4, h: 1.05, d: 1.15, color: '#0369a1', solid: true },
      { id: 'ds_desk1', kind: 'table', x: -4.2, z: -4.2, w: 2.4, h: 0.8, d: 1.0, color: '#78350f', solid: true },
      { id: 'ds_desk2', kind: 'table', x: 4.2, z: -4.2, w: 2.4, h: 0.8, d: 1.0, color: '#78350f', solid: true },
      { id: 'ds_board', kind: 'monitor', x: 0, z: -6.7, w: 4.6, h: 1.6, d: 0.14, color: '#38bdf8', emissive: '#0284c7', solid: false },
    ],
    windows: [{ side: 'east', offset: -4.2, width: 3.0, height: 1.5, sillY: 1.2 }],
    actionStation: { x: 0, z: 3.0, label: 'Экзамен на права' },
  },

  // 15. Армия · КПП
  int_army: {
    id: 'int_army',
    hasFloor: true,
    hasCeiling: true,
    rooms: [
      { id: 'ar_kpp', name: 'Штаб КПП', minX: -8, maxX: 8, minZ: -1.5, maxZ: 7, floorColor: '#3f3f46' },
      { id: 'ar_barrack', name: 'Казарма', minX: -8, maxX: 0, minZ: -7, maxZ: -1.5, floorColor: '#27272a' },
      { id: 'ar_armory', name: 'Склад снабжения', minX: 0, maxX: 8, minZ: -7, maxZ: -1.5, floorColor: '#2e382e' },
    ],
    walls: [
      { id: 'ar_wh_1', cx: -5.6, cz: -1.5, w: 4.6, d: 0.28 },
      { id: 'ar_wh_2', cx: 0.0, cz: -1.5, w: 2.8, d: 0.28 },
      { id: 'ar_wh_3', cx: 5.6, cz: -1.5, w: 4.6, d: 0.28 },
      { id: 'ar_wv', cx: 0.0, cz: -4.25, w: 0.28, d: 5.5 },
    ],
    furniture: [
      { id: 'ar_desk', kind: 'counter', x: 0, z: 1.5, w: 4.8, h: 1.05, d: 1.2, color: '#14532d', solid: true },
      { id: 'ar_bed1', kind: 'bed', x: -6.2, z: -4.8, w: 1.4, h: 0.7, d: 2.4, color: '#166534', solid: true },
      { id: 'ar_bed2', kind: 'bed', x: -2.8, z: -4.8, w: 1.4, h: 0.7, d: 2.4, color: '#166534', solid: true },
      { id: 'ar_crate1', kind: 'crate', x: 4.6, z: -5.2, w: 2.8, h: 1.5, d: 1.6, color: '#3f6212', solid: true },
    ],
    windows: [],
    actionStation: { x: 0, z: 3.1, label: 'Призывной пункт Армии' },
  },

  // 16. Логистический склад
  int_warehouse: {
    id: 'int_warehouse',
    hasFloor: true,
    hasCeiling: true,
    rooms: [
      { id: 'wh_main', name: 'Складской зал', minX: -9, maxX: 9, minZ: -2, maxZ: 7, floorColor: '#3f3f46' },
      { id: 'wh_office', name: 'Диспетчерский офис', minX: -9, maxX: 9, minZ: -7, maxZ: -2, floorColor: '#52525b' },
    ],
    walls: [
      { id: 'wh_div_l', cx: -5.8, cz: -2, w: 6.2, d: 0.28 },
      { id: 'wh_div_r', cx: 5.8, cz: -2, w: 6.2, d: 0.28 },
    ],
    furniture: [
      { id: 'wh_c1', kind: 'crate', x: -5.8, z: 1.8, w: 3.2, h: 2.2, d: 2.2, color: '#b45309', solid: true },
      { id: 'wh_c2', kind: 'crate', x: 5.8, z: 1.8, w: 3.2, h: 2.2, d: 2.2, color: '#0f766e', solid: true },
      { id: 'wh_desk', kind: 'desk', x: 0, z: -4.8, w: 3.4, h: 0.9, d: 1.2, color: '#27272a', solid: true },
      { id: 'wh_shelf', kind: 'shelf', x: -6.2, z: -5.8, w: 3.2, h: 2.6, d: 1.0, color: '#78716c', solid: true },
    ],
    windows: [],
    actionStation: { x: 0, z: -3.2, label: 'Задания склада' },
  },

  // 17. ЧОП «Щит»
  int_security: {
    id: 'int_security',
    hasFloor: true,
    hasCeiling: true,
    rooms: [
      { id: 'sec_lobby', name: 'Пост охраны', minX: -8, maxX: 8, minZ: -1.5, maxZ: 7, floorColor: '#1e293b' },
      { id: 'sec_mon', name: 'Комната видеонаблюдения', minX: -8, maxX: 8, minZ: -7, maxZ: -1.5, floorColor: '#0f172a' },
    ],
    walls: [
      { id: 'sec_div_l', cx: -4.8, cz: -1.5, w: 6.2, d: 0.28 },
      { id: 'sec_div_r', cx: 4.8, cz: -1.5, w: 6.2, d: 0.28 },
    ],
    furniture: [
      { id: 'sec_counter', kind: 'counter', x: 0, z: 1.6, w: 4.6, h: 1.05, d: 1.15, color: '#0f172a', solid: true },
      { id: 'sec_monitors', kind: 'monitor', x: 0, z: -6.6, w: 5.4, h: 1.8, d: 0.16, color: '#64748b', emissive: '#38bdf8', solid: false },
      { id: 'sec_desk', kind: 'desk', x: 0, z: -4.8, w: 3.2, h: 0.88, d: 1.2, color: '#334155', solid: true },
    ],
    windows: [{ side: 'west', offset: 2.0, width: 2.6, height: 1.5, sillY: 1.2 }],
    actionStation: { x: 0, z: 3.2, label: 'Собеседование ЧОП «Щит»' },
  },

  // 18–22. Жилые дома и квартиры (уникальные акценты!)
  int_downtown_apt: makeResidentialLayout('int_downtown_apt', true, false),
  int_res_apt1: makeResidentialLayout('int_res_apt1', false, true),
  int_res_apt2: makeResidentialLayout('int_res_apt2', false, true),
  int_villa: makeResidentialLayout('int_villa', true, false),
  int_cottage: makeResidentialLayout('int_cottage', false, true),
};
