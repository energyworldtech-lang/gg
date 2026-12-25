import * as THREE from 'three';
import {
  POINTS_OF_INTEREST,
  VEHICLE_CATALOG,
  WORLD_HALF_SIZE,
} from '../shared/worldData';
import {
  BUILDING_DOORS,
  BuildingDoorDef,
  DESTRUCTIBLE_PROPS,
  DestructiblePropDef,
  FIXED_CAMERA_SPOTS,
  SIGNAL_INTERSECTIONS,
} from '../shared/trafficAndNav';
import { CollisionShape } from '../shared/types';
import { EXTERIOR_BUILDINGS, EXTERIOR_COMPOUND_COLLIDERS } from '../shared/worldLayout';
import {
  buildBollardModel,
  buildBusStop,
  buildCameraSpotPadModel,
  buildDoorRig,
  buildRoadSignMesh,
  buildStreetLamp,
  buildTrafficLightRig,
  buildTreeModel,
  buildVehicleModel,
  DoorRig,
  TrafficLightRig,
} from './models';
import { createInteriorStreamer, InteriorStreamer } from './interiorBuilder';
import {
  createAsphaltTexture,
  createBrickTexture,
  createFacadeTexture,
  createSidewalkTexture,
  createSignTexture,
} from './textures';

export interface ColliderBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface DestructiblePropInstance {
  def: DestructiblePropDef;
  pivot: THREE.Group;
  knocked: boolean;
  fallProgress: number; // 0 = upright, 1 = on ground
  fallDirX: number;
  fallDirZ: number;
  hitCooldown: number;
}

export interface TrafficLightInstance {
  intersectionId: string;
  offsetSec: number;
  axis: 'ns' | 'ew';
  rig: TrafficLightRig;
}

export interface DoorInstance {
  def: BuildingDoorDef;
  rig: DoorRig;
  openProgress: number; // 0 closed -> 1 open
  targetOpen: number;
}

export interface CityBuildResult {
  exteriorGroup: THREE.Group;
  cameraSpotPads: Map<string, THREE.Group>;
  colliders: CollisionShape[];
  lampBulbs: THREE.MeshBasicMaterial[];
  beaconMeshes: Array<{ id: string; mesh: THREE.Mesh; ring: THREE.Mesh; baseY: number }>;
  destructibleProps: DestructiblePropInstance[];
  trafficLights: TrafficLightInstance[];
  doors: DoorInstance[];
  interiorStreamer: InteriorStreamer;
  waterMesh: THREE.Mesh;
  disposables: Array<() => void>;
}

export function buildGre4kaCity(scene: THREE.Scene, maxAnisotropy: number): CityBuildResult {
  const exteriorGroup = new THREE.Group();
  exteriorGroup.name = 'gre4ka_exterior_city';
  scene.add(exteriorGroup);
  const cameraSpotPads = new Map<string, THREE.Group>();
  const colliders: CollisionShape[] = [...EXTERIOR_COMPOUND_COLLIDERS];
  const lampBulbs: THREE.MeshBasicMaterial[] = [];
  const beaconMeshes: Array<{ id: string; mesh: THREE.Mesh; ring: THREE.Mesh; baseY: number }> = [];
  const destructibleProps: DestructiblePropInstance[] = [];
  const trafficLights: TrafficLightInstance[] = [];
  const doors: DoorInstance[] = [];
  const disposables: Array<() => void> = [];

  // Extended natural ground plane
  const outerGround = new THREE.Mesh(
    new THREE.PlaneGeometry(WORLD_HALF_SIZE * 5, WORLD_HALF_SIZE * 5),
    new THREE.MeshStandardMaterial({ color: '#3b4a3e', roughness: 0.96, metalness: 0 }),
  );
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.14;
  outerGround.receiveShadow = true;
  exteriorGroup.add(outerGround);

  // Urban asphalt slab
  const asphaltTex = createAsphaltTexture(maxAnisotropy, 18, 18);
  const cityFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(WORLD_HALF_SIZE * 2, WORLD_HALF_SIZE * 2),
    new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.88, metalness: 0.05 }),
  );
  cityFloor.rotation.x = -Math.PI / 2;
  cityFloor.position.y = -0.02;
  cityFloor.receiveShadow = true;
  exteriorGroup.add(cityFloor);

  // Shared procedural materials
  const sidewalkTex = createSidewalkTexture(maxAnisotropy, 6, 6);
  const sidewalkMat = new THREE.MeshStandardMaterial({
    map: sidewalkTex,
    roughness: 0.85,
    metalness: 0.04,
  });
  const roofMat = new THREE.MeshStandardMaterial({ color: '#2b2836', roughness: 0.9 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#3c374b', roughness: 0.72, metalness: 0.15 });
  const brickTex = createBrickTexture(maxAnisotropy, 3, 2);
  const brickMat = new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.9, metalness: 0.02 });
  const whiteFacade = new THREE.MeshStandardMaterial({
    map: createFacadeTexture('#d9dfe8', '#94a3b8', '#fde68a', 6, 6, maxAnisotropy),
    roughness: 0.65,
    metalness: 0.08,
  });
  const purpleFacade = new THREE.MeshStandardMaterial({
    map: createFacadeTexture('#6a5d7b', '#443a54', '#ffb76b', 4, 5, maxAnisotropy),
    roughness: 0.72,
    metalness: 0.06,
  });
  const warmFacade = new THREE.MeshStandardMaterial({
    map: createFacadeTexture('#9b7f7c', '#6e5756', '#ffc680', 4, 4, maxAnisotropy),
    roughness: 0.76,
    metalness: 0.04,
  });
  const glassTowerMat = new THREE.MeshStandardMaterial({
    map: createFacadeTexture('#3e4d6c', '#29334d', '#fcd34d', 6, 10, maxAnisotropy),
    roughness: 0.35,
    metalness: 0.55,
  });
  const beigeClassicMat = new THREE.MeshStandardMaterial({
    map: createFacadeTexture('#cbbda8', '#968772', '#ffe0a3', 5, 3, maxAnisotropy),
    roughness: 0.78,
  });

  const facadeMats = {
    white: whiteFacade,
    purple: purpleFacade,
    warm: warmFacade,
    glass: glassTowerMat,
    beige: beigeClassicMat,
    brick: brickMat,
  };

  // Grid of raised city blocks (top surface y = 0.14 matches ELEVATION_SURFACES!)
  const blockCenters = [-90, -30, 30, 90];
  const blockSize = 46;
  const blockGeo = new THREE.BoxGeometry(blockSize, 0.18, blockSize);
  for (const bx of blockCenters) {
    for (const bz of blockCenters) {
      const slab = new THREE.Mesh(blockGeo, sidewalkMat);
      slab.position.set(bx, 0.05, bz);
      slab.receiveShadow = true;
      exteriorGroup.add(slab);
    }
  }

  // Road markings & crosswalks
  const lineMat = new THREE.MeshBasicMaterial({
    color: '#e5e0ee',
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const roadCoords = [-120, -60, 0, 60, 120];
  const dashGeoZ = new THREE.PlaneGeometry(0.28, 3.6);
  const dashGeoX = new THREE.PlaneGeometry(3.6, 0.28);
  const stripeGeoZ = new THREE.PlaneGeometry(0.55, 2.8);
  const stripeGeoX = new THREE.PlaneGeometry(2.8, 0.55);

  const yellowLineMat = new THREE.MeshBasicMaterial({
    color: '#facc15',
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const stopLineGeoZ = new THREE.PlaneGeometry(5.2, 0.55);
  const stopLineGeoX = new THREE.PlaneGeometry(0.55, 5.2);
  const doubleLineGeoZ = new THREE.PlaneGeometry(0.18, 38);
  const doubleLineGeoX = new THREE.PlaneGeometry(38, 0.18);

  // Double solid yellow centerlines along main boulevards (x=0, z=0) between intersections
  for (const segCenter of [-90, -30, 30, 90]) {
    [-0.22, 0.22].forEach((off) => {
      const dz = new THREE.Mesh(doubleLineGeoZ, yellowLineMat);
      dz.rotation.x = -Math.PI / 2;
      dz.position.set(off, 0.006, segCenter);
      exteriorGroup.add(dz);

      const dx = new THREE.Mesh(doubleLineGeoX, yellowLineMat);
      dx.rotation.x = -Math.PI / 2;
      dx.position.set(segCenter, 0.006, off);
      exteriorGroup.add(dx);
    });
  }

  for (const rc of roadCoords) {
    for (let pos = -150; pos <= 150; pos += 10) {
      if (roadCoords.some((ic) => Math.abs(pos - ic) < 7)) continue;
      if (rc !== 0) {
        const mz = new THREE.Mesh(dashGeoZ, lineMat);
        mz.rotation.x = -Math.PI / 2;
        mz.position.set(rc, 0.005, pos);
        exteriorGroup.add(mz);

        const mx = new THREE.Mesh(dashGeoX, lineMat);
        mx.rotation.x = -Math.PI / 2;
        mx.position.set(pos, 0.005, rc);
        exteriorGroup.add(mx);
      }
    }
  }

  // Zebra crosswalks + stop lines + directional arrows at all 9 central intersections
  const arrowGeo = new THREE.PlaneGeometry(0.45, 2.2);
  const arrowHeadGeo = new THREE.ConeGeometry(0.55, 0.9, 3);
  for (const rx of [-60, 0, 60]) {
    for (const rz of [-60, 0, 60]) {
      for (let s = -4.5; s <= 4.5; s += 1.5) {
        const c1 = new THREE.Mesh(stripeGeoZ, lineMat);
        c1.rotation.x = -Math.PI / 2;
        c1.position.set(rx + s, 0.006, rz + 7.5);
        exteriorGroup.add(c1);
        const c2 = new THREE.Mesh(stripeGeoZ, lineMat);
        c2.rotation.x = -Math.PI / 2;
        c2.position.set(rx + s, 0.006, rz - 7.5);
        exteriorGroup.add(c2);
        const c3 = new THREE.Mesh(stripeGeoX, lineMat);
        c3.rotation.x = -Math.PI / 2;
        c3.position.set(rx + 7.5, 0.006, rz + s);
        exteriorGroup.add(c3);
        const c4 = new THREE.Mesh(stripeGeoX, lineMat);
        c4.rotation.x = -Math.PI / 2;
        c4.position.set(rx - 7.5, 0.006, rz + s);
        exteriorGroup.add(c4);
      }
      const stS = new THREE.Mesh(stopLineGeoZ, lineMat);
      stS.rotation.x = -Math.PI / 2;
      stS.position.set(rx + 2.8, 0.007, rz + 10.2);
      exteriorGroup.add(stS);
      const stN = new THREE.Mesh(stopLineGeoZ, lineMat);
      stN.rotation.x = -Math.PI / 2;
      stN.position.set(rx - 2.8, 0.007, rz - 10.2);
      exteriorGroup.add(stN);
      const stE = new THREE.Mesh(stopLineGeoX, lineMat);
      stE.rotation.x = -Math.PI / 2;
      stE.position.set(rx + 10.2, 0.007, rz - 2.8);
      exteriorGroup.add(stE);
      const stW = new THREE.Mesh(stopLineGeoX, lineMat);
      stW.rotation.x = -Math.PI / 2;
      stW.position.set(rx - 10.2, 0.007, rz + 2.8);
      exteriorGroup.add(stW);

      if (rx === 0 || rz === 0) {
        const stem = new THREE.Mesh(arrowGeo, lineMat);
        stem.rotation.x = -Math.PI / 2;
        stem.position.set(rx + 2.8, 0.007, rz + 15.2);
        const head = new THREE.Mesh(arrowHeadGeo, lineMat);
        head.rotation.x = -Math.PI / 2;
        head.position.set(rx + 2.8, 0.008, rz + 13.8);
        exteriorGroup.add(stem, head);
      }
    }
  }

  // Parking bay markings near Bank & Dealership
  const parkLineGeo = new THREE.PlaneGeometry(0.16, 4.4);
  for (let i = 0; i < 4; i++) {
    const p1 = new THREE.Mesh(parkLineGeo, lineMat);
    p1.rotation.x = -Math.PI / 2;
    p1.position.set(16 + i * 2.8, 0.007, -14.2);
    exteriorGroup.add(p1);
    const p2 = new THREE.Mesh(parkLineGeo, lineMat);
    p2.rotation.x = -Math.PI / 2;
    p2.position.set(82 + i * 3.1, 0.007, -5.2);
    exteriorGroup.add(p2);
  }

  // Bus-stop yellow zig-zag bay at (5.4, 42)
  const busBay = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 12.0),
    new THREE.MeshBasicMaterial({ color: '#facc15', wireframe: true }),
  );
  busBay.rotation.x = -Math.PI / 2;
  busBay.position.set(5.4, 0.007, 42);
  exteriorGroup.add(busBay);

  // Synchronized Traffic Lights at all 9 SIGNAL_INTERSECTIONS (exact pole colliders in worldLayout.ts!)
  for (const sig of SIGNAL_INTERSECTIONS) {
    const tlNS1 = buildTrafficLightRig();
    tlNS1.group.position.set(sig.x + 6.8, 0.12, sig.z + 9.2);
    tlNS1.group.rotation.y = Math.PI;
    exteriorGroup.add(tlNS1.group);
    trafficLights.push({ intersectionId: sig.id, offsetSec: sig.offsetSec, axis: 'ns', rig: tlNS1 });

    const tlNS2 = buildTrafficLightRig();
    tlNS2.group.position.set(sig.x - 6.8, 0.12, sig.z - 9.2);
    tlNS2.group.rotation.y = 0;
    exteriorGroup.add(tlNS2.group);
    trafficLights.push({ intersectionId: sig.id, offsetSec: sig.offsetSec, axis: 'ns', rig: tlNS2 });

    const tlEW1 = buildTrafficLightRig();
    tlEW1.group.position.set(sig.x + 9.2, 0.12, sig.z - 6.8);
    tlEW1.group.rotation.y = -Math.PI / 2;
    exteriorGroup.add(tlEW1.group);
    trafficLights.push({ intersectionId: sig.id, offsetSec: sig.offsetSec, axis: 'ew', rig: tlEW1 });

    const tlEW2 = buildTrafficLightRig();
    tlEW2.group.position.set(sig.x - 9.2, 0.12, sig.z + 6.8);
    tlEW2.group.rotation.y = Math.PI / 2;
    exteriorGroup.add(tlEW2.group);
    trafficLights.push({ intersectionId: sig.id, offsetSec: sig.offsetSec, axis: 'ew', rig: tlEW2 });
  }

  // --- ALL 22 BUILDINGS (Single Source of Truth from EXTERIOR_BUILDINGS!) ---
  for (const b of EXTERIOR_BUILDINGS) {
    const g = new THREE.Group();
    g.position.set(b.x, 0.14, b.z);

    const body = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), facadeMats[b.facade]);
    body.position.y = b.h / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    const base = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.5, 0.85, b.d + 0.5), trimMat);
    base.position.y = 0.42;
    g.add(base);

    const parapet = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.4, 0.65, b.d + 0.4), roofMat);
    parapet.position.y = b.h + 0.3;
    g.add(parapet);

    const ac = new THREE.Mesh(
      new THREE.BoxGeometry(Math.min(2.6, b.w * 0.25), 0.9, Math.min(2.2, b.d * 0.25)),
      trimMat,
    );
    ac.position.set(b.w * 0.18, b.h + 1.0, -b.d * 0.16);
    g.add(ac);

    if (b.sign) {
      const signTex = createSignTexture(b.sign.text, b.sign.bg, b.sign.fg, b.sign.border, b.sign.glow);
      const signMat = new THREE.MeshBasicMaterial({ map: signTex });
      const signW = Math.min(b.w * 0.8, 11);
      const signH = signW * 0.28;
      const signMesh = new THREE.Mesh(new THREE.PlaneGeometry(signW, signH), signMat);
      if (b.sign.side === 'left') {
        signMesh.rotation.y = -Math.PI / 2;
        signMesh.position.set(-b.w / 2 - 0.14, Math.min(b.h - 1.8, 7.2), 0);
      } else if (b.sign.side === 'right') {
        signMesh.rotation.y = Math.PI / 2;
        signMesh.position.set(b.w / 2 + 0.14, Math.min(b.h - 1.8, 7.2), 0);
      } else if (b.sign.side === 'back') {
        signMesh.rotation.y = Math.PI;
        signMesh.position.set(0, Math.min(b.h - 1.8, 7.2), -b.d / 2 - 0.14);
      } else {
        signMesh.position.set(0, Math.min(b.h - 1.8, 7.2), b.d / 2 + 0.14);
      }
      g.add(signMesh);
    }

    if (b.id === 'bld_dealership') {
      const neonStrip = new THREE.Mesh(
        new THREE.BoxGeometry(26.4, 0.3, 0.3),
        new THREE.MeshBasicMaterial({ color: '#ff5ea8' }),
      );
      neonStrip.position.set(0, 9.2, 9.2);
      g.add(neonStrip);
    }

    exteriorGroup.add(g);
  }

  // Decorative plaza fountain (compound cylinder collider in worldLayout.ts)
  const plazaSlab = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.8, 0.32, 20), sidewalkMat);
  plazaSlab.position.set(-14, 0.14, 14);
  plazaSlab.receiveShadow = true;
  exteriorGroup.add(plazaSlab);
  const fountainWater = new THREE.Mesh(
    new THREE.CylinderGeometry(4.4, 4.4, 0.42, 20),
    new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.15, metalness: 0.6 }),
  );
  fountainWater.position.set(-14, 0.32, 14);
  exteriorGroup.add(fountainWater);

  // Bus Stop (compound colliders for back glass, posts & bench in worldLayout.ts)
  const busStop = buildBusStop();
  busStop.position.set(11, 0.12, 42);
  busStop.rotation.y = -Math.PI / 2;
  exteriorGroup.add(busStop);

  // Dealership entrance portal (pillars have exact colliders)
  const signPostL = new THREE.Mesh(new THREE.BoxGeometry(0.6, 8.2, 0.6), roofMat);
  signPostL.position.set(74, 4.1, -18);
  const signPostR = signPostL.clone();
  signPostR.position.z = -8;
  const portalBoard = new THREE.Mesh(
    new THREE.BoxGeometry(0.8, 3.2, 11.2),
    new THREE.MeshBasicMaterial({
      map: createSignTexture('Car Dealership', '#191322', '#ff7ac6', '#ff5ea8', true),
    }),
  );
  portalBoard.position.set(74, 6.8, -13);
  exteriorGroup.add(signPostL, signPostR, portalBoard);

  // Showcase parked cars at Dealership (exact rotated box colliders in worldLayout.ts)
  const showCar1 = VEHICLE_CATALOG.find((v) => v.id === 'violet_coupe')!;
  const sc1 = buildVehicleModel(showCar1, '#a855f7', 2, true);
  sc1.group.position.set(86, 0.14, -9);
  sc1.group.rotation.y = -Math.PI * 0.35;
  exteriorGroup.add(sc1.group);

  const showCar2 = VEHICLE_CATALOG.find((v) => v.id === 'rose_apex')!;
  const sc2 = buildVehicleModel(showCar2, '#ec4899', 1, true);
  sc2.group.position.set(95, 0.14, -9);
  sc2.group.rotation.y = -Math.PI * 0.55;
  exteriorGroup.add(sc2.group);

  // Gas Station canopy (pillars have exact colliders, drivable underneath!)
  const gasRoof = new THREE.Mesh(new THREE.BoxGeometry(12, 0.6, 8), roofMat);
  gasRoof.position.set(78, 4.6, -42);
  gasRoof.castShadow = true;
  exteriorGroup.add(gasRoof);
  const gasTrim = new THREE.Mesh(
    new THREE.BoxGeometry(12.2, 0.28, 8.2),
    new THREE.MeshBasicMaterial({ color: '#ef4444' }),
  );
  gasTrim.position.set(78, 4.75, -42);
  exteriorGroup.add(gasTrim);
  [-4.5, 4.5].forEach((px) => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.45, 4.6, 0.45), whiteFacade);
    p.position.set(78 + px, 2.3, -42);
    exteriorGroup.add(p);
  });

  // Industrial chimneys & shipping containers (cylinders + exact boxes in worldLayout.ts)
  const chimneyGeo = new THREE.CylinderGeometry(1.1, 1.6, 26, 10);
  const ch1 = new THREE.Mesh(chimneyGeo, brickMat);
  ch1.position.set(-106, 13, -84);
  ch1.castShadow = true;
  const ch2 = ch1.clone();
  ch2.position.set(-82, 13, -86);
  exteriorGroup.add(ch1, ch2);

  const contColors = ['#b91c1c', '#0f766e', '#1d4ed8', '#b45309'];
  [
    [-86, -104],
    [-98, -106],
    [-112, -104],
    [-112, -96],
  ].forEach(([cx, cz], idx) => {
    const cont = new THREE.Mesh(
      new THREE.BoxGeometry(6.8, 2.8, 2.6),
      new THREE.MeshStandardMaterial({ color: contColors[idx % contColors.length], roughness: 0.72, metalness: 0.3 }),
    );
    cont.position.set(cx, 1.5, cz);
    cont.castShadow = true;
    exteriorGroup.add(cont);
  });

  // Entertainment Plaza stage (walkable deck + visual front stair ramp matching elev_stage_ramp!)
  const stage = new THREE.Mesh(
    new THREE.BoxGeometry(16, 1.2, 10),
    new THREE.MeshStandardMaterial({ color: '#241935', roughness: 0.55, metalness: 0.35 }),
  );
  stage.position.set(0, 0.68, -94);
  stage.receiveShadow = true;
  exteriorGroup.add(stage);

  // Visual 5-step stair ramp up onto the stage
  const stairMat = new THREE.MeshStandardMaterial({ color: '#3b2b54', roughness: 0.6 });
  for (let i = 0; i < 5; i++) {
    const stepH = ((i + 1) / 5) * 1.14;
    const step = new THREE.Mesh(new THREE.BoxGeometry(6.4, stepH, 0.72), stairMat);
    step.position.set(0, 0.14 + stepH / 2, -85.95 - i * 0.72);
    step.receiveShadow = true;
    exteriorGroup.add(step);
  }

  const stageArch = new THREE.Mesh(
    new THREE.BoxGeometry(16.4, 4.6, 0.5),
    new THREE.MeshBasicMaterial({
      map: createSignTexture('GRE4KA PLAZA', '#1c1128', '#f0abfc', '#e879f9', true),
    }),
  );
  stageArch.position.set(0, 3.6, -98.8);
  exteriorGroup.add(stageArch);

  // Suburban water & fishing pier (pier deck walkable elevation in worldLayout.ts)
  const waterMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(110, 120),
    new THREE.MeshStandardMaterial({ color: '#2d4b75', roughness: 0.12, metalness: 0.72 }),
  );
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.set(148, -0.05, -92);
  exteriorGroup.add(waterMesh);

  const pier = new THREE.Mesh(
    new THREE.BoxGeometry(18, 0.45, 5.2),
    new THREE.MeshStandardMaterial({ color: '#6b4c35', roughness: 0.88 }),
  );
  pier.position.set(116, 0.25, -88);
  pier.receiveShadow = true;
  exteriorGroup.add(pier);

  // Small safety posts at end of pier matching col_pier_post_*
  const postGeo = new THREE.CylinderGeometry(0.14, 0.16, 1.0, 8);
  const postMat = new THREE.MeshStandardMaterial({ color: '#451a03', roughness: 0.85 });
  const pl = new THREE.Mesh(postGeo, postMat);
  pl.position.set(124.5, 0.92, -90.3);
  const pr = pl.clone();
  pr.position.z = -85.7;
  exteriorGroup.add(pl, pr);

  // --- DESTRUCTIBLE PROPS (Trees w/ strength tiers, Lamps, Signs, Bollards) ---
  for (const def of DESTRUCTIBLE_PROPS) {
    const pivot = new THREE.Group();
    pivot.position.set(def.x, 0.14, def.z);
    if (def.kind === 'tree_green' || def.kind === 'tree_blossom' || def.kind === 'tree_sunset') {
      const variant = def.kind === 'tree_blossom' ? 'blossom' : def.kind === 'tree_sunset' ? 'sunset' : 'green';
      const mesh = buildTreeModel(variant);
      if (def.scale) mesh.scale.setScalar(def.scale);
      mesh.rotation.y = def.rotY;
      pivot.add(mesh);
    } else if (def.kind === 'lamp') {
      const { group, bulbMat } = buildStreetLamp();
      group.rotation.y = def.rotY;
      pivot.add(group);
      lampBulbs.push(bulbMat);
    } else if (def.kind === 'sign') {
      const mesh = buildRoadSignMesh(def.signKind || 'speed_60');
      mesh.rotation.y = def.rotY;
      pivot.add(mesh);
    } else if (def.kind === 'bollard') {
      const mesh = buildBollardModel();
      pivot.add(mesh);
    }
    exteriorGroup.add(pivot);
    destructibleProps.push({
      def,
      pivot,
      knocked: false,
      fallProgress: 0,
      fallDirX: 1,
      fallDirZ: 0,
      hitCooldown: 0,
    });
  }

  // --- ALL 22 INTERACTIVE EXTERIOR DOORS (with dynamic door-state colliders!) ---
  for (const doorDef of BUILDING_DOORS) {
    const rig = buildDoorRig(1.9, 2.7, '#1e1b2e', doorDef.accentColor);
    rig.group.position.set(doorDef.doorX, 0.14, doorDef.doorZ);
    rig.group.rotation.y = doorDef.doorRotY;
    exteriorGroup.add(rig.group);
    doors.push({
      def: doorDef,
      rig,
      openProgress: 0,
      targetOpen: 0,
    });

    // Dynamic door collider (disabled automatically when door swings open!)
    colliders.push({
      id: `col_door_${doorDef.id}`,
      kind: 'box',
      tag: 'door',
      buildingId: doorDef.buildingId,
      dynamicDoorId: doorDef.id,
      cx: doorDef.doorX,
      cz: doorDef.doorZ,
      w: 1.9,
      d: 0.25,
      rotY: doorDef.doorRotY,
      minY: 0,
      maxY: 2.7,
    });
  }

  // --- 3 PREPARED FIXED SPEED CAMERA MOUNTING PADS ---
  for (const spot of FIXED_CAMERA_SPOTS) {
    const pad = buildCameraSpotPadModel(spot.number, spot.speedLimit);
    pad.position.set(spot.x, 0.14, spot.z);
    pad.rotation.y = spot.rotY;
    exteriorGroup.add(pad);
    cameraSpotPads.set(spot.id, pad);
  }

  // --- STREAMING INTERIOR LOADER (Zero memory waste — loads ONLY active interior!) ---
  const interiorStreamer = createInteriorStreamer(scene, maxAnisotropy);

  // --- INTERACTIVE POI BEACONS (Placed outside entrances so players see where to enter!) ---
  for (const poi of POINTS_OF_INTEREST) {
    const ringGeo = new THREE.RingGeometry(1.4, 1.85, 24);
    const ringMat = new THREE.MeshBasicMaterial({
      color: poi.color,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.72,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(poi.x, 0.16, poi.z);
    exteriorGroup.add(ring);

    const gemGeo = new THREE.OctahedronGeometry(0.42, 0);
    const gemMat = new THREE.MeshStandardMaterial({
      color: poi.color,
      emissive: poi.color,
      emissiveIntensity: 0.7,
      roughness: 0.25,
      metalness: 0.5,
    });
    const mesh = new THREE.Mesh(gemGeo, gemMat);
    mesh.position.set(poi.x, 2.9, poi.z);
    exteriorGroup.add(mesh);

    beaconMeshes.push({ id: poi.id, mesh, ring, baseY: 2.9 });
  }

  // Natural horizon hills
  const hillMat = new THREE.MeshStandardMaterial({ color: '#39324d', roughness: 0.98 });
  for (let i = 0; i < 24; i++) {
    const ang = (i / 24) * Math.PI * 2;
    const dist = 235 + (i % 4) * 10;
    const r = 34 + (i % 3) * 12;
    const hill = new THREE.Mesh(new THREE.ConeGeometry(r, 45 + (i % 5) * 7, 7), hillMat);
    hill.position.set(Math.cos(ang) * dist, 14, Math.sin(ang) * dist);
    exteriorGroup.add(hill);
  }

  return {
    exteriorGroup,
    cameraSpotPads,
    colliders,
    lampBulbs,
    beaconMeshes,
    destructibleProps,
    trafficLights,
    doors,
    interiorStreamer,
    waterMesh,
    disposables,
  };
}
