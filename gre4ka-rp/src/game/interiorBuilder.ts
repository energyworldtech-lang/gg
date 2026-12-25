import * as THREE from 'three';
import { BUILDING_DOORS, BuildingDoorDef } from '../shared/trafficAndNav';
import { CollisionShape, InteriorFurnitureDef } from '../shared/types';
import { FIXED_NPCS } from '../shared/worldData';
import { INTERIOR_LAYOUTS } from '../shared/worldLayout';
import { buildCharacterModel } from './models';
import {
  createConcreteWallTexture,
  createInfoBoardTexture,
  createInteriorTileTexture,
  createNameplateSprite,
  createPlasterWallTexture,
  createPosterTexture,
  createSignTexture,
  createWoodPanelTexture,
} from './textures';

export interface ActiveInteriorState {
  id: string;
  door: BuildingDoorDef;
  group: THREE.Group;
  colliders: CollisionShape[];
  dispose: () => void;
}

export interface InteriorStreamer {
  getCurrent: () => ActiveInteriorState | null;
  load: (interiorId: string) => ActiveInteriorState | null;
  unload: () => void;
  getColliders: () => CollisionShape[];
}

interface ThemeStyle {
  floorBase: string;
  floorGrout: string;
  floorChecker?: string;
  wallKind: 'plaster' | 'concrete' | 'wood';
  wallUpper: string;
  wallLower: string;
  wallTrim: string;
  accent: string;
  ceiling: string;
  desk: string;
  metal: string;
  lightMain: string;
  lightFill: string;
  lightIntensity: number;
  boardTitle: string;
  hasWoodTrim?: boolean;
  windowColor: string;
  windowTint?: string;
}

// Tailored, non-white, architectural palettes for all 18 building themes
const THEME_STYLES: Record<BuildingDoorDef['theme'], ThemeStyle> = {
  government: {
    floorBase: '#7c746a',
    floorGrout: '#4e4841',
    floorChecker: '#696159',
    wallKind: 'plaster',
    wallUpper: '#a69d92',
    wallLower: '#5c4033',
    wallTrim: '#3e291f',
    accent: '#7c3aed',
    ceiling: '#5a5552',
    desk: '#4a3123',
    metal: '#b59457',
    lightMain: '#ffdba8',
    lightFill: '#d2c8ff',
    lightIntensity: 18,
    boardTitle: 'ИНФОРМАЦИЯ USG',
    hasWoodTrim: true,
    windowColor: '#6f5f99',
  },
  police: {
    floorBase: '#505c69',
    floorGrout: '#313a44',
    wallKind: 'concrete',
    wallUpper: '#6b7785',
    wallLower: '#3c4856',
    wallTrim: '#1d4ed8',
    accent: '#2563eb',
    ceiling: '#454f5b',
    desk: '#2d3748',
    metal: '#64748b',
    lightMain: '#dcebff',
    lightFill: '#c7d2fe',
    lightIntensity: 16,
    boardTitle: 'СВОДКА МВД',
    windowColor: '#567091',
  },
  dps: {
    floorBase: '#45505e',
    floorGrout: '#29303b',
    wallKind: 'concrete',
    wallUpper: '#5f6c7b',
    wallLower: '#364152',
    wallTrim: '#0284c7',
    accent: '#38bdf8',
    ceiling: '#3e4754',
    desk: '#1f2937',
    metal: '#78909c',
    lightMain: '#d9ecff',
    lightFill: '#bfd7ff',
    lightIntensity: 16,
    boardTitle: 'КАРТА ПОСТОВ ДПС',
    windowColor: '#4c6d8e',
  },
  hospital: {
    floorBase: '#98a6ad',
    floorGrout: '#68767d',
    floorChecker: '#8798a1',
    wallKind: 'plaster',
    wallUpper: '#b5c2c7',
    wallLower: '#5c8f99',
    wallTrim: '#3b6570',
    accent: '#dc2626',
    ceiling: '#7a878d',
    desk: '#4f636b',
    metal: '#94a3b8',
    lightMain: '#eef7fa',
    lightFill: '#cce8f0',
    lightIntensity: 17,
    boardTitle: 'ГРАФИК ВРАЧЕЙ EMS',
    windowColor: '#769cb0',
  },
  shop: {
    floorBase: '#8e8478',
    floorGrout: '#5c554d',
    floorChecker: '#7c7267',
    wallKind: 'plaster',
    wallUpper: '#a69a88',
    wallLower: '#6e523a',
    wallTrim: '#d97706',
    accent: '#f59e0b',
    ceiling: '#5c5650',
    desk: '#5a3a22',
    metal: '#52525b',
    lightMain: '#ffe2b5',
    lightFill: '#f3d5a5',
    lightIntensity: 17,
    boardTitle: 'АКЦИИ 24/7',
    windowColor: '#7d6c87',
  },
  bank: {
    floorBase: '#333d47',
    floorGrout: '#1d242b',
    floorChecker: '#29323b',
    wallKind: 'wood',
    wallUpper: '#4c463c',
    wallLower: '#2d2924',
    wallTrim: '#15803d',
    accent: '#22c55e',
    ceiling: '#373e45',
    desk: '#233b2e',
    metal: '#c4a45a',
    lightMain: '#ffe5be',
    lightFill: '#a7f3d0',
    lightIntensity: 16,
    boardTitle: 'ТАРИФЫ БАНКА',
    hasWoodTrim: true,
    windowColor: '#4c655c',
  },
  dealership: {
    floorBase: '#2d2438',
    floorGrout: '#1a1421',
    floorChecker: '#372b45',
    wallKind: 'concrete',
    wallUpper: '#3c2e4f',
    wallLower: '#271e36',
    wallTrim: '#db2777',
    accent: '#ec4899',
    ceiling: '#221a2e',
    desk: '#381e4a',
    metal: '#a1a1aa',
    lightMain: '#ffe0f0',
    lightFill: '#c4b5fd',
    lightIntensity: 18,
    boardTitle: 'КАТАЛОГ АВТО',
    windowColor: '#6d3b66',
  },
  sto: {
    floorBase: '#45454b',
    floorGrout: '#27272a',
    wallKind: 'concrete',
    wallUpper: '#575760',
    wallLower: '#38383f',
    wallTrim: '#ea580c',
    accent: '#f97316',
    ceiling: '#333338',
    desk: '#27272a',
    metal: '#71717a',
    lightMain: '#ffe4c4',
    lightFill: '#cbd5e1',
    lightIntensity: 17,
    boardTitle: 'ПРАЙС СТО',
    windowColor: '#52525b',
  },
  electronics: {
    floorBase: '#283142',
    floorGrout: '#181f2b',
    wallKind: 'concrete',
    wallUpper: '#344155',
    wallLower: '#222c3c',
    wallTrim: '#0891b2',
    accent: '#06b6d4',
    ceiling: '#232c3d',
    desk: '#164e63',
    metal: '#94a3b8',
    lightMain: '#d4f3ff',
    lightFill: '#93c5fd',
    lightIntensity: 16,
    boardTitle: 'G-STORE СПЕЦ',
    windowColor: '#2d5c78',
  },
  clothing: {
    floorBase: '#57415e',
    floorGrout: '#3a2a40',
    wallKind: 'plaster',
    wallUpper: '#7b5f85',
    wallLower: '#4c3654',
    wallTrim: '#d946ef',
    accent: '#e879f9',
    ceiling: '#45324d',
    desk: '#4a1d54',
    metal: '#d4af37',
    lightMain: '#ffe4f5',
    lightFill: '#d8b4fe',
    lightIntensity: 17,
    boardTitle: 'КОЛЛЕКЦИЯ',
    windowColor: '#784e82',
  },
  media: {
    floorBase: '#3a3742',
    floorGrout: '#222026',
    wallKind: 'concrete',
    wallUpper: '#4d4657',
    wallLower: '#342f3d',
    wallTrim: '#db2777',
    accent: '#ec4899',
    ceiling: '#2c2933',
    desk: '#4d1b36',
    metal: '#94a3b8',
    lightMain: '#ffe2ee',
    lightFill: '#c4b5fd',
    lightIntensity: 16,
    boardTitle: 'ЭФИРНАЯ СЕТКА',
    windowColor: '#5c3c6b',
  },
  jobs: {
    floorBase: '#7c766c',
    floorGrout: '#524d46',
    wallKind: 'plaster',
    wallUpper: '#9e9585',
    wallLower: '#665b4a',
    wallTrim: '#ca8a04',
    accent: '#eab308',
    ceiling: '#5c5852',
    desk: '#573d1e',
    metal: '#64748b',
    lightMain: '#ffe4b8',
    lightFill: '#e2e8f0',
    lightIntensity: 16,
    boardTitle: 'ВАКАНСИИ ГОРОДА',
    windowColor: '#7b7466',
  },
  taxipark: {
    floorBase: '#42424a',
    floorGrout: '#26262b',
    wallKind: 'concrete',
    wallUpper: '#5c5a50',
    wallLower: '#3c3b36',
    wallTrim: '#eab308',
    accent: '#facc15',
    ceiling: '#323238',
    desk: '#4f3c13',
    metal: '#71717a',
    lightMain: '#ffe7b3',
    lightFill: '#cbd5e1',
    lightIntensity: 16,
    boardTitle: 'СМЕНЫ ТАКСИ',
    windowColor: '#665e4c',
  },
  drivingschool: {
    floorBase: '#687582',
    floorGrout: '#434d57',
    wallKind: 'plaster',
    wallUpper: '#8fa0b0',
    wallLower: '#4e6073',
    wallTrim: '#0284c7',
    accent: '#38bdf8',
    ceiling: '#53606b',
    desk: '#3c2e24',
    metal: '#64748b',
    lightMain: '#e6f3ff',
    lightFill: '#bfdbfe',
    lightIntensity: 16,
    boardTitle: 'ПРАВИЛА ПДД',
    windowColor: '#5c7c99',
  },
  army: {
    floorBase: '#474c44',
    floorGrout: '#2b2e29',
    wallKind: 'concrete',
    wallUpper: '#5c6652',
    wallLower: '#3d4536',
    wallTrim: '#15803d',
    accent: '#22c55e',
    ceiling: '#353b32',
    desk: '#2e3d28',
    metal: '#57534e',
    lightMain: '#efe6cc',
    lightFill: '#bbf7d0',
    lightIntensity: 15,
    boardTitle: 'УСТАВ ЧАСТИ',
    windowColor: '#4c5947',
  },
  warehouse: {
    floorBase: '#4a4a50',
    floorGrout: '#2c2c30',
    wallKind: 'concrete',
    wallUpper: '#5c5c63',
    wallLower: '#3d3d42',
    wallTrim: '#ea580c',
    accent: '#fb923c',
    ceiling: '#36363b',
    desk: '#3f3f46',
    metal: '#78716c',
    lightMain: '#ffddb0',
    lightFill: '#d4d4d8',
    lightIntensity: 16,
    boardTitle: 'ПЛАН СКЛАДА',
    windowColor: '#52525b',
  },
  security: {
    floorBase: '#333d4a',
    floorGrout: '#1d242e',
    wallKind: 'concrete',
    wallUpper: '#495666',
    wallLower: '#2d3748',
    wallTrim: '#64748b',
    accent: '#94a3b8',
    ceiling: '#2b3340',
    desk: '#1f2937',
    metal: '#94a3b8',
    lightMain: '#dce6f5',
    lightFill: '#94a3b8',
    lightIntensity: 15,
    boardTitle: 'ПОСТЫ ОХРАНЫ',
    windowColor: '#44556b',
  },
  residential: {
    floorBase: '#7d624a',
    floorGrout: '#523e2d',
    wallKind: 'plaster',
    wallUpper: '#a19588',
    wallLower: '#6e5745',
    wallTrim: '#523c2c',
    accent: '#a78bfa',
    ceiling: '#69625d',
    desk: '#523828',
    metal: '#9ca3af',
    lightMain: '#ffdca8',
    lightFill: '#d8c9ff',
    lightIntensity: 16,
    boardTitle: 'УЮТНЫЙ ДОМ',
    hasWoodTrim: true,
    windowColor: '#7b6899',
  },
};

function addFurnitureVisual(
  g: THREE.Group,
  f: InteriorFurnitureDef,
  accentMat: THREE.Material,
  woodMat: THREE.Material,
  metalMat: THREE.Material,
  screenMat: THREE.Material,
  glassMat: THREE.Material,
  toDispose: Array<{ dispose: () => void }>,
) {
  const mat = new THREE.MeshStandardMaterial({
    color: f.color || '#5a6270',
    roughness: f.kind === 'mirror' || f.kind === 'vault' || f.kind === 'bars' ? 0.22 : f.kind === 'sofa' || f.kind === 'bed' ? 0.88 : 0.65,
    metalness: f.kind === 'mirror' || f.kind === 'vault' || f.kind === 'bars' ? 0.8 : 0.08,
    ...(f.emissive ? { emissive: f.emissive, emissiveIntensity: 0.25 } : {}),
  });
  toDispose.push(mat);

  // Reception counter with recessed kickplate, granite/wood top, glass divider & computer terminal
  if (f.kind === 'counter') {
    const kickGeo = new THREE.BoxGeometry(f.w - 0.12, 0.14, f.d - 0.14);
    const bodyGeo = new THREE.BoxGeometry(f.w, f.h - 0.18, f.d);
    const topGeo = new THREE.BoxGeometry(f.w + 0.16, 0.1, f.d + 0.18);
    const panelGeo = new THREE.BoxGeometry(f.w * 0.86, 0.16, 0.06);
    const glassGeo = new THREE.BoxGeometry(f.w * 0.82, 0.42, 0.04);
    const monGeo = new THREE.BoxGeometry(0.56, 0.36, 0.05);
    const standGeo = new THREE.BoxGeometry(0.08, 0.16, 0.08);
    toDispose.push(kickGeo, bodyGeo, topGeo, panelGeo, glassGeo, monGeo, standGeo);

    const kick = new THREE.Mesh(kickGeo, metalMat);
    kick.position.set(f.x, 0.07, f.z);
    const body = new THREE.Mesh(bodyGeo, mat);
    body.position.set(f.x, 0.14 + (f.h - 0.18) / 2, f.z);
    body.castShadow = true;
    body.receiveShadow = true;
    const top = new THREE.Mesh(topGeo, woodMat);
    top.position.set(f.x, f.h + 0.01, f.z);
    top.receiveShadow = true;
    const frontAccent = new THREE.Mesh(panelGeo, accentMat);
    frontAccent.position.set(f.x, f.h * 0.56, f.z + f.d / 2 + 0.02);
    const glass = new THREE.Mesh(glassGeo, glassMat);
    glass.position.set(f.x, f.h + 0.27, f.z + f.d * 0.32);

    g.add(kick, body, top, frontAccent, glass);

    // 1 or 2 desktop monitors behind counter
    const monCount = f.w >= 4.5 ? 2 : 1;
    for (let i = 0; i < monCount; i++) {
      const mx = monCount === 2 ? f.x + (i === 0 ? -f.w * 0.24 : f.w * 0.24) : f.x;
      const stand = new THREE.Mesh(standGeo, metalMat);
      stand.position.set(mx, f.h + 0.13, f.z - f.d * 0.16);
      const mon = new THREE.Mesh(monGeo, screenMat);
      mon.position.set(mx, f.h + 0.34, f.z - f.d * 0.16);
      g.add(stand, mon);
    }
    return;
  }

  // Office desk with steel legs, computer monitor, keyboard & chair
  if (f.kind === 'desk') {
    const topGeo = new THREE.BoxGeometry(f.w, 0.08, f.d);
    const legGeo = new THREE.BoxGeometry(0.1, f.h - 0.08, f.d - 0.16);
    const monGeo = new THREE.BoxGeometry(0.62, 0.38, 0.05);
    const kbGeo = new THREE.BoxGeometry(0.42, 0.03, 0.16);
    const chairSeatGeo = new THREE.BoxGeometry(0.56, 0.1, 0.54);
    const chairBackGeo = new THREE.BoxGeometry(0.56, 0.62, 0.1);
    const chairLegGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.45, 8);
    toDispose.push(topGeo, legGeo, monGeo, kbGeo, chairSeatGeo, chairBackGeo, chairLegGeo);

    const top = new THREE.Mesh(topGeo, mat);
    top.position.set(f.x, f.h - 0.04, f.z);
    top.castShadow = true;
    top.receiveShadow = true;
    const legL = new THREE.Mesh(legGeo, metalMat);
    legL.position.set(f.x - f.w / 2 + 0.12, (f.h - 0.08) / 2, f.z);
    const legR = legL.clone();
    legR.position.x = f.x + f.w / 2 - 0.12;
    const mon = new THREE.Mesh(monGeo, screenMat);
    mon.position.set(f.x, f.h + 0.25, f.z - f.d * 0.24);
    const kb = new THREE.Mesh(kbGeo, metalMat);
    kb.position.set(f.x, f.h + 0.02, f.z + 0.08);
    const seat = new THREE.Mesh(chairSeatGeo, accentMat);
    seat.position.set(f.x, 0.48, f.z - f.d * 0.62);
    const back = new THREE.Mesh(chairBackGeo, accentMat);
    back.position.set(f.x, 0.82, f.z - f.d * 0.85);
    const cLeg = new THREE.Mesh(chairLegGeo, metalMat);
    cLeg.position.set(f.x, 0.22, f.z - f.d * 0.62);
    g.add(top, legL, legR, mon, kb, seat, back, cLeg);
    return;
  }

  // Upholstered sofa with backrest, armrests & legs
  if (f.kind === 'sofa') {
    const legGeo = new THREE.BoxGeometry(0.1, 0.14, 0.1);
    const seatGeo = new THREE.BoxGeometry(f.w, f.h * 0.44, f.d);
    const backGeo = new THREE.BoxGeometry(f.w * 0.26, f.h * 0.92, f.d);
    const armGeo = new THREE.BoxGeometry(f.w, f.h * 0.66, 0.22);
    const cushMat = new THREE.MeshStandardMaterial({ color: f.color || '#4c3f6e', roughness: 0.92 });
    toDispose.push(legGeo, seatGeo, backGeo, armGeo, cushMat);

    const seat = new THREE.Mesh(seatGeo, mat);
    seat.position.set(f.x, 0.12 + f.h * 0.22, f.z);
    seat.castShadow = true;
    seat.receiveShadow = true;
    const back = new THREE.Mesh(backGeo, cushMat);
    back.position.set(f.x - f.w * 0.37, 0.12 + f.h * 0.46, f.z);
    const arm1 = new THREE.Mesh(armGeo, cushMat);
    arm1.position.set(f.x, 0.12 + f.h * 0.33, f.z - f.d / 2 + 0.11);
    const arm2 = arm1.clone();
    arm2.position.z = f.z + f.d / 2 - 0.11;
    g.add(seat, back, arm1, arm2);
    return;
  }

  // Waiting bench with wooden seat slats & steel legs
  if (f.kind === 'bench') {
    const seatGeo = new THREE.BoxGeometry(f.w, 0.12, f.d);
    const backGeo = new THREE.BoxGeometry(f.w, 0.42, 0.1);
    const legGeo = new THREE.BoxGeometry(0.1, f.h - 0.08, f.d - 0.14);
    toDispose.push(seatGeo, backGeo, legGeo);
    const seat = new THREE.Mesh(seatGeo, mat);
    seat.position.set(f.x, f.h - 0.06, f.z);
    seat.castShadow = true;
    const back = new THREE.Mesh(backGeo, mat);
    back.position.set(f.x, f.h + 0.24, f.z - f.d / 2 + 0.08);
    const l1 = new THREE.Mesh(legGeo, metalMat);
    l1.position.set(f.x - f.w * 0.4, (f.h - 0.08) / 2, f.z);
    const l2 = l1.clone();
    l2.position.x = f.x + f.w * 0.4;
    g.add(seat, back, l1, l2);
    return;
  }

  // Conference / dining table with legs & subtle paper/laptop accents
  if (f.kind === 'table') {
    const topGeo = new THREE.BoxGeometry(f.w, 0.1, f.d);
    const legGeo = new THREE.BoxGeometry(0.12, f.h - 0.1, 0.12);
    const paperGeo = new THREE.BoxGeometry(0.32, 0.02, 0.24);
    const paperMat = new THREE.MeshStandardMaterial({ color: '#d6d3cd', roughness: 0.9 });
    toDispose.push(topGeo, legGeo, paperGeo, paperMat);
    const top = new THREE.Mesh(topGeo, mat);
    top.position.set(f.x, f.h - 0.05, f.z);
    top.castShadow = true;
    top.receiveShadow = true;
    g.add(top);
    [
      [-f.w / 2 + 0.16, -f.d / 2 + 0.16],
      [f.w / 2 - 0.16, -f.d / 2 + 0.16],
      [-f.w / 2 + 0.16, f.d / 2 - 0.16],
      [f.w / 2 - 0.16, f.d / 2 - 0.16],
    ].forEach(([ox, oz]) => {
      const leg = new THREE.Mesh(legGeo, metalMat);
      leg.position.set(f.x + ox, (f.h - 0.1) / 2, f.z + oz);
      g.add(leg);
    });
    const paper = new THREE.Mesh(paperGeo, paperMat);
    paper.position.set(f.x - 0.2, f.h + 0.015, f.z);
    g.add(paper);
    return;
  }

  // Architectural column (stone plinth + paneled shaft + crown capital)
  if (f.kind === 'pillar') {
    const baseGeo = new THREE.BoxGeometry(f.w + 0.22, 0.45, f.d + 0.22);
    const shaftGeo = new THREE.BoxGeometry(f.w, f.h - 0.85, f.d);
    const capGeo = new THREE.BoxGeometry(f.w + 0.2, 0.4, f.d + 0.2);
    toDispose.push(baseGeo, shaftGeo, capGeo);
    const base = new THREE.Mesh(baseGeo, woodMat);
    base.position.set(f.x, 0.225, f.z);
    const shaft = new THREE.Mesh(shaftGeo, mat);
    shaft.position.set(f.x, 0.45 + (f.h - 0.85) / 2, f.z);
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    const cap = new THREE.Mesh(capGeo, woodMat);
    cap.position.set(f.x, f.h - 0.2, f.z);
    g.add(base, shaft, cap);
    return;
  }

  // Stocked shelf / clothing rack with colorful boxes/merchandise
  if (f.kind === 'shelf' || f.kind === 'rack') {
    const frameGeo = new THREE.BoxGeometry(f.w, f.h, f.d);
    const shelfBoardGeo = new THREE.BoxGeometry(f.w - 0.08, 0.08, f.d - 0.08);
    const itemColors = ['#d97706', '#2563eb', '#16a34a', '#dc2626', '#7c3aed', '#0891b2'];
    toDispose.push(frameGeo, shelfBoardGeo);

    const backing = new THREE.Mesh(frameGeo, metalMat);
    backing.position.set(f.x, f.h / 2, f.z);
    backing.castShadow = true;
    backing.receiveShadow = true;
    g.add(backing);

    const levels = 3;
    for (let lv = 0; lv < levels; lv++) {
      const ly = 0.42 + lv * ((f.h - 0.65) / levels);
      const board = new THREE.Mesh(shelfBoardGeo, woodMat);
      board.position.set(f.x, ly, f.z);
      g.add(board);

      const boxGeo = new THREE.BoxGeometry(Math.min(0.42, f.w * 0.45), 0.34, Math.min(0.48, f.d * 0.25));
      toDispose.push(boxGeo);
      const count = f.d > f.w ? Math.max(2, Math.floor(f.d / 1.15)) : Math.max(2, Math.floor(f.w / 1.15));
      for (let i = 0; i < count; i++) {
        const iMat = new THREE.MeshStandardMaterial({
          color: itemColors[(i + lv * 2) % itemColors.length],
          roughness: 0.72,
        });
        toDispose.push(iMat);
        const item = new THREE.Mesh(boxGeo, iMat);
        if (f.d > f.w) {
          item.position.set(f.x, ly + 0.21, f.z - f.d / 2 + 0.55 + i * (f.d - 1.1) / Math.max(1, count - 1));
        } else {
          item.position.set(f.x - f.w / 2 + 0.55 + i * (f.w - 1.1) / Math.max(1, count - 1), ly + 0.21, f.z);
        }
        g.add(item);
      }
    }
    return;
  }

  // Cabinet / wardrobe with door panel seams & metallic handles
  if (f.kind === 'cabinet' || f.kind === 'wardrobe') {
    const bodyGeo = new THREE.BoxGeometry(f.w, f.h, f.d);
    const doorGeo = new THREE.BoxGeometry(f.w * 0.45, f.h - 0.16, 0.05);
    const handleGeo = new THREE.BoxGeometry(0.06, 0.26, 0.08);
    toDispose.push(bodyGeo, doorGeo, handleGeo);
    const body = new THREE.Mesh(bodyGeo, mat);
    body.position.set(f.x, f.h / 2, f.z);
    body.castShadow = true;
    body.receiveShadow = true;
    const d1 = new THREE.Mesh(doorGeo, woodMat);
    d1.position.set(f.x - f.w * 0.24, f.h / 2, f.z + f.d / 2 + 0.02);
    const d2 = d1.clone();
    d2.position.x = f.x + f.w * 0.24;
    const h1 = new THREE.Mesh(handleGeo, metalMat);
    h1.position.set(f.x - 0.12, f.h * 0.5, f.z + f.d / 2 + 0.06);
    const h2 = h1.clone();
    h2.position.x = f.x + 0.12;
    g.add(body, d1, d2, h1, h2);
    return;
  }

  if (f.kind === 'bars') {
    const barGeo = new THREE.CylinderGeometry(0.055, 0.055, f.h, 8);
    toDispose.push(barGeo);
    const count = Math.max(4, Math.floor(f.w / 0.55));
    for (let i = 0; i <= count; i++) {
      const bx = f.x - f.w / 2 + (i / count) * f.w;
      const bar = new THREE.Mesh(barGeo, mat);
      bar.position.set(bx, f.h / 2, f.z);
      g.add(bar);
    }
    const topGeo = new THREE.BoxGeometry(f.w, 0.14, 0.18);
    toDispose.push(topGeo);
    const topRail = new THREE.Mesh(topGeo, mat);
    topRail.position.set(f.x, f.h, f.z);
    g.add(topRail);
    return;
  }

  if (f.kind === 'vault') {
    const geo = new THREE.CylinderGeometry(f.w * 0.48, f.w * 0.48, f.d, 24);
    toDispose.push(geo);
    const m = new THREE.Mesh(geo, mat);
    m.rotation.x = Math.PI / 2;
    m.position.set(f.x, f.h * 0.52, f.z);
    g.add(m);
    const wheelGeo = new THREE.TorusGeometry(0.65, 0.08, 8, 18);
    toDispose.push(wheelGeo);
    const wheel = new THREE.Mesh(wheelGeo, accentMat);
    wheel.position.set(f.x, f.h * 0.52, f.z + f.d * 0.55);
    g.add(wheel);
    return;
  }

  if (f.kind === 'podium') {
    const geo = new THREE.CylinderGeometry(f.w * 0.48, f.w * 0.52, f.h, 24);
    toDispose.push(geo);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(f.x, f.h / 2, f.z);
    g.add(m);
    return;
  }

  if (f.kind === 'cross') {
    const g1 = new THREE.BoxGeometry(f.w * 0.28, f.h, f.d);
    const g2 = new THREE.BoxGeometry(f.w, f.h * 0.28, f.d);
    toDispose.push(g1, g2);
    const m1 = new THREE.Mesh(g1, mat);
    const m2 = new THREE.Mesh(g2, mat);
    m1.position.set(f.x, 2.2, f.z);
    m2.position.set(f.x, 2.2, f.z);
    g.add(m1, m2);
    return;
  }

  if (f.kind === 'plant') {
    const potGeo = new THREE.CylinderGeometry(0.32, 0.24, 0.52, 12);
    const soilGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.06, 10);
    const potMat = new THREE.MeshStandardMaterial({ color: '#8a5233', roughness: 0.88 });
    const soilMat = new THREE.MeshStandardMaterial({ color: '#2e2118', roughness: 0.96 });
    const leafGeo1 = new THREE.DodecahedronGeometry(0.42, 0);
    const leafGeo2 = new THREE.DodecahedronGeometry(0.32, 0);
    const leafMat1 = new THREE.MeshStandardMaterial({ color: '#2d6a4f', roughness: 0.86 });
    const leafMat2 = new THREE.MeshStandardMaterial({ color: '#40916c', roughness: 0.86 });
    toDispose.push(potGeo, soilGeo, potMat, soilMat, leafGeo1, leafGeo2, leafMat1, leafMat2);
    const pot = new THREE.Mesh(potGeo, potMat);
    pot.position.set(f.x, 0.26, f.z);
    pot.castShadow = true;
    const soil = new THREE.Mesh(soilGeo, soilMat);
    soil.position.set(f.x, 0.51, f.z);
    const l1 = new THREE.Mesh(leafGeo1, leafMat1);
    l1.position.set(f.x, 0.92, f.z);
    const l2 = new THREE.Mesh(leafGeo2, leafMat2);
    l2.position.set(f.x + 0.18, 1.18, f.z - 0.1);
    const l3 = new THREE.Mesh(leafGeo2, leafMat1);
    l3.position.set(f.x - 0.16, 1.08, f.z + 0.14);
    g.add(pot, soil, l1, l2, l3);
    return;
  }

  if (f.kind === 'bed') {
    const frameGeo = new THREE.BoxGeometry(f.w, f.h * 0.52, f.d);
    const headGeo = new THREE.BoxGeometry(f.w, f.h * 1.15, 0.16);
    const matGeo = new THREE.BoxGeometry(f.w - 0.14, f.h * 0.42, f.d - 0.14);
    const blanketGeo = new THREE.BoxGeometry(f.w - 0.12, f.h * 0.16, f.d * 0.62);
    const frameMat = new THREE.MeshStandardMaterial({ color: '#4a3123', roughness: 0.75 });
    const mattressMat = new THREE.MeshStandardMaterial({ color: '#b8c0c8', roughness: 0.9 });
    const pillowGeo = new THREE.BoxGeometry(f.w * 0.65, 0.18, 0.48);
    const pillowMat = new THREE.MeshStandardMaterial({ color: '#cfd6dc', roughness: 0.92 });
    toDispose.push(frameGeo, headGeo, matGeo, blanketGeo, frameMat, mattressMat, pillowGeo, pillowMat);
    const frame = new THREE.Mesh(frameGeo, frameMat);
    frame.position.set(f.x, f.h * 0.26, f.z);
    const headboard = new THREE.Mesh(headGeo, frameMat);
    headboard.position.set(f.x, f.h * 0.58, f.z - f.d / 2 + 0.08);
    const mattress = new THREE.Mesh(matGeo, mattressMat);
    mattress.position.set(f.x, f.h * 0.72, f.z);
    const blanket = new THREE.Mesh(blanketGeo, mat);
    blanket.position.set(f.x, f.h * 0.92, f.z + f.d * 0.16);
    const pillow = new THREE.Mesh(pillowGeo, pillowMat);
    pillow.position.set(f.x, f.h + 0.06, f.z - f.d * 0.32);
    g.add(frame, headboard, mattress, blanket, pillow);
    return;
  }

  // Generic box prop (monitor, crate, mirror, sink, toilet, shower, etc.)
  const geo = new THREE.BoxGeometry(f.w, f.h, f.d);
  toDispose.push(geo);
  const mesh = new THREE.Mesh(geo, f.kind === 'monitor' ? screenMat : mat);
  mesh.position.set(f.x, f.y ?? (f.kind === 'monitor' ? 2.15 : f.h / 2), f.z);
  mesh.castShadow = f.kind !== 'monitor';
  mesh.receiveShadow = true;
  g.add(mesh);
}

function addWallDecor(
  g: THREE.Group,
  W: number,
  D: number,
  H: number,
  style: ThemeStyle,
  anisotropy: number,
  metalMat: THREE.Material,
  woodMat: THREE.Material,
  toDispose: Array<{ dispose: () => void }>,
) {
  // Information stand / bulletin board on left wall
  const boardTex = createInfoBoardTexture(style.boardTitle, style.accent);
  const boardGeo = new THREE.BoxGeometry(0.1, 1.35, 2.3);
  const boardMat = new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.7 });
  toDispose.push(boardTex, boardGeo, boardMat);
  const board = new THREE.Mesh(boardGeo, boardMat);
  board.position.set(-W / 2 + 0.24, 2.15, D * 0.22);
  g.add(board);

  // Framed artwork / USG emblem on right wall
  const artTex1 = createPosterTexture('#242030', style.accent, 0);
  const artTex2 = createPosterTexture('#212633', style.accent, 1);
  const frameGeo = new THREE.BoxGeometry(0.08, 1.15, 1.65);
  const artMat1 = new THREE.MeshStandardMaterial({ map: artTex1, roughness: 0.6 });
  const artMat2 = new THREE.MeshStandardMaterial({ map: artTex2, roughness: 0.6 });
  toDispose.push(artTex1, artTex2, frameGeo, artMat1, artMat2);
  const art1 = new THREE.Mesh(frameGeo, artMat1);
  art1.position.set(W / 2 - 0.24, 2.2, D * 0.22);
  const art2 = new THREE.Mesh(frameGeo, artMat2);
  art2.position.set(W / 2 - 0.24, 2.2, -D * 0.22);
  g.add(art1, art2);

  // Corner potted decorative plants (non-blocking against entrance/back corners)
  const corners: Array<[number, number]> = [
    [-W / 2 + 1.1, D / 2 - 1.2],
    [W / 2 - 1.1, D / 2 - 1.2],
  ];
  const potGeo = new THREE.CylinderGeometry(0.3, 0.22, 0.5, 10);
  const potMat = new THREE.MeshStandardMaterial({ color: '#7d4c30', roughness: 0.88 });
  const leafGeo = new THREE.DodecahedronGeometry(0.42, 0);
  const leafMat = new THREE.MeshStandardMaterial({ color: '#2d6a4f', roughness: 0.86 });
  toDispose.push(potGeo, potMat, leafGeo, leafMat);
  for (const [cx, cz] of corners) {
    const pot = new THREE.Mesh(potGeo, potMat);
    pot.position.set(cx, 0.25, cz);
    const leaf = new THREE.Mesh(leafGeo, leafMat);
    leaf.position.set(cx, 0.9, cz);
    g.add(pot, leaf);
  }

  // Stylized metal waste bins next to exit door
  const binGeo = new THREE.CylinderGeometry(0.22, 0.18, 0.56, 10);
  toDispose.push(binGeo);
  const bin = new THREE.Mesh(binGeo, metalMat);
  bin.position.set(1.8, 0.28, D / 2 - 0.72);
  g.add(bin);

  // Subtle decorative ceiling wood beams for warmth
  if (style.hasWoodTrim) {
    const beamGeo = new THREE.BoxGeometry(W - 0.6, 0.18, 0.32);
    toDispose.push(beamGeo);
    for (const bz of [-D * 0.28, 0, D * 0.28]) {
      const beam = new THREE.Mesh(beamGeo, woodMat);
      beam.position.set(0, H - 0.09, bz);
      g.add(beam);
    }
  }
  void anisotropy;
}

export function createInteriorStreamer(scene: THREE.Scene, maxAnisotropy = 4): InteriorStreamer {
  let current: ActiveInteriorState | null = null;

  const unload = () => {
    if (!current) return;
    scene.remove(current.group);
    current.dispose();
    current = null;
  };

  const load = (interiorId: string): ActiveInteriorState | null => {
    if (current?.id === interiorId) return current;
    unload();

    const b = BUILDING_DOORS.find((d) => d.id === interiorId);
    const layout = INTERIOR_LAYOUTS[interiorId];
    if (!b || !layout) return null;

    const style = THEME_STYLES[b.theme];
    const g = new THREE.Group();
    g.position.set(b.interiorOriginX, 0, b.interiorOriginZ);
    scene.add(g);

    const colliders: CollisionShape[] = [];
    const toDispose: Array<{ dispose: () => void }> = [];

    const W = b.interiorW;
    const D = b.interiorD;
    const H = b.interiorH;
    const t = 0.38;

    // Procedural architectural textures
    const floorTex = createInteriorTileTexture(style.floorBase, style.floorGrout, maxAnisotropy, Math.round(W / 3), Math.round(D / 3), style.floorChecker);
    const wallTex =
      style.wallKind === 'wood'
        ? createWoodPanelTexture(style.wallUpper, style.wallTrim, maxAnisotropy, 4, 1)
        : style.wallKind === 'concrete'
          ? createConcreteWallTexture(style.wallUpper, style.wallLower, style.wallTrim, maxAnisotropy, 4, 1)
          : createPlasterWallTexture(style.wallUpper, style.wallLower, style.wallTrim, maxAnisotropy, 4, 1);
    const woodTex = createWoodPanelTexture(style.desk, '#2b1b12', maxAnisotropy, 2, 1);

    const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.88, metalness: 0.04 });
    const partWallMat = new THREE.MeshStandardMaterial({ color: style.wallLower, roughness: 0.84, metalness: 0.05 });
    const ceilMat = new THREE.MeshStandardMaterial({ color: style.ceiling, roughness: 0.94, metalness: 0.02 });
    const accentMat = new THREE.MeshStandardMaterial({
      color: style.accent,
      roughness: 0.45,
      metalness: 0.25,
      emissive: style.accent,
      emissiveIntensity: 0.12,
    });
    const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.68, metalness: 0.08 });
    const metalMat = new THREE.MeshStandardMaterial({ color: style.metal, roughness: 0.38, metalness: 0.72 });
    const screenMat = new THREE.MeshStandardMaterial({
      color: '#1e293b',
      roughness: 0.25,
      metalness: 0.5,
      emissive: '#38bdf8',
      emissiveIntensity: 0.32,
    });
    const glassMat = new THREE.MeshStandardMaterial({
      color: '#93c5fd',
      transparent: true,
      opacity: 0.26,
      roughness: 0.12,
      metalness: 0.45,
    });
    toDispose.push(floorTex, wallTex, woodTex, wallMat, partWallMat, ceilMat, accentMat, woodMat, metalMat, screenMat, glassMat);

    // Base floor & ceiling
    if (layout.hasFloor) {
      const floorGeo = new THREE.BoxGeometry(W, 0.2, D);
      const baseFloorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.74, metalness: 0.08 });
      toDispose.push(floorGeo, baseFloorMat);
      const floor = new THREE.Mesh(floorGeo, baseFloorMat);
      floor.position.y = -0.1;
      floor.receiveShadow = true;
      g.add(floor);
    }

    // Individual room floor zones with toned-down textured tiles (no blazing white!)
    for (const room of layout.rooms) {
      const rw = Math.max(0.5, room.maxX - room.minX);
      const rd = Math.max(0.5, room.maxZ - room.minZ);
      const rTex = createInteriorTileTexture(room.floorColor || style.floorBase, style.floorGrout, maxAnisotropy, Math.max(2, Math.round(rw / 2.6)), Math.max(2, Math.round(rd / 2.6)));
      const rGeo = new THREE.PlaneGeometry(rw - 0.12, rd - 0.12);
      const rMat = new THREE.MeshStandardMaterial({
        map: rTex,
        color: '#c9c6c2', // subtle darkening multiplier keeps rooms cozy & never blown out!
        roughness: 0.76,
        metalness: 0.06,
      });
      toDispose.push(rTex, rGeo, rMat);
      const rMesh = new THREE.Mesh(rGeo, rMat);
      rMesh.rotation.x = -Math.PI / 2;
      rMesh.position.set((room.minX + room.maxX) / 2, 0.008, (room.minZ + room.maxZ) / 2);
      rMesh.receiveShadow = true;
      g.add(rMesh);
    }

    if (layout.hasCeiling) {
      const ceilGeo = new THREE.BoxGeometry(W, 0.2, D);
      toDispose.push(ceilGeo);
      const ceil = new THREE.Mesh(ceilGeo, ceilMat);
      ceil.position.y = H + 0.1;
      g.add(ceil);
    }

    // Soft, natural indoor lighting rig (physically-based decay=2, warm/cool contrast, NO overexposure!)
    const mainLight = new THREE.PointLight(style.lightMain, style.lightIntensity, W * 2.0, 2);
    mainLight.position.set(0, H - 0.75, D * 0.24);
    const backLight = new THREE.PointLight(style.lightFill, style.lightIntensity * 0.75, W * 1.9, 2);
    backLight.position.set(0, H - 0.75, -D * 0.28);
    const accentGlow = new THREE.PointLight(style.accent, 4.5, 10, 2);
    accentGlow.position.set(0, 2.6, 2.0);
    g.add(mainLight, backLight, accentGlow);

    // Recessed architectural ceiling light fixtures (matte soft diffuser, NOT blinding white!)
    const frameGeo = new THREE.BoxGeometry(W * 0.34, 0.12, 0.92);
    const diffGeo = new THREE.BoxGeometry(W * 0.3, 0.06, 0.76);
    const diffMat = new THREE.MeshStandardMaterial({
      color: '#e8dec8',
      emissive: style.lightMain,
      emissiveIntensity: 0.75,
      roughness: 0.6,
    });
    toDispose.push(frameGeo, diffGeo, diffMat);
    [D * 0.24, -D * 0.28].forEach((lz) => {
      const lFrame = new THREE.Mesh(frameGeo, metalMat);
      lFrame.position.set(0, H - 0.06, lz);
      const lDiff = new THREE.Mesh(diffGeo, diffMat);
      lDiff.position.set(0, H - 0.12, lz);
      g.add(lFrame, lDiff);
    });

    // 4 Perimeter Walls + colliders
    const backGeo = new THREE.BoxGeometry(W, H, t);
    const sideGeo = new THREE.BoxGeometry(t, H, D);
    toDispose.push(backGeo, sideGeo);
    const backW = new THREE.Mesh(backGeo, wallMat);
    backW.position.set(0, H / 2, -D / 2);
    backW.receiveShadow = true;
    const frontW = new THREE.Mesh(backGeo, wallMat);
    frontW.position.set(0, H / 2, D / 2);
    frontW.receiveShadow = true;
    const leftW = new THREE.Mesh(sideGeo, wallMat);
    leftW.position.set(-W / 2, H / 2, 0);
    leftW.receiveShadow = true;
    const rightW = new THREE.Mesh(sideGeo, wallMat);
    rightW.position.set(W / 2, H / 2, 0);
    rightW.receiveShadow = true;
    g.add(backW, frontW, leftW, rightW);

    colliders.push(
      { id: `${b.id}_w_n`, kind: 'box', tag: 'wall', buildingId: b.buildingId, cx: b.interiorOriginX, cz: b.interiorOriginZ - D / 2, w: W, d: t + 0.15, minY: 0, maxY: H },
      { id: `${b.id}_w_s`, kind: 'box', tag: 'wall', buildingId: b.buildingId, cx: b.interiorOriginX, cz: b.interiorOriginZ + D / 2, w: W, d: t + 0.15, minY: 0, maxY: H },
      { id: `${b.id}_w_w`, kind: 'box', tag: 'wall', buildingId: b.buildingId, cx: b.interiorOriginX - W / 2, cz: b.interiorOriginZ, w: t + 0.15, d: D, minY: 0, maxY: H },
      { id: `${b.id}_w_e`, kind: 'box', tag: 'wall', buildingId: b.buildingId, cx: b.interiorOriginX + W / 2, cz: b.interiorOriginZ, w: t + 0.15, d: D, minY: 0, maxY: H },
    );

    // Subtle interior framed windows (dusk ambient tint, never blazing white)
    const winSkyMat = new THREE.MeshStandardMaterial({
      color: style.windowColor,
      emissive: style.windowColor,
      emissiveIntensity: 0.4,
      roughness: 0.2,
    });
    const winFrameMat = new THREE.MeshStandardMaterial({ color: '#1f2330', roughness: 0.45, metalness: 0.6 });
    toDispose.push(winSkyMat, winFrameMat);
    for (const win of layout.windows) {
      const isNS = win.side === 'north' || win.side === 'south';
      const wg = new THREE.BoxGeometry(isNS ? win.width : 0.08, win.height, isNS ? 0.08 : win.width);
      const fg = new THREE.BoxGeometry(isNS ? win.width + 0.18 : 0.14, win.height + 0.18, isNS ? 0.14 : win.width + 0.18);
      toDispose.push(wg, fg);
      const wf = new THREE.Mesh(fg, winFrameMat);
      const wm = new THREE.Mesh(wg, winSkyMat);
      const y = win.sillY + win.height / 2;
      if (win.side === 'west') {
        wf.position.set(-W / 2 + 0.21, y, win.offset);
        wm.position.set(-W / 2 + 0.24, y, win.offset);
      } else if (win.side === 'east') {
        wf.position.set(W / 2 - 0.21, y, win.offset);
        wm.position.set(W / 2 - 0.24, y, win.offset);
      } else if (win.side === 'north') {
        wf.position.set(win.offset, y, -D / 2 + 0.21);
        wm.position.set(win.offset, y, -D / 2 + 0.24);
      } else {
        wf.position.set(win.offset, y, D / 2 - 0.21);
        wm.position.set(win.offset, y, D / 2 - 0.24);
      }
      g.add(wf, wm);
    }

    // Internal partition walls with wood/metal cap trim & exact colliders
    for (const wSeg of layout.walls) {
      const wh = wSeg.h ?? H;
      const geo = new THREE.BoxGeometry(wSeg.w, wh, wSeg.d);
      toDispose.push(geo);
      const mesh = new THREE.Mesh(geo, wSeg.isGlass ? glassMat : partWallMat);
      mesh.position.set(wSeg.cx, wh / 2, wSeg.cz);
      mesh.castShadow = !wSeg.isGlass;
      mesh.receiveShadow = true;
      g.add(mesh);

      if (!wSeg.isGlass) {
        const capGeo = new THREE.BoxGeometry(wSeg.w + 0.04, 0.12, wSeg.d + 0.06);
        toDispose.push(capGeo);
        const cap = new THREE.Mesh(capGeo, woodMat);
        cap.position.set(wSeg.cx, 1.05, wSeg.cz);
        g.add(cap);
      }

      if (!wSeg.passThrough) {
        colliders.push({
          id: wSeg.id,
          kind: 'box',
          tag: 'wall',
          buildingId: b.buildingId,
          cx: b.interiorOriginX + wSeg.cx,
          cz: b.interiorOriginZ + wSeg.cz,
          w: wSeg.w,
          d: wSeg.d,
          minY: 0,
          maxY: wh,
        });
      }
    }

    // Header sign mounted cleanly high inside entrance hall (above doorway or back-wall center with zero partition overlap)
    const headerTex = createSignTexture(b.name.slice(0, 26), '#171522', '#f8fafc', style.accent, false);
    const headerGeo = new THREE.PlaneGeometry(Math.min(6.4, W * 0.42), 1.2);
    const headerMat = new THREE.MeshBasicMaterial({ map: headerTex });
    toDispose.push(headerTex, headerGeo, headerMat);
    const header = new THREE.Mesh(headerGeo, headerMat);
    header.position.set(0, H - 0.85, D / 2 - 0.24);
    header.rotation.y = Math.PI;
    g.add(header);

    // Exit door frame & subtle glowing exit marker on south wall (+D/2)
    const dfGeo = new THREE.BoxGeometry(2.0, 2.6, 0.24);
    const dlGeo = new THREE.BoxGeometry(1.55, 2.35, 0.12);
    const ringGeo = new THREE.RingGeometry(0.68, 0.92, 24);
    const ringMat = new THREE.MeshBasicMaterial({ color: style.accent, side: THREE.DoubleSide, transparent: true, opacity: 0.72 });
    toDispose.push(dfGeo, dlGeo, ringGeo, ringMat);
    const doorFrame = new THREE.Mesh(dfGeo, accentMat);
    doorFrame.position.set(0, 1.3, D / 2 - 0.21);
    const doorLeaf = new THREE.Mesh(dlGeo, woodMat);
    doorLeaf.position.set(0, 1.18, D / 2 - 0.28);
    const exitRing = new THREE.Mesh(ringGeo, ringMat);
    exitRing.rotation.x = -Math.PI / 2;
    exitRing.position.set(0, 0.04, D / 2 - 1.15);
    g.add(doorFrame, doorLeaf, exitRing);

    // Action station ring
    if (layout.actionStation) {
      const aGeo = new THREE.RingGeometry(0.62, 0.86, 24);
      const aMat = new THREE.MeshBasicMaterial({ color: '#f5c542', side: THREE.DoubleSide, transparent: true, opacity: 0.62 });
      toDispose.push(aGeo, aMat);
      const aRing = new THREE.Mesh(aGeo, aMat);
      aRing.rotation.x = -Math.PI / 2;
      aRing.position.set(layout.actionStation.x, 0.035, layout.actionStation.z);
      g.add(aRing);
    }

    // All composite theme-specific furniture + exact colliders
    for (const f of layout.furniture) {
      addFurnitureVisual(g, f, accentMat, woodMat, metalMat, screenMat, glassMat, toDispose);
      if (f.solid) {
        colliders.push({
          id: f.id,
          kind: 'box',
          tag: 'furniture',
          buildingId: b.buildingId,
          cx: b.interiorOriginX + f.x,
          cz: b.interiorOriginZ + f.z,
          w: f.w,
          d: f.d,
          minY: 0,
          maxY: f.h,
        });
      }
    }

    // Rich wall decor, bulletin boards, framed USG art, corner plants, bins & ceiling beams
    addWallDecor(g, W, D, H, style, maxAnisotropy, metalMat, woodMat, toDispose);

    // Stream anchored NPCs strictly inside THIS building!
    const buildingNpcs = FIXED_NPCS.filter((n) => n.interiorId === interiorId);
    for (const npc of buildingNpcs) {
      const rig = buildCharacterModel(npc.appearance);
      rig.group.position.set(npc.localX, 0.02, npc.localZ);
      rig.group.rotation.y = npc.rotY;

      const npcRingGeo = new THREE.RingGeometry(0.75, 0.98, 20);
      const npcRingMat = new THREE.MeshBasicMaterial({
        color: npc.accentColor,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.72,
      });
      toDispose.push(npcRingGeo, npcRingMat);
      const ring = new THREE.Mesh(npcRingGeo, npcRingMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.03;
      rig.group.add(ring);

      const label = createNameplateSprite(`${npc.name} · ${npc.title}`, npc.accentColor);
      label.position.set(0, 2.45, 0);
      rig.group.add(label);
      g.add(rig.group);

      colliders.push({
        id: `col_npc_${npc.id}`,
        kind: 'cylinder',
        tag: 'decorative',
        buildingId: b.buildingId,
        cx: b.interiorOriginX + npc.localX,
        cz: b.interiorOriginZ + npc.localZ,
        radius: 0.42,
        minY: 0,
        maxY: 1.9,
      });
    }

    current = {
      id: interiorId,
      door: b,
      group: g,
      colliders,
      dispose: () => {
        for (const item of toDispose) {
          item.dispose();
        }
      },
    };
    return current;
  };

  return {
    getCurrent: () => current,
    load,
    unload,
    getColliders: () => (current ? current.colliders : []),
  };
}
