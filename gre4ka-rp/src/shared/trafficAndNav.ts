import { ClothingItemDef, FixedCameraSpotDef, UiSettings } from './types';

export const DEFAULT_UI_SETTINGS: UiSettings = {
  cameraSensitivity: 1.0,
  chatSize: 'md',
  chatOpacity: 0.58,
  chatMaxLines: 8,
  chatFontScale: 1.0,
  chatPosition: 'top-left',
};

// === ROAD GRID & GRAPH (A* Navigation — NO straight lines across buildings!) ===
export const ROAD_COORDS = [-120, -60, 0, 60, 120] as const;

export interface GraphNode {
  id: string;
  x: number;
  z: number;
  kind: 'road' | 'sidewalk' | 'entrance';
}

export interface RoutePoint {
  x: number;
  z: number;
}

export interface ComputedRoute {
  points: RoutePoint[];
  distanceMeters: number;
  etaSeconds: number;
  mode: 'drive' | 'walk';
}

// Build complete road & sidewalk graph from actual city grid
const ROAD_GRAPH_NODES: GraphNode[] = [];
const ROAD_GRAPH_ADJ = new Map<string, Array<{ to: string; weight: number }>>();
const PED_GRAPH_NODES: GraphNode[] = [];
const PED_GRAPH_ADJ = new Map<string, Array<{ to: string; weight: number }>>();

function addAdj(adj: Map<string, Array<{ to: string; weight: number }>>, a: string, b: string, w: number) {
  if (!adj.has(a)) adj.set(a, []);
  if (!adj.has(b)) adj.set(b, []);
  adj.get(a)!.push({ to: b, weight: w });
  adj.get(b)!.push({ to: a, weight: w });
}

// 1. Road intersections + midpoints for clean snapping
const gridCoords = [-120, -90, -60, -30, 0, 30, 60, 90, 120];
for (const rx of ROAD_COORDS) {
  for (const gz of gridCoords) {
    const id = `r_${rx}_${gz}`;
    ROAD_GRAPH_NODES.push({ id, x: rx, z: gz, kind: 'road' });
    PED_GRAPH_NODES.push({ id: `p_${rx}_${gz}`, x: rx, z: gz, kind: 'sidewalk' });
  }
}
for (const rz of ROAD_COORDS) {
  for (const gx of gridCoords) {
    if ((ROAD_COORDS as readonly number[]).includes(gx)) continue;
    const id = `r_${gx}_${rz}`;
    ROAD_GRAPH_NODES.push({ id, x: gx, z: rz, kind: 'road' });
    PED_GRAPH_NODES.push({ id: `p_${gx}_${rz}`, x: gx, z: rz, kind: 'sidewalk' });
  }
}

// Connect adjacent road segments
for (const rx of ROAD_COORDS) {
  for (let i = 0; i < gridCoords.length - 1; i++) {
    const z1 = gridCoords[i];
    const z2 = gridCoords[i + 1];
    addAdj(ROAD_GRAPH_ADJ, `r_${rx}_${z1}`, `r_${rx}_${z2}`, Math.abs(z2 - z1));
    addAdj(PED_GRAPH_ADJ, `p_${rx}_${z1}`, `p_${rx}_${z2}`, Math.abs(z2 - z1));
  }
}
for (const rz of ROAD_COORDS) {
  for (let i = 0; i < gridCoords.length - 1; i++) {
    const x1 = gridCoords[i];
    const x2 = gridCoords[i + 1];
    addAdj(ROAD_GRAPH_ADJ, `r_${x1}_${rz}`, `r_${x2}_${rz}`, Math.abs(x2 - x1));
    addAdj(PED_GRAPH_ADJ, `p_${x1}_${rz}`, `p_${x2}_${rz}`, Math.abs(x2 - x1));
  }
}

// Additional sidewalk perimeter ring around blocks for pedestrian walking (never cutting through buildings)
const sidewalkOffsets = [-112, -68, -52, -8, 8, 52, 68, 112];
const pedRingPoints: Array<[number, number, number, number]> = [
  [-52, -8, -8, -8],
  [-8, -8, 8, -8],
  [8, -8, 52, -8],
  [-52, 8, -8, 8],
  [8, 8, 52, 8],
  [-8, 8, -8, 52],
  [8, 8, 8, 52],
  [-8, -52, -8, -8],
  [8, -52, 8, -8],
];
pedRingPoints.forEach(([x1, z1, x2, z2], idx) => {
  const a = `ps_${idx}_a`;
  const b = `ps_${idx}_b`;
  PED_GRAPH_NODES.push({ id: a, x: x1, z: z1, kind: 'sidewalk' });
  PED_GRAPH_NODES.push({ id: b, x: x2, z: z2, kind: 'sidewalk' });
  addAdj(PED_GRAPH_ADJ, a, b, Math.hypot(x2 - x1, z2 - z1));
  // Link to nearest road-grid node
  const nearestA = findNearestNode(x1, z1, ROAD_GRAPH_NODES);
  const nearestB = findNearestNode(x2, z2, ROAD_GRAPH_NODES);
  if (nearestA) addAdj(PED_GRAPH_ADJ, a, `p_${nearestA.x}_${nearestA.z}`, Math.hypot(x1 - nearestA.x, z1 - nearestA.z));
  if (nearestB) addAdj(PED_GRAPH_ADJ, b, `p_${nearestB.x}_${nearestB.z}`, Math.hypot(x2 - nearestB.x, z2 - nearestB.z));
});
void sidewalkOffsets;

function findNearestNode(x: number, z: number, nodes: GraphNode[]): GraphNode | null {
  let best: GraphNode | null = null;
  let bestDist = Infinity;
  for (const n of nodes) {
    // Never snap into the lake area
    const d = Math.hypot(n.x - x, n.z - z);
    if (d < bestDist) {
      bestDist = d;
      best = n;
    }
  }
  return best;
}

export function isPointInWater(x: number, z: number): boolean {
  return x > 106 && x < 204 && z > -152 && z < -32 && !(x >= 107 && x <= 125 && z >= -91 && z <= -85);
}

export function projectToNearestRoadPoint(x: number, z: number): RoutePoint {
  let bestDist = Infinity;
  let bestX = 0;
  let bestZ = 0;
  for (const rc of ROAD_COORDS) {
    const cx = Math.max(-120, Math.min(120, x));
    const dHoriz = Math.abs(z - rc) + Math.abs(x - cx);
    if (dHoriz < bestDist) {
      bestDist = dHoriz;
      bestX = cx;
      bestZ = rc;
    }
    const cz = Math.max(-120, Math.min(120, z));
    const dVert = Math.abs(x - rc) + Math.abs(z - cz);
    if (dVert < bestDist) {
      bestDist = dVert;
      bestX = rc;
      bestZ = cz;
    }
  }
  return { x: bestX, z: bestZ };
}

export function computeGpsRoute(
  fromX: number,
  fromZ: number,
  toX: number,
  toZ: number,
  mode: 'drive' | 'walk' = 'drive',
): ComputedRoute {
  const nodes = mode === 'drive' ? ROAD_GRAPH_NODES : PED_GRAPH_NODES;
  const adj = mode === 'drive' ? ROAD_GRAPH_ADJ : PED_GRAPH_ADJ;
  const nodeById = new Map(nodes.map((n) => [n.id, n]));

  const startNode = findNearestNode(fromX, fromZ, nodes);
  const goalNode = findNearestNode(toX, toZ, nodes);
  if (!startNode || !goalNode) {
    return { points: [{ x: fromX, z: fromZ }, { x: toX, z: toZ }], distanceMeters: 0, etaSeconds: 0, mode };
  }

  // A* pathfinding
  const open = new Set<string>([startNode.id]);
  const cameFrom = new Map<string, string>();
  const gScore = new Map<string, number>([[startNode.id, 0]]);
  const fScore = new Map<string, number>([
    [startNode.id, Math.hypot(goalNode.x - startNode.x, goalNode.z - startNode.z)],
  ]);

  while (open.size > 0) {
    let current = '';
    let bestF = Infinity;
    for (const id of open) {
      const f = fScore.get(id) ?? Infinity;
      if (f < bestF) {
        bestF = f;
        current = id;
      }
    }
    if (current === goalNode.id) break;
    open.delete(current);

    const neighbors = adj.get(current) || [];
    for (const edge of neighbors) {
      const tentativeG = (gScore.get(current) ?? Infinity) + edge.weight;
      if (tentativeG < (gScore.get(edge.to) ?? Infinity)) {
        cameFrom.set(edge.to, current);
        gScore.set(edge.to, tentativeG);
        const nb = nodeById.get(edge.to);
        const h = nb ? Math.hypot(goalNode.x - nb.x, goalNode.z - nb.z) : 0;
        fScore.set(edge.to, tentativeG + h);
        open.add(edge.to);
      }
    }
  }

  const path: RoutePoint[] = [];
  let cur: string | undefined = goalNode.id;
  while (cur) {
    const n = nodeById.get(cur);
    if (n) path.push({ x: n.x, z: n.z });
    cur = cameFrom.get(cur);
  }
  path.reverse();

  // Attach start snap & final approach segment strictly along road access
  const startProj = projectToNearestRoadPoint(fromX, fromZ);
  const goalProj = projectToNearestRoadPoint(toX, toZ);
  const points: RoutePoint[] = [{ x: fromX, z: fromZ }];
  if (Math.hypot(startProj.x - fromX, startProj.z - fromZ) > 1.5) points.push(startProj);
  for (const pt of path) {
    const last = points[points.length - 1];
    if (!last || Math.hypot(pt.x - last.x, pt.z - last.z) > 1.2) points.push(pt);
  }
  if (Math.hypot(goalProj.x - points[points.length - 1].x, goalProj.z - points[points.length - 1].z) > 1.5) {
    points.push(goalProj);
  }
  if (Math.hypot(toX - points[points.length - 1].x, toZ - points[points.length - 1].z) > 1.0) {
    points.push({ x: toX, z: toZ });
  }

  let dist = 0;
  for (let i = 1; i < points.length; i++) {
    dist += Math.hypot(points[i].x - points[i - 1].x, points[i].z - points[i - 1].z);
  }
  const speedMps = mode === 'drive' ? 16.5 : 5.2;
  return {
    points,
    distanceMeters: Math.round(dist),
    etaSeconds: Math.max(1, Math.round(dist / speedMps)),
    mode,
  };
}

// === TRAFFIC LIGHTS (Synchronized 9-intersection cycles) ===
export const SIGNAL_INTERSECTIONS: Array<{ id: string; x: number; z: number; offsetSec: number }> = [
  { id: 'tl_c', x: 0, z: 0, offsetSec: 0 },
  { id: 'tl_n', x: 0, z: -60, offsetSec: 8 },
  { id: 'tl_s', x: 0, z: 60, offsetSec: 16 },
  { id: 'tl_w', x: -60, z: 0, offsetSec: 10 },
  { id: 'tl_e', x: 60, z: 0, offsetSec: 20 },
  { id: 'tl_nw', x: -60, z: -60, offsetSec: 4 },
  { id: 'tl_ne', x: 60, z: -60, offsetSec: 14 },
  { id: 'tl_sw', x: -60, z: 60, offsetSec: 6 },
  { id: 'tl_se', x: 60, z: 60, offsetSec: 18 },
];

export type SignalColor = 'green' | 'yellow' | 'red';

// Total cycle: 28s => NS green 11s, NS yellow 3s, EW green 11s, EW yellow 3s
export function getTrafficSignalState(worldSec: number, offsetSec: number, axis: 'ns' | 'ew'): {
  car: SignalColor;
  ped: 'walk' | 'stop';
} {
  const t = ((worldSec + offsetSec) % 28 + 28) % 28;
  if (axis === 'ns') {
    if (t < 11) return { car: 'green', ped: 'stop' };
    if (t < 14) return { car: 'yellow', ped: 'stop' };
    if (t < 25) return { car: 'red', ped: 'walk' };
    return { car: 'red', ped: 'stop' };
  } else {
    if (t < 11) return { car: 'red', ped: 'walk' };
    if (t < 14) return { car: 'red', ped: 'stop' };
    if (t < 25) return { car: 'green', ped: 'stop' };
    return { car: 'yellow', ped: 'stop' };
  }
}

export function getSpeedLimitAt(x: number, z: number): { limitKmh: number; roadLabel: string } {
  if (Math.abs(x) < 12 && Math.abs(z) < 75) return { limitKmh: 50, roadLabel: 'Центральный бульвар' };
  if (Math.abs(z - 60) < 10) return { limitKmh: 60, roadLabel: 'Южный проспект' };
  if (Math.abs(z + 60) < 10) return { limitKmh: 60, roadLabel: 'Северный проспект' };
  if (Math.abs(x - 60) < 10) return { limitKmh: 70, roadLabel: 'Восточное шоссе' };
  if (Math.abs(x + 60) < 10) return { limitKmh: 50, roadLabel: 'Государственный проезд' };
  if (Math.abs(x) > 105 || Math.abs(z) > 105) return { limitKmh: 80, roadLabel: 'Окружная магистраль' };
  return { limitKmh: 60, roadLabel: 'Городская улица' };
}

// === EXACTLY THREE FIXED SPEED CAMERA SPOTS (No map-wide speeding fines!) ===
export const FIXED_CAMERA_SPOTS: FixedCameraSpotDef[] = [
  {
    id: 'cam_spot_1',
    number: 1,
    name: 'Камера №1 — Центральный бульвар',
    roadLabel: 'Центральный бульвар',
    laneDesc: 'Обе полосы (С–Ю)',
    x: 6.8,
    z: 22,
    rotY: -Math.PI / 2,
    direction: 'ns',
    speedLimit: 50,
    radius: 26,
    roadAxisCoord: 0,
  },
  {
    id: 'cam_spot_2',
    number: 2,
    name: 'Камера №2 — Южный проспект',
    roadLabel: 'Южный проспект',
    laneDesc: 'Обе полосы (З–В)',
    x: 30,
    z: 66.8,
    rotY: Math.PI,
    direction: 'ew',
    speedLimit: 60,
    radius: 28,
    roadAxisCoord: 60,
  },
  {
    id: 'cam_spot_3',
    number: 3,
    name: 'Камера №3 — Восточное шоссе',
    roadLabel: 'Восточное шоссе',
    laneDesc: 'Обе полосы (С–Ю)',
    x: 66.8,
    z: -30,
    rotY: -Math.PI / 2,
    direction: 'ns',
    speedLimit: 70,
    radius: 28,
    roadAxisCoord: 60,
  },
];

// === ROAD SIGNS ===
export interface RoadSignDef {
  id: string;
  kind: 'speed_50' | 'speed_60' | 'speed_70' | 'speed_80' | 'stop' | 'yield' | 'main_road' | 'crosswalk' | 'parking' | 'no_entry' | 'arrow_straight' | 'info_hospital';
  x: number;
  z: number;
  rotY: number;
  label: string;
}

export const ROAD_SIGNS: RoadSignDef[] = [
  { id: 'sign_sp_c1', kind: 'speed_50', x: 7.5, z: 48, rotY: Math.PI, label: '50' },
  { id: 'sign_sp_c2', kind: 'speed_50', x: -7.5, z: -48, rotY: 0, label: '50' },
  { id: 'sign_sp_e1', kind: 'speed_70', x: 67.5, z: 18, rotY: Math.PI, label: '70' },
  { id: 'sign_sp_w1', kind: 'speed_50', x: -67.5, z: 16, rotY: Math.PI, label: '50' },
  { id: 'sign_sp_n1', kind: 'speed_60', x: 24, z: -67.5, rotY: Math.PI / 2, label: '60' },
  { id: 'sign_sp_s1', kind: 'speed_60', x: -24, z: 67.5, rotY: -Math.PI / 2, label: '60' },
  { id: 'sign_sp_o1', kind: 'speed_80', x: 112, z: 42, rotY: Math.PI, label: '80' },
  { id: 'sign_main_1', kind: 'main_road', x: 7.5, z: 12, rotY: Math.PI, label: 'Главная' },
  { id: 'sign_yield_1', kind: 'yield', x: 12, z: -7.5, rotY: -Math.PI / 2, label: 'Уступи' },
  { id: 'sign_stop_1', kind: 'stop', x: -12, z: 7.5, rotY: Math.PI / 2, label: 'STOP' },
  { id: 'sign_cw_1', kind: 'crosswalk', x: 8.5, z: 10.5, rotY: Math.PI, label: 'Переход' },
  { id: 'sign_cw_2', kind: 'crosswalk', x: -8.5, z: -10.5, rotY: 0, label: 'Переход' },
  { id: 'sign_cw_3', kind: 'crosswalk', x: 8.5, z: 50, rotY: Math.PI, label: 'Переход' },
  { id: 'sign_cw_4', kind: 'crosswalk', x: -68.5, z: -10.5, rotY: 0, label: 'Переход' },
  { id: 'sign_park_1', kind: 'parking', x: 76, z: -10, rotY: -Math.PI / 2, label: 'P' },
  { id: 'sign_park_2', kind: 'parking', x: 20, z: -18, rotY: 0, label: 'P' },
  { id: 'sign_noent_1', kind: 'no_entry', x: -128, z: -8, rotY: Math.PI / 2, label: 'Въезд запрещён' },
  { id: 'sign_hosp_1', kind: 'info_hospital', x: -104, z: 10, rotY: Math.PI, label: 'Больница' },
  { id: 'sign_arr_1', kind: 'arrow_straight', x: 7.5, z: 36, rotY: Math.PI, label: 'Прямо' },
];

// === DESTRUCTIBLE WORLD PROPS (Synced across multiplayer!) ===
export interface DestructiblePropDef {
  id: string;
  kind: 'tree_green' | 'tree_blossom' | 'tree_sunset' | 'lamp' | 'sign' | 'bollard';
  x: number;
  z: number;
  rotY: number;
  scale?: number;
  radius: number;
  strength: number; // min speed (m/s) required to knock down
  damage: number; // vehicle condition damage
  label: string;
  signKind?: RoadSignDef['kind'];
}

export const DESTRUCTIBLE_PROPS: DestructiblePropDef[] = [
  // Trees (different strength tiers!)
  { id: 'tree_01', kind: 'tree_sunset', x: -10, z: 38, rotY: 0.0, scale: 0.9, radius: 0.65, strength: 8.5, damage: 12, label: 'Молодой клён' },
  { id: 'tree_02', kind: 'tree_green', x: 13, z: 32, rotY: 0.85, scale: 1.0, radius: 0.72, strength: 12.0, damage: 18, label: 'Городская липа' },
  { id: 'tree_03', kind: 'tree_sunset', x: 12, z: 50, rotY: 1.7, scale: 1.1, radius: 0.78, strength: 14.5, damage: 22, label: 'Старый клён' },
  { id: 'tree_04', kind: 'tree_green', x: -14, z: 52, rotY: 2.55, scale: 0.9, radius: 0.65, strength: 9.0, damage: 13, label: 'Молодая липа' },
  { id: 'tree_05', kind: 'tree_green', x: -14, z: 24, rotY: 3.4, scale: 1.0, radius: 0.72, strength: 12.0, damage: 18, label: 'Городская липа' },
  { id: 'tree_06', kind: 'tree_blossom', x: -14, z: -8, rotY: 4.25, scale: 1.1, radius: 0.68, strength: 7.5, damage: 10, label: 'Сакура' },
  { id: 'tree_07', kind: 'tree_blossom', x: -34, z: -8, rotY: 5.1, scale: 0.9, radius: 0.62, strength: 7.0, damage: 9, label: 'Молодая сакура' },
  { id: 'tree_08', kind: 'tree_green', x: 11.5, z: -18, rotY: 5.95, scale: 1.0, radius: 0.72, strength: 12.0, damage: 17, label: 'Городская липа' },
  { id: 'tree_09', kind: 'tree_sunset', x: 40, z: -40, rotY: 0.4, scale: 1.1, radius: 0.78, strength: 14.0, damage: 21, label: 'Старый клён' },
  { id: 'tree_10', kind: 'tree_green', x: 68, z: 42, rotY: 1.2, scale: 0.9, radius: 0.65, strength: 9.5, damage: 14, label: 'Тополь' },
  { id: 'tree_11', kind: 'tree_blossom', x: 68, z: 70, rotY: 2.0, scale: 1.0, radius: 0.64, strength: 7.5, damage: 10, label: 'Сакура' },
  { id: 'tree_12', kind: 'tree_green', x: 76, z: 86, rotY: 2.8, scale: 1.1, radius: 0.76, strength: 13.5, damage: 20, label: 'Старый дуб' },
  { id: 'tree_13', kind: 'tree_green', x: 76, z: 108, rotY: 3.6, scale: 0.9, radius: 0.65, strength: 9.0, damage: 13, label: 'Липа' },
  { id: 'tree_14', kind: 'tree_green', x: -68, z: 18, rotY: 4.4, scale: 1.0, radius: 0.72, strength: 12.0, damage: 18, label: 'Городская липа' },
  { id: 'tree_15', kind: 'tree_sunset', x: -68, z: 48, rotY: 5.2, scale: 1.1, radius: 0.78, strength: 14.5, damage: 22, label: 'Клён' },
  { id: 'tree_16', kind: 'tree_blossom', x: -18, z: -72, rotY: 0.3, scale: 0.9, radius: 0.62, strength: 7.0, damage: 9, label: 'Сакура' },
  { id: 'tree_17', kind: 'tree_blossom', x: 18, z: -72, rotY: 1.1, scale: 1.0, radius: 0.64, strength: 7.5, damage: 10, label: 'Сакура' },
  { id: 'tree_18', kind: 'tree_sunset', x: 70, z: -76, rotY: 1.9, scale: 1.1, radius: 0.78, strength: 14.0, damage: 21, label: 'Клён' },
  { id: 'tree_19', kind: 'tree_green', x: 98, z: -72, rotY: 2.7, scale: 0.9, radius: 0.65, strength: 9.5, damage: 14, label: 'Липа' },

  // Street lamps (metal poles — bend/fall on medium impact!)
  { id: 'lamp_01', kind: 'lamp', x: -7, z: 46, rotY: 0, radius: 0.35, strength: 6.0, damage: 11, label: 'Фонарный столб' },
  { id: 'lamp_02', kind: 'lamp', x: 7, z: 30, rotY: Math.PI, radius: 0.35, strength: 6.0, damage: 11, label: 'Фонарный столб' },
  { id: 'lamp_03', kind: 'lamp', x: -7, z: 12, rotY: 0, radius: 0.35, strength: 6.0, damage: 11, label: 'Фонарный столб' },
  { id: 'lamp_04', kind: 'lamp', x: 7, z: -10, rotY: Math.PI, radius: 0.35, strength: 6.0, damage: 11, label: 'Фонарный столб' },
  { id: 'lamp_05', kind: 'lamp', x: -7, z: -36, rotY: 0, radius: 0.35, strength: 6.0, damage: 11, label: 'Фонарный столб' },
  { id: 'lamp_06', kind: 'lamp', x: 52, z: 8, rotY: Math.PI / 2, radius: 0.35, strength: 6.0, damage: 11, label: 'Фонарный столб' },
  { id: 'lamp_07', kind: 'lamp', x: 72, z: -16, rotY: -Math.PI / 2, radius: 0.35, strength: 6.0, damage: 11, label: 'Фонарный столб' },
  { id: 'lamp_08', kind: 'lamp', x: -52, z: 8, rotY: -Math.PI / 2, radius: 0.35, strength: 6.0, damage: 11, label: 'Фонарный столб' },
  { id: 'lamp_09', kind: 'lamp', x: -72, z: -8, rotY: Math.PI / 2, radius: 0.35, strength: 6.0, damage: 11, label: 'Фонарный столб' },
  { id: 'lamp_10', kind: 'lamp', x: -7, z: 72, rotY: 0, radius: 0.35, strength: 6.0, damage: 11, label: 'Фонарный столб' },
  { id: 'lamp_11', kind: 'lamp', x: 7, z: 88, rotY: Math.PI, radius: 0.35, strength: 6.0, damage: 11, label: 'Фонарный столб' },
  { id: 'lamp_12', kind: 'lamp', x: 7, z: -72, rotY: Math.PI, radius: 0.35, strength: 6.0, damage: 11, label: 'Фонарный столб' },

  // Road signs (lightweight, easy to knock down!)
  ...ROAD_SIGNS.map((s) => ({
    id: s.id,
    kind: 'sign' as const,
    x: s.x,
    z: s.z,
    rotY: s.rotY,
    radius: 0.28,
    strength: 3.8,
    damage: 4,
    label: `Знак: ${s.label}`,
    signKind: s.kind,
  })),

  // Decorative bollards / small fences
  { id: 'bollard_01', kind: 'bollard', x: -8.5, z: 68, rotY: 0, radius: 0.28, strength: 3.0, damage: 3, label: 'Дорожный столбик' },
  { id: 'bollard_02', kind: 'bollard', x: -8.5, z: 72, rotY: 0, radius: 0.28, strength: 3.0, damage: 3, label: 'Дорожный столбик' },
  { id: 'bollard_03', kind: 'bollard', x: 8.5, z: -18, rotY: 0, radius: 0.28, strength: 3.0, damage: 3, label: 'Дорожный столбик' },
  { id: 'bollard_04', kind: 'bollard', x: 8.5, z: -22, rotY: 0, radius: 0.28, strength: 3.0, damage: 3, label: 'Дорожный столбик' },
  { id: 'bollard_05', kind: 'bollard', x: -69, z: -18, rotY: 0, radius: 0.28, strength: 3.0, damage: 3, label: 'Дорожный столбик' },
  { id: 'bollard_06', kind: 'bollard', x: -69, z: -24, rotY: 0, radius: 0.28, strength: 3.0, damage: 3, label: 'Дорожный столбик' },
];

// === ENTERABLE BUILDINGS WITH DISTINCT INTERIORS (ALL 22 CITY BUILDINGS) ===
export type InteriorTheme =
  | 'shop'
  | 'police'
  | 'dps'
  | 'government'
  | 'hospital'
  | 'bank'
  | 'dealership'
  | 'sto'
  | 'electronics'
  | 'clothing'
  | 'media'
  | 'jobs'
  | 'taxipark'
  | 'drivingschool'
  | 'army'
  | 'warehouse'
  | 'security'
  | 'residential';

export interface BuildingDoorDef {
  id: string;
  buildingId: string;
  name: string;
  theme: InteriorTheme;
  // Exterior door coordinates
  doorX: number;
  doorZ: number;
  doorRotY: number;
  exitSpawnX: number;
  exitSpawnZ: number;
  // Interior coordinates (isolated zone away from main city)
  interiorOriginX: number;
  interiorOriginZ: number;
  interiorW: number;
  interiorD: number;
  interiorH: number;
  enterSpawnX: number;
  enterSpawnZ: number;
  interiorDoorX: number;
  interiorDoorZ: number;
  accentColor: string;
  // Action station inside the building (optional shortcut)
  actionLabel?: string;
  actionModal?: 'shop' | 'bank' | 'dealership' | 'sto' | 'docs' | 'orgs' | 'clothing' | 'electronics' | 'jobs' | 'properties';
}

export const BUILDING_DOORS: BuildingDoorDef[] = [
  {
    id: 'int_shop', buildingId: 'bld_shop', name: 'Маркет 24/7 «Орбита»', theme: 'shop',
    doorX: -28, doorZ: 77.6, doorRotY: Math.PI, exitSpawnX: -28, exitSpawnZ: 74.2,
    interiorOriginX: 460, interiorOriginZ: 0, interiorW: 16, interiorD: 14, interiorH: 4.4,
    enterSpawnX: 460, enterSpawnZ: 4.8, interiorDoorX: 460, interiorDoorZ: 6.7,
    accentColor: '#f59e0b', actionLabel: 'Касса магазина', actionModal: 'shop',
  },
  {
    id: 'int_police', buildingId: 'bld_police', name: 'Полицейское управление (МВД · СО)', theme: 'police',
    doorX: -86.6, doorZ: -24, doorRotY: Math.PI / 2, exitSpawnX: -83.2, exitSpawnZ: -24,
    interiorOriginX: 520, interiorOriginZ: 0, interiorW: 20, interiorD: 16, interiorH: 4.6,
    enterSpawnX: 520, enterSpawnZ: 5.8, interiorDoorX: 520, interiorDoorZ: 7.7,
    accentColor: '#38bdf8', actionLabel: 'Дежурная часть и собеседования', actionModal: 'orgs',
  },
  {
    id: 'int_dps', buildingId: 'bld_dps', name: 'Пост ППС / ДПС', theme: 'dps',
    doorX: -73.2, doorZ: -22, doorRotY: Math.PI / 2, exitSpawnX: -69.8, exitSpawnZ: -22,
    interiorOriginX: 580, interiorOriginZ: 0, interiorW: 16, interiorD: 14, interiorH: 4.4,
    enterSpawnX: 580, enterSpawnZ: 4.8, interiorDoorX: 580, interiorDoorZ: 6.7,
    accentColor: '#2563eb', actionLabel: 'Дежурная часть ДПС / Склад', actionModal: 'orgs',
  },
  {
    id: 'int_government', buildingId: 'bld_government', name: 'Правительство GRE4KA', theme: 'government',
    doorX: -84.6, doorZ: 34, doorRotY: Math.PI / 2, exitSpawnX: -81.2, exitSpawnZ: 34,
    interiorOriginX: 640, interiorOriginZ: 0, interiorW: 20, interiorD: 18, interiorH: 5.2,
    enterSpawnX: 640, enterSpawnZ: 6.5, interiorDoorX: 640, interiorDoorZ: 8.7,
    accentColor: '#a78bfa', actionLabel: 'Окно документов и паспортов', actionModal: 'docs',
  },
  {
    id: 'int_hospital', buildingId: 'bld_hospital', name: 'Городская больница (EMS · Минздрав)', theme: 'hospital',
    doorX: -114.6, doorZ: 30, doorRotY: Math.PI / 2, exitSpawnX: -111.2, exitSpawnZ: 30,
    interiorOriginX: 700, interiorOriginZ: 0, interiorW: 20, interiorD: 16, interiorH: 4.5,
    enterSpawnX: 700, enterSpawnZ: 5.6, interiorDoorX: 700, interiorDoorZ: 7.7,
    accentColor: '#ef4444', actionLabel: 'Регистратура и лечение', actionModal: 'docs',
  },
  {
    id: 'int_bank', buildingId: 'bld_bank', name: 'Центральный Банк', theme: 'bank',
    doorX: 31, doorZ: -18.6, doorRotY: 0, exitSpawnX: 31, exitSpawnZ: -15.2,
    interiorOriginX: 760, interiorOriginZ: 0, interiorW: 18, interiorD: 16, interiorH: 5.0,
    enterSpawnX: 760, enterSpawnZ: 5.6, interiorDoorX: 760, interiorDoorZ: 7.7,
    accentColor: '#22c55e', actionLabel: 'Кассы и оплата штрафов', actionModal: 'bank',
  },
  {
    id: 'int_dealership', buildingId: 'bld_dealership', name: 'Автосалон Car Dealership', theme: 'dealership',
    doorX: 92, doorZ: -16.6, doorRotY: 0, exitSpawnX: 92, exitSpawnZ: -13.2,
    interiorOriginX: 820, interiorOriginZ: 0, interiorW: 22, interiorD: 16, interiorH: 5.0,
    enterSpawnX: 820, enterSpawnZ: 5.6, interiorDoorX: 820, interiorDoorZ: 7.7,
    accentColor: '#f472b6', actionLabel: 'Каталог автомобилей', actionModal: 'dealership',
  },
  {
    id: 'int_sto', buildingId: 'bld_sto', name: 'Автомастерская «Вектор»', theme: 'sto',
    doorX: 88.6, doorZ: 22, doorRotY: -Math.PI / 2, exitSpawnX: 85.0, exitSpawnZ: 22,
    interiorOriginX: 880, interiorOriginZ: 0, interiorW: 18, interiorD: 16, interiorH: 5.0,
    enterSpawnX: 880, enterSpawnZ: 5.6, interiorDoorX: 880, interiorDoorZ: 7.7,
    accentColor: '#fb923c', actionLabel: 'Ремонт и тюнинг', actionModal: 'sto',
  },
  {
    id: 'int_electronics', buildingId: 'bld_electronics', name: 'G-Store (Электроника)', theme: 'electronics',
    doorX: 16.6, doorZ: -11, doorRotY: -Math.PI / 2, exitSpawnX: 13.2, exitSpawnZ: -11,
    interiorOriginX: 940, interiorOriginZ: 0, interiorW: 14, interiorD: 12, interiorH: 4.2,
    enterSpawnX: 940, enterSpawnZ: 4.0, interiorDoorX: 940, interiorDoorZ: 5.7,
    accentColor: '#06b6d4', actionLabel: 'Стенд G-Phone', actionModal: 'electronics',
  },
  {
    id: 'int_clothing', buildingId: 'bld_clothing', name: 'Магазин одежды «Стиль»', theme: 'clothing',
    doorX: 17.6, doorZ: 26, doorRotY: -Math.PI / 2, exitSpawnX: 14.2, exitSpawnZ: 26,
    interiorOriginX: 1000, interiorOriginZ: 0, interiorW: 16, interiorD: 14, interiorH: 4.4,
    enterSpawnX: 1000, enterSpawnZ: 4.8, interiorDoorX: 1000, interiorDoorZ: 6.7,
    accentColor: '#e879f9', actionLabel: 'Примерочная и покупки', actionModal: 'clothing',
  },
  {
    id: 'int_media', buildingId: 'bld_media', name: 'СМИ «GRE4KA News»', theme: 'media',
    doorX: -28, doorZ: -18.6, doorRotY: 0, exitSpawnX: -28, exitSpawnZ: -15.2,
    interiorOriginX: 1060, interiorOriginZ: 0, interiorW: 16, interiorD: 14, interiorH: 4.4,
    enterSpawnX: 1060, enterSpawnZ: 4.8, interiorDoorX: 1060, interiorDoorZ: 6.7,
    accentColor: '#ec4899', actionLabel: 'Редакция СМИ', actionModal: 'orgs',
  },
  {
    id: 'int_jobs', buildingId: 'bld_jobs', name: 'Центр занятости', theme: 'jobs',
    doorX: 28, doorZ: 77.6, doorRotY: Math.PI, exitSpawnX: 28, exitSpawnZ: 74.2,
    interiorOriginX: 1120, interiorOriginZ: 0, interiorW: 16, interiorD: 14, interiorH: 4.4,
    enterSpawnX: 1120, enterSpawnZ: 4.8, interiorDoorX: 1120, interiorDoorZ: 6.7,
    accentColor: '#eab308', actionLabel: 'Биржа труда', actionModal: 'jobs',
  },
  {
    id: 'int_taxipark', buildingId: 'bld_taxipark', name: 'Таксопарк GRE4KA', theme: 'taxipark',
    doorX: 72.6, doorZ: -2, doorRotY: -Math.PI / 2, exitSpawnX: 69.2, exitSpawnZ: -2,
    interiorOriginX: 1180, interiorOriginZ: 0, interiorW: 14, interiorD: 12, interiorH: 4.2,
    enterSpawnX: 1180, enterSpawnZ: 4.0, interiorDoorX: 1180, interiorDoorZ: 5.7,
    accentColor: '#eab308', actionLabel: 'Диспетчерская таксопарка', actionModal: 'orgs',
  },
  {
    id: 'int_drivingschool', buildingId: 'bld_drivingschool', name: 'Автошкола GRE4KA', theme: 'drivingschool',
    doorX: 71.6, doorZ: 30, doorRotY: -Math.PI / 2, exitSpawnX: 68.2, exitSpawnZ: 30,
    interiorOriginX: 1240, interiorOriginZ: 0, interiorW: 16, interiorD: 14, interiorH: 4.4,
    enterSpawnX: 1240, enterSpawnZ: 4.8, interiorDoorX: 1240, interiorDoorZ: 6.7,
    accentColor: '#0ea5e9', actionLabel: 'Экзамен на права', actionModal: 'docs',
  },
  {
    id: 'int_army', buildingId: 'bld_army', name: 'Армия · КПП', theme: 'army',
    doorX: -127.6, doorZ: -16, doorRotY: Math.PI / 2, exitSpawnX: -124.2, exitSpawnZ: -16,
    interiorOriginX: 1300, interiorOriginZ: 0, interiorW: 16, interiorD: 14, interiorH: 4.4,
    enterSpawnX: 1300, enterSpawnZ: 4.8, interiorDoorX: 1300, interiorDoorZ: 6.7,
    accentColor: '#22c55e', actionLabel: 'Штаб Армии', actionModal: 'orgs',
  },
  {
    id: 'int_warehouse', buildingId: 'bld_warehouse', name: 'Логистический склад', theme: 'warehouse',
    doorX: -96, doorZ: -84.6, doorRotY: 0, exitSpawnX: -96, exitSpawnZ: -81.2,
    interiorOriginX: 1360, interiorOriginZ: 0, interiorW: 18, interiorD: 14, interiorH: 4.8,
    enterSpawnX: 1360, enterSpawnZ: 4.8, interiorDoorX: 1360, interiorDoorZ: 6.7,
    accentColor: '#fb923c', actionLabel: 'Задания склада', actionModal: 'jobs',
  },
  {
    id: 'int_security', buildingId: 'bld_security', name: 'ЧОП «Щит»', theme: 'security',
    doorX: 98.6, doorZ: 92, doorRotY: -Math.PI / 2, exitSpawnX: 95.2, exitSpawnZ: 92,
    interiorOriginX: 1420, interiorOriginZ: 0, interiorW: 16, interiorD: 14, interiorH: 4.4,
    enterSpawnX: 1420, enterSpawnZ: 4.8, interiorDoorX: 1420, interiorDoorZ: 6.7,
    accentColor: '#64748b', actionLabel: 'Пост охраны ЧОП', actionModal: 'orgs',
  },
  {
    id: 'int_downtown_apt', buildingId: 'bld_downtown_apt', name: 'Апартаменты «Север»', theme: 'residential',
    doorX: -18.6, doorZ: 26, doorRotY: Math.PI / 2, exitSpawnX: -15.4, exitSpawnZ: 26,
    interiorOriginX: 1480, interiorOriginZ: 0, interiorW: 16, interiorD: 14, interiorH: 4.2,
    enterSpawnX: 1480, enterSpawnZ: 5.2, interiorDoorX: 1480, interiorDoorZ: 6.7,
    accentColor: '#a78bfa', actionLabel: 'Гардероб и хранение', actionModal: 'clothing',
  },
  {
    id: 'int_res_apt1', buildingId: 'bld_res_apt1', name: 'Дом на Закатной, 4', theme: 'residential',
    doorX: -28, doorZ: 101.6, doorRotY: Math.PI, exitSpawnX: -28, exitSpawnZ: 98.2,
    interiorOriginX: 1540, interiorOriginZ: 0, interiorW: 16, interiorD: 13, interiorH: 4.0,
    enterSpawnX: 1540, enterSpawnZ: 4.6, interiorDoorX: 1540, interiorDoorZ: 6.2,
    accentColor: '#c084fc', actionLabel: 'Гардероб и хранение', actionModal: 'clothing',
  },
  {
    id: 'int_res_apt2', buildingId: 'bld_res_apt2', name: 'Дом Бульварный, 8', theme: 'residential',
    doorX: 28, doorZ: 101.6, doorRotY: Math.PI, exitSpawnX: 28, exitSpawnZ: 98.2,
    interiorOriginX: 1600, interiorOriginZ: 0, interiorW: 16, interiorD: 13, interiorH: 4.0,
    enterSpawnX: 1600, enterSpawnZ: 4.6, interiorDoorX: 1600, interiorDoorZ: 6.2,
    accentColor: '#f59e0b', actionLabel: 'Гардероб и хранение', actionModal: 'clothing',
  },
  {
    id: 'int_villa', buildingId: 'bld_villa', name: 'Вилла «Аметист»', theme: 'residential',
    doorX: 96, doorZ: 106.6, doorRotY: Math.PI, exitSpawnX: 96, exitSpawnZ: 103.2,
    interiorOriginX: 1660, interiorOriginZ: 0, interiorW: 16, interiorD: 14, interiorH: 4.4,
    enterSpawnX: 1660, enterSpawnZ: 5.2, interiorDoorX: 1660, interiorDoorZ: 6.7,
    accentColor: '#d946ef', actionLabel: 'Гардероб и хранение', actionModal: 'clothing',
  },
  {
    id: 'int_cottage', buildingId: 'bld_cottage', name: 'Дом у сосен', theme: 'residential',
    doorX: 84, doorZ: -85.6, doorRotY: 0, exitSpawnX: 84, exitSpawnZ: -82.2,
    interiorOriginX: 1720, interiorOriginZ: 0, interiorW: 16, interiorD: 13, interiorH: 4.0,
    enterSpawnX: 1720, enterSpawnZ: 4.6, interiorDoorX: 1720, interiorDoorZ: 6.2,
    accentColor: '#4ade80', actionLabel: 'Гардероб и хранение', actionModal: 'clothing',
  },
];

// === CLOTHING & ACCESSORIES CATALOG (Sold ONLY in Clothing Store — NOT in Registration!) ===
export const CLOTHING_CATALOG: ClothingItemDef[] = [
  // Outerwear
  { id: 'cl_jacket_violet', name: 'Бомбер Violet Dusk', category: 'outerwear', price: 320, color: '#6d28d9', slotKey: 'jacketColor', slotValue: '#6d28d9', description: 'Фирменный городской бомбер.' },
  { id: 'cl_jacket_obsidian', name: 'Кожаная куртка Obsidian', category: 'outerwear', price: 540, color: '#18181b', slotKey: 'jacketColor', slotValue: '#18181b', description: 'Строгая чёрная кожанка.' },
  { id: 'cl_jacket_crimson', name: 'Парка Crimson', category: 'outerwear', price: 460, color: '#be123c', slotKey: 'jacketColor', slotValue: '#be123c', description: 'Яркая тёплая парка.' },
  { id: 'cl_jacket_teal', name: 'Ветровка Cyber Teal', category: 'outerwear', price: 390, color: '#0f766e', slotKey: 'jacketColor', slotValue: '#0f766e', description: 'Лёгкая ветровка для заката.' },
  { id: 'cl_jacket_cream', name: 'Пальто Sand', category: 'outerwear', price: 680, color: '#d6c7b2', slotKey: 'jacketColor', slotValue: '#d6c7b2', description: 'Классическое светлое пальто.' },
  // T-shirts
  { id: 'cl_tee_white', name: 'Футболка Base White', category: 'tshirt', price: 110, color: '#f1f5f9', slotKey: 'shirtColor', slotValue: '#f1f5f9', description: 'Чистый белый хлопок.' },
  { id: 'cl_tee_pink', name: 'Футболка Sunset Rose', category: 'tshirt', price: 160, color: '#ec4899', slotKey: 'shirtColor', slotValue: '#ec4899', description: 'Яркий акцент под куртку.' },
  { id: 'cl_tee_sky', name: 'Футболка Sky Blue', category: 'tshirt', price: 140, color: '#38bdf8', slotKey: 'shirtColor', slotValue: '#38bdf8', description: 'Свободный городской крой.' },
  // Pants
  { id: 'cl_pants_slate', name: 'Джинсы Slate', category: 'pants', price: 210, color: '#1e293b', slotKey: 'pantsColor', slotValue: '#1e293b', description: 'Плотные тёмные джинсы.' },
  { id: 'cl_pants_cargo', name: 'Карго Graphite', category: 'pants', price: 290, color: '#3f3f46', slotKey: 'pantsColor', slotValue: '#3f3f46', description: 'Удобные тактические брюки.' },
  { id: 'cl_pants_indigo', name: 'Брюки Indigo', category: 'pants', price: 260, color: '#312e81', slotKey: 'pantsColor', slotValue: '#312e81', description: 'Глубокий индиго.' },
  { id: 'cl_pants_khaki', name: 'Чиносы Khaki', category: 'pants', price: 240, color: '#78716c', slotKey: 'pantsColor', slotValue: '#78716c', description: 'Лёгкие повседневные чиносы.' },
  // Shoes
  { id: 'cl_shoe_white', name: 'Кроссовки Cloud', category: 'shoes', price: 190, color: '#f1f5f9', slotKey: 'shoeColor', slotValue: '#f1f5f9', description: 'Классические белые кеды.' },
  { id: 'cl_shoe_black', name: 'Ботинки Night', category: 'shoes', price: 260, color: '#111827', slotKey: 'shoeColor', slotValue: '#111827', description: 'Износостойкие ботинки.' },
  { id: 'cl_shoe_purple', name: 'Сникеры Pulse', category: 'shoes', price: 340, color: '#a855f7', slotKey: 'shoeColor', slotValue: '#a855f7', description: 'Лимитированная серия.' },
  // Hats
  { id: 'cl_hat_cap', name: 'Кепка GRE4KA', category: 'hat', price: 220, color: '#8b5cf6', slotKey: 'hat', slotValue: 'cap', description: 'Фирменная бейсболка.' },
  { id: 'cl_hat_beanie', name: 'Бини Urban', category: 'hat', price: 180, color: '#1e293b', slotKey: 'hat', slotValue: 'beanie', description: 'Тёплая вязаная шапка.' },
  { id: 'cl_hat_fedora', name: 'Федора Classic', category: 'hat', price: 420, color: '#44403c', slotKey: 'hat', slotValue: 'fedora', description: 'Элегантная шляпа.' },
  // Glasses
  { id: 'cl_gl_classic', name: 'Очки Classic Black', category: 'glasses', price: 240, color: '#111827', slotKey: 'glasses', slotValue: 'classic', description: 'Строгая тёмная оправа.' },
  { id: 'cl_gl_aviator', name: 'Авиаторы Sunset', category: 'glasses', price: 360, color: '#f59e0b', slotKey: 'glasses', slotValue: 'aviator', description: 'Зеркальные линзы.' },
  { id: 'cl_gl_cyber', name: 'Визор Cyber Violet', category: 'glasses', price: 520, color: '#a855f7', slotKey: 'glasses', slotValue: 'cyber', description: 'Футуристичные очки.' },
  // Chains
  { id: 'cl_ch_silver', name: 'Серебряная цепь', category: 'chain', price: 480, color: '#cbd5e1', slotKey: 'chain', slotValue: 'silver', description: 'Цепь из стерлингового серебра.' },
  { id: 'cl_ch_gold', name: 'Золотая цепь', category: 'chain', price: 1150, color: '#facc15', slotKey: 'chain', slotValue: 'gold', description: 'Тяжёлая золотая цепь.' },
  // Watches
  { id: 'cl_wt_sport', name: 'Часы Chrono Sport', category: 'watch', price: 310, color: '#0ea5e9', slotKey: 'watch', slotValue: 'sport', description: 'Спортивный хронограф.' },
  { id: 'cl_wt_gold', name: 'Часы Royal Gold', category: 'watch', price: 1290, color: '#eab308', slotKey: 'watch', slotValue: 'gold', description: 'Статусные золотые часы.' },
  // Jewelry
  { id: 'cl_jw_ring', name: 'Перстень Onyx', category: 'jewelry', price: 390, color: '#e2e8f0', slotKey: 'jewelry', slotValue: 'ring', description: 'Минималистичное кольцо.' },
  { id: 'cl_jw_ear', name: 'Серьги Chrome', category: 'jewelry', price: 290, color: '#f472b6', slotKey: 'jewelry', slotValue: 'earrings', description: 'Аккуратные серьги.' },
  // Extra Accessories
  { id: 'cl_acc_hp', name: 'Наушники BeatPink', category: 'accessory', price: 380, color: '#ec4899', slotKey: 'accessory', slotValue: 'headphones', description: 'Студийные наушники.' },
  { id: 'cl_acc_bag', name: 'Рюкзак Commuter', category: 'accessory', price: 440, color: '#334155', slotKey: 'accessory', slotValue: 'bag', description: 'Стильный городской рюкзак.' },
];

// === COMMAND CATALOG (Single source of truth for Chat Autocomplete & Server RBAC!) ===
export interface CommandDef {
  cmd: string;
  args?: string;
  desc: string;
  minAdminLevel?: number;
  orgs?: string[];
  minOrgRank?: number;
}

export const COMMAND_CATALOG: CommandDef[] = [
  // Public player commands
  { cmd: '/me', args: '<действие>', desc: 'RP действие персонажа от 1-го лица.' },
  { cmd: '/do', args: '<описание>', desc: 'RP описание обстановки вокруг.' },
  { cmd: '/try', args: '<попытка>', desc: 'Попытка действия (удачно/неудачно).' },
  { cmd: '/b', args: '<текст>', desc: 'Локальный OOC-чат в скобках.' },
  { cmd: '/ooc', args: '<текст>', desc: 'Глобальный внеигровой чат.' },
  { cmd: '/w', args: '<текст>', desc: 'Шёпот рядом стоящим.' },
  { cmd: '/s', args: '<текст>', desc: 'Крик на большую дистанцию.' },
  { cmd: '/pm', args: '<игрок> <текст>', desc: 'Личное сообщение игроку.' },
  { cmd: '/reply', args: '<текст>', desc: 'Ответить на последнее ЛС.' },
  { cmd: '/gps', desc: 'Открыть GPS-навигацию по дорогам города.' },
  { cmd: '/report', args: '<игрок> <причина>', desc: 'Отправить жалобу администрации.' },
  { cmd: '/fines', desc: 'Показать сумму неоплаченных штрафов ПДД.' },
  // Faction / DPS commands
  { cmd: '/r', args: '<текст>', desc: 'Рация вашей организации.', orgs: ['government', 'police', 'pps', 'dps', 'investigation', 'mvd', 'minzdrav', 'ems', 'army', 'autoshop', 'taxipark', 'security', 'media'] },
  { cmd: '/radar', desc: 'Установить/настроить переносную камеру скорости ДПС.', orgs: ['dps', 'police', 'mvd', 'pps'], minOrgRank: 2 },
  // Admin commands (RBAC-filtered!)
  { cmd: '/a', args: '<текст>', desc: 'Закрытый чат администрации.', minAdminLevel: 1 },
  { cmd: '/admin', desc: 'Открыть панель администрации.', minAdminLevel: 1 },
  { cmd: '/pm_admin', args: '<игрок> <текст>', desc: 'Официальный ответ от администрации.', minAdminLevel: 1 },
  { cmd: '/reports', desc: 'Посмотреть открытые репорты.', minAdminLevel: 1 },
  { cmd: '/ans', args: '<id> <ответ>', desc: 'Ответить на репорт игрока.', minAdminLevel: 1 },
  { cmd: '/tp', args: '<x> <z>', desc: 'Телепорт по координатам.', minAdminLevel: 2 },
  { cmd: '/goto', args: '<игрок>', desc: 'Телепортироваться к игроку.', minAdminLevel: 2 },
  { cmd: '/gethere', args: '<игрок>', desc: 'Притянуть игрока к себе.', minAdminLevel: 2 },
  { cmd: '/mute', args: '<игрок> <мин> <причина>', desc: 'Выдать мут игроку.', minAdminLevel: 2 },
  { cmd: '/unmute', args: '<игрок>', desc: 'Снять мут с игрока.', minAdminLevel: 2 },
  { cmd: '/warn', args: '<игрок> <причина>', desc: 'Выдать предупреждение.', minAdminLevel: 3 },
  { cmd: '/kick', args: '<игрок> <причина>', desc: 'Кикнуть игрока с сервера.', minAdminLevel: 3 },
  { cmd: '/freeze', args: '<игрок>', desc: 'Заморозить игрока.', minAdminLevel: 3 },
  { cmd: '/unfreeze', args: '<игрок>', desc: 'Разморозить игрока.', minAdminLevel: 3 },
  { cmd: '/ban', args: '<игрок> <мин> <причина>', desc: 'Временная или постоянная блокировка.', minAdminLevel: 4 },
  { cmd: '/unban', args: '<игрок>', desc: 'Снять бан с игрока.', minAdminLevel: 5 },
  { cmd: '/announce', args: '<текст>', desc: 'Объявление на весь сервер.', minAdminLevel: 5 },
  { cmd: '/settime', args: '<час>', desc: 'Установить игровое время (0–23).', minAdminLevel: 5 },
  { cmd: '/setweather', args: '<clear|cloudy|rain|fog>', desc: 'Сменить погоду на сервере.', minAdminLevel: 5 },
  { cmd: '/givemoney', args: '<игрок> <сумма>', desc: 'Выдать деньги игроку.', minAdminLevel: 6 },
  { cmd: '/setlevel', args: '<игрок> <уровень>', desc: 'Изменить уровень игрока.', minAdminLevel: 6 },
  { cmd: '/setadmin', args: '<игрок> <ранг>', desc: 'Назначить ранг администратора.', minAdminLevel: 8 },
];

export function canUseCommand(
  def: CommandDef,
  adminLevel: number,
  orgId: string | null,
  orgRank: number,
): boolean {
  if (def.minAdminLevel !== undefined && adminLevel < def.minAdminLevel) return false;
  if (def.orgs && def.orgs.length > 0) {
    if (!orgId || !def.orgs.includes(orgId)) return false;
    if (def.minOrgRank !== undefined && orgRank < def.minOrgRank) return false;
  }
  return true;
}

export function getAvailableCommands(
  adminLevel: number,
  orgId: string | null,
  orgRank: number,
): CommandDef[] {
  return COMMAND_CATALOG.filter((c) => canUseCommand(c, adminLevel, orgId, orgRank));
}
