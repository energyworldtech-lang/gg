import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ActiveJobMission,
  CharacterAppearance,
  FixedCameraSpotDef,
  FixedNpcDef,
  GraphicsQuality,
  OwnedVehicle,
  RemotePlayerState,
  SpeedCamera,
  UiSettings,
  WeatherType,
  WorldPropState,
} from '../shared/types';
import {
  FIXED_NPCS,
  POINTS_OF_INTEREST,
  PointOfInterest,
  VEHICLE_CATALOG,
  WORLD_HALF_SIZE,
} from '../shared/worldData';
import {
  BUILDING_DOORS,
  BuildingDoorDef,
  FIXED_CAMERA_SPOTS,
  getSpeedLimitAt,
  getTrafficSignalState,
  SIGNAL_INTERSECTIONS,
  SignalColor,
} from '../shared/trafficAndNav';
import { getElevationAt, INTERIOR_LAYOUTS, pointHitsShape } from '../shared/worldLayout';
import { buildGre4kaCity } from '../game/cityBuilder';
import {
  buildCharacterModel,
  buildSpeedCameraModel,
  buildVehicleModel,
  CharacterRig,
  VehicleRig,
} from '../game/models';
import { createNameplateSprite } from '../game/textures';
import { soundEngine } from '../game/audio';

export interface PlayerHudTelemetry {
  x: number;
  y: number;
  z: number;
  rotY: number;
  speedKmh: number;
  inVehicle: boolean;
  vehicleLabel: string | null;
  vehicleFuel: number;
  vehicleCondition: number;
  vehicleLights: boolean;
  nearbyPoi: PointOfInterest | null;
  nearbyNpc: FixedNpcDef | null;
  nearbyDoor: BuildingDoorDef | null;
  nearbyInteriorExit: BuildingDoorDef | null;
  nearbyInteriorAction: BuildingDoorDef | null;
  nearbyCameraSpot: { spot: FixedCameraSpotDef; camera: SpeedCamera | null } | null;
  activeInteriorId: string | null;
  activeInteriorName: string | null;
  speedLimitKmh: number;
  roadLabel: string;
  signalColor: SignalColor | null;
  cameraMode: 'third' | 'first';
  pointerLocked: boolean;
}

export interface GameViewportProps {
  mode: 'menu' | 'play';
  appearance: CharacterAppearance;
  playerName: string;
  spawnPos: { x: number; y: number; z: number; rotY: number };
  ownedVehicles: OwnedVehicle[];
  activeVehicleId: string | null;
  remotePlayers: RemotePlayerState[];
  gameTimeMinutes: number;
  weather: WeatherType;
  graphics: GraphicsQuality;
  uiSettings: UiSettings;
  knockedProps: Record<string, WorldPropState>;
  speedCameras: SpeedCamera[];
  activeInteriorId: string | null;
  activeMission: ActiveJobMission | null;
  inputBlocked: boolean;
  frozen: boolean;
  teleportTarget: { x: number; z: number; seq: number } | null;
  onTelemetry: (t: PlayerHudTelemetry) => void;
  onMoveBroadcast: (state: {
    x: number;
    y: number;
    z: number;
    rotY: number;
    moving: boolean;
    sprinting: boolean;
    vehicleId: string | null;
    vehicleModelId: string | null;
    vehicleColor: string | null;
    vehicleLights: boolean;
    interiorId: string | null;
  }) => void;
  onInteractPoi: (poi: PointOfInterest) => void;
  onInteractNpc: (npc: FixedNpcDef) => void;
  onEnterInterior: (door: BuildingDoorDef) => void;
  onExitInterior: (door: BuildingDoorDef) => void;
  onInteriorAction: (door: BuildingDoorDef) => void;
  onSelectCameraSpot: (spotId: string) => void;
  onPropHit: (propId: string, dirX: number, dirZ: number) => void;
  onVehicleDamage: (vehicleId: string, amount: number, part?: 'engine' | 'body' | 'wheels' | 'suspension' | 'lights') => void;
  onTrafficViolation: (
    type: 'red_light' | 'speeding',
    data: {
      location: string;
      speedKmh?: number;
      limitKmh?: number;
      cameraId?: string;
      intersectionId?: string;
      axis?: 'ns' | 'ew';
      x?: number;
      z?: number;
      vehiclePlate?: string;
    },
  ) => void;
  onReachMission: () => void;
}

const _vec3 = new THREE.Vector3();
const _targetPos = new THREE.Vector3();
const _camGoal = new THREE.Vector3();
const _skyTop = new THREE.Color();
const _fogCol = new THREE.Color();
const _sunCol = new THREE.Color();
const _hemiSky = new THREE.Color();
const _hemiGround = new THREE.Color();

export function GameViewport(props: GameViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const propsRef = useRef(props);
  propsRef.current = props;

  // Release pointer lock automatically whenever any menu/chat/GPS/modal opens
  useEffect(() => {
    if ((props.inputBlocked || props.mode !== 'play') && document.pointerLockElement) {
      try {
        document.exitPointerLock();
      } catch {
        // ignore if unsupported
      }
    }
  }, [props.inputBlocked, props.mode]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Software WebGL guard (strictly for rendering cost, never changes scene content)
    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const gpu = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#2d1e3e');
    scene.fog = new THREE.Fog('#5d3659', 55, 220);

    const camera = new THREE.PerspectiveCamera(
      62,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.25,
      420,
    );

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // Studio IBL reflections for metallic vehicles & glass towers
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    // Lighting rig (balanced warm key + cool violet-blue hemisphere fill)
    scene.environmentIntensity = 0.68;
    const hemiLight = new THREE.HemisphereLight('#c490d1', '#3b334f', 0.72);
    hemiLight.position.set(0, 80, 0);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight('#ffa45c', 2.1);
    sunLight.position.set(-40, 32, -120);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.left = -75;
    sunLight.shadow.camera.right = 75;
    sunLight.shadow.camera.top = 75;
    sunLight.shadow.camera.bottom = -75;
    sunLight.shadow.camera.near = 5;
    sunLight.shadow.camera.far = 260;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.02;
    scene.add(sunLight);
    scene.add(sunLight.target);

    // Stylized glowing sunset solar disc in sky
    const sunDisc = new THREE.Mesh(
      new THREE.CircleGeometry(24, 24),
      new THREE.MeshBasicMaterial({ color: '#ffcf7a', fog: false }),
    );
    sunDisc.position.set(0, 26, -240);
    scene.add(sunDisc);

    // Build full city
    const city = buildGre4kaCity(scene, renderer.capabilities.getMaxAnisotropy());

    // Local player rig
    let currentAppKey = JSON.stringify(propsRef.current.appearance);
    let playerRig: CharacterRig = buildCharacterModel(propsRef.current.appearance);
    playerRig.group.position.set(
      propsRef.current.spawnPos.x,
      0.02,
      propsRef.current.spawnPos.z,
    );
    playerRig.group.rotation.y = propsRef.current.spawnPos.rotY;
    scene.add(playerRig.group);

    // Local drivable vehicles map (owned vehicles + courtesy car at spawn)
    const spawnedVehicles = new Map<string, { rig: VehicleRig; modelId: string; color: string; plate: string; x: number; z: number; rotY: number; fuel: number; condition: number; label: string; maxSpeed: number; accel: number; handling: number }>();

    const syncLocalVehicles = () => {
      // Ensure a starter rental/courtesy compact car sits nearby so anyone can drive right away!
      if (!spawnedVehicles.has('courtesy_1')) {
        const def = VEHICLE_CATALOG[0];
        const rig = buildVehicleModel(def, '#8b5cf6', 1, false);
        rig.group.position.set(4.5, 0.02, 34);
        rig.group.rotation.y = Math.PI;
        city.exteriorGroup.add(rig.group);
        spawnedVehicles.set('courtesy_1', {
          rig,
          modelId: def.id,
          color: '#8b5cf6',
          plate: 'АРЕНДА',
          x: 4.5,
          z: 34,
          rotY: Math.PI,
          fuel: 100,
          condition: 100,
          label: `${def.name} (Аренда)`,
          maxSpeed: def.maxSpeed,
          accel: def.accel,
          handling: def.handling,
        });
      }

      for (const ov of propsRef.current.ownedVehicles) {
        const existing = spawnedVehicles.get(ov.id);
        if (!existing) {
          const def = VEHICLE_CATALOG.find((v) => v.id === ov.modelId) || VEHICLE_CATALOG[0];
          const rig = buildVehicleModel(def, ov.color, ov.wheelStyle, ov.spoiler);
          rig.group.position.set(ov.x, 0.02, ov.z);
          rig.group.rotation.y = ov.rotY;
          city.exteriorGroup.add(rig.group);
          spawnedVehicles.set(ov.id, {
            rig,
            modelId: ov.modelId,
            color: ov.color,
            plate: ov.plate,
            x: ov.x,
            z: ov.z,
            rotY: ov.rotY,
            fuel: ov.fuel,
            condition: ov.condition,
            label: `${def.name} (${ov.plate})`,
            maxSpeed: def.maxSpeed + (ov.engineLevel - 1) * 4,
            accel: def.accel + (ov.engineLevel - 1) * 3,
            handling: def.handling,
          });
        } else {
          existing.fuel = ov.fuel;
          existing.condition = ov.condition;
          existing.plate = ov.plate;
        }
      }
    };
    syncLocalVehicles();

    // Mission target glowing pillar
    const missionGroup = new THREE.Group();
    const mBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 1.4, 24, 16, 1, true),
      new THREE.MeshBasicMaterial({
        color: '#f59e0b',
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    mBeam.position.y = 12;
    const mRing = new THREE.Mesh(
      new THREE.RingGeometry(2.0, 2.6, 24),
      new THREE.MeshBasicMaterial({ color: '#fde047', side: THREE.DoubleSide }),
    );
    mRing.rotation.x = -Math.PI / 2;
    mRing.position.y = 0.2;
    missionGroup.add(mBeam, mRing);
    missionGroup.visible = false;
    city.exteriorGroup.add(missionGroup);

    // Rain particle system (shown when weather === 'rain')
    const rainCount = 420;
    const rainGeo = new THREE.BufferGeometry();
    const rainPositions = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      rainPositions[i * 3] = (Math.random() - 0.5) * 90;
      rainPositions[i * 3 + 1] = Math.random() * 28;
      rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 90;
    }
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
    const rainMat = new THREE.PointsMaterial({ color: '#bfdbfe', size: 0.24, transparent: true, opacity: 0.55 });
    const rainPoints = new THREE.Points(rainGeo, rainMat);
    rainPoints.visible = false;
    scene.add(rainPoints);

    // Remote multiplayer players map
    const remoteRigs = new Map<string, { rig: CharacterRig; vehRig: VehicleRig | null; vehModel: string | null; targetX: number; targetZ: number; targetRotY: number; curX: number; curZ: number; curRotY: number; label: THREE.Sprite }>();

    // Fixed-spot DPS speed cameras map (mounted inside exteriorGroup so never visible indoors)
    const cameraMeshes = new Map<string, { group: THREE.Group; key: string; spotId: string }>();

    // Hide exterior city immediately if spawning inside an interior
    city.exteriorGroup.visible = !propsRef.current.activeInteriorId;

    // Physics / Input state
    const keys = new Set<string>();
    let posX = propsRef.current.spawnPos.x;
    let prevPosX = posX;
    let posY = 0;
    let velY = 0;
    let posZ = propsRef.current.spawnPos.z;
    let prevPosZ = posZ;
    let rotY = propsRef.current.spawnPos.rotY;
    let camYaw = rotY;
    let camPitch = 0.24;
    let cameraMode: 'third' | 'first' = 'third';
    let dragging = false;
    let pointerLocked = false;
    let lastMouseX = 0;
    let lastMouseY = 0;

    let currentVehId: string | null = null;
    let vehSpeed = 0;
    let vehLightsOn = true;
    let walkPhase = 0;
    let lastStepTime = 0;
    let lastBroadcast = 0;
    let lastTelemetry = 0;
    let lastTeleportSeq = propsRef.current.teleportTarget?.seq || 0;
    let lastSyncedInteriorId: string | null = propsRef.current.activeInteriorId;
    let violationCooldownUntil = 0;
    let speedCamCooldownUntil = 0;
    let crashCooldownUntil = 0;
    let camDistSmooth = propsRef.current.activeInteriorId ? 3.2 : 6.8;
    const redLightEntries = new Map<string, { axis: 'ns' | 'ew'; enteredAt: number }>();

    const openDoorIds = new Set<string>();

    const collidesAt = (nx: number, nz: number, radius = 0.45, py = posY): boolean => {
      const intId = propsRef.current.activeInteriorId;
      if (intId) {
        const b = BUILDING_DOORS.find((d) => d.id === intId);
        if (b) {
          if (
            nx < b.interiorOriginX - b.interiorW / 2 + 0.55 ||
            nx > b.interiorOriginX + b.interiorW / 2 - 0.55 ||
            nz < b.interiorOriginZ - b.interiorD / 2 + 0.55 ||
            nz > b.interiorOriginZ + b.interiorD / 2 - 0.55
          ) {
            return true;
          }
        }
        for (const shape of city.interiorStreamer.getColliders()) {
          if (pointHitsShape(shape, nx, nz, py, radius)) return true;
        }
        return false;
      }

      if (Math.abs(nx) > WORLD_HALF_SIZE - 4 || Math.abs(nz) > WORLD_HALF_SIZE - 4) return true;
      // Lake boundary (pier stays walkable!)
      if (nx > 107 && nx < 204 && nz > -150 && nz < -34 && !(nx >= 107 && nx <= 125 && nz >= -91 && nz <= -85)) {
        return true;
      }
      for (const shape of city.colliders) {
        if (pointHitsShape(shape, nx, nz, py, radius, openDoorIds)) return true;
      }
      // Solid cylinder collider for installed speed cameras
      for (const cam of propsRef.current.speedCameras) {
        if (Math.hypot(nx - cam.x, nz - cam.z) < 0.55 + radius) return true;
      }
      return false;
    };

    // Segment-sweep camera collision resolver (prevents clipping inside walls, ceilings & roofs)
    const resolveCameraPosition = (
      pivotX: number,
      pivotY: number,
      pivotZ: number,
      goalX: number,
      goalY: number,
      goalZ: number,
      interiorId: string | null,
      out: THREE.Vector3,
    ): { hit: boolean; frac: number } => {
      let gx = goalX;
      let gy = goalY;
      let gz = goalZ;
      let minFrac = 1.0;

      if (interiorId) {
        const b = BUILDING_DOORS.find((d) => d.id === interiorId);
        const intColliders = city.interiorStreamer.getColliders();
        if (b) {
          const minX = b.interiorOriginX - b.interiorW / 2 + 0.48;
          const maxX = b.interiorOriginX + b.interiorW / 2 - 0.48;
          const minZ = b.interiorOriginZ - b.interiorD / 2 + 0.48;
          const maxZ = b.interiorOriginZ + b.interiorD / 2 - 0.48;
          const maxY = b.interiorH - 0.35;
          const dx = gx - pivotX;
          const dy = gy - pivotY;
          const dz = gz - pivotZ;
          if (gx < minX && dx < -1e-4) minFrac = Math.min(minFrac, (minX - pivotX) / dx);
          if (gx > maxX && dx > 1e-4) minFrac = Math.min(minFrac, (maxX - pivotX) / dx);
          if (gz < minZ && dz < -1e-4) minFrac = Math.min(minFrac, (minZ - pivotZ) / dz);
          if (gz > maxZ && dz > 1e-4) minFrac = Math.min(minFrac, (maxZ - pivotZ) / dz);
          if (gy < 0.35 && dy < -1e-4) minFrac = Math.min(minFrac, (0.35 - pivotY) / dy);
          if (gy > maxY && dy > 1e-4) minFrac = Math.min(minFrac, (maxY - pivotY) / dy);
        }
        const steps = 20;
        for (let i = 1; i <= steps; i++) {
          const t = (i / steps) * minFrac;
          const sx = pivotX + (gx - pivotX) * t;
          const sy = pivotY + (gy - pivotY) * t;
          const sz = pivotZ + (gz - pivotZ) * t;
          let blocked = false;
          for (const shape of intColliders) {
            if ((shape.maxY ?? 10) < 1.2) continue; // let camera look over low desks/tables/counters
            if (pointHitsShape(shape, sx, sz, sy, 0.32)) {
              blocked = true;
              break;
            }
          }
          if (blocked) {
            minFrac = Math.max(0.18, ((i - 1) / steps) * minFrac);
            break;
          }
        }
      } else {
        gx = THREE.MathUtils.clamp(gx, -WORLD_HALF_SIZE + 2, WORLD_HALF_SIZE - 2);
        gz = THREE.MathUtils.clamp(gz, -WORLD_HALF_SIZE + 2, WORLD_HALF_SIZE - 2);
        const endFloor = getElevationAt(gx, gz, null) + 0.45;
        if (gy < endFloor) gy = endFloor;

        const steps = 20;
        for (let i = 1; i <= steps; i++) {
          const t = i / steps;
          const sx = pivotX + (gx - pivotX) * t;
          const sy = pivotY + (gy - pivotY) * t;
          const sz = pivotZ + (gz - pivotZ) * t;
          const floorClear = getElevationAt(sx, sz, null) + 0.42;
          if (sy < floorClear) {
            minFrac = Math.max(0.22, (i - 1) / steps);
            break;
          }
          let blocked = false;
          for (const shape of city.colliders) {
            if ((shape.maxY ?? 10) < 1.5) continue;
            if (pointHitsShape(shape, sx, sz, sy, 0.38, openDoorIds)) {
              blocked = true;
              break;
            }
          }
          if (blocked) {
            minFrac = Math.max(0.22, (i - 1) / steps);
            break;
          }
        }
      }

      minFrac = Math.max(0.18, Math.min(1, minFrac));
      out.set(
        pivotX + (gx - pivotX) * minFrac,
        pivotY + (gy - pivotY) * minFrac,
        pivotZ + (gz - pivotZ) * minFrac,
      );
      if (interiorId) {
        const b = BUILDING_DOORS.find((d) => d.id === interiorId);
        if (b) {
          out.x = THREE.MathUtils.clamp(out.x, b.interiorOriginX - b.interiorW / 2 + 0.45, b.interiorOriginX + b.interiorW / 2 - 0.45);
          out.z = THREE.MathUtils.clamp(out.z, b.interiorOriginZ - b.interiorD / 2 + 0.45, b.interiorOriginZ + b.interiorD / 2 - 0.45);
          out.y = THREE.MathUtils.clamp(out.y, 0.35, b.interiorH - 0.35);
        }
      } else {
        out.y = Math.max(out.y, getElevationAt(out.x, out.z, null) + 0.42);
      }
      return { hit: minFrac < 0.995, frac: minFrac };
    };

    const onKeyDown = (e: KeyboardEvent) => {
      soundEngine.unlock();
      if (propsRef.current.inputBlocked || propsRef.current.mode !== 'play') return;
      const code = e.code;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
        e.preventDefault();
      }
      keys.add(code);

      if (code === 'KeyV') {
        cameraMode = cameraMode === 'third' ? 'first' : 'third';
      } else if (code === 'KeyH' && currentVehId) {
        soundEngine.playHorn();
      } else if (code === 'KeyL' && currentVehId) {
        vehLightsOn = !vehLightsOn;
        soundEngine.playClick();
      } else if (code === 'KeyF') {
        if (currentVehId) {
          // Exit vehicle
          const v = spawnedVehicles.get(currentVehId);
          if (v) {
            posX = v.x - Math.cos(v.rotY) * 2.2;
            posZ = v.z + Math.sin(v.rotY) * 2.2;
            rotY = v.rotY;
          }
          currentVehId = null;
          vehSpeed = 0;
          playerRig.group.visible = true;
          soundEngine.playDoor();
        } else {
          // Enter nearest vehicle within 5m
          let bestId: string | null = null;
          let bestDist = 5.2;
          spawnedVehicles.forEach((v, id) => {
            const d = Math.hypot(v.x - posX, v.z - posZ);
            if (d < bestDist) {
              bestDist = d;
              bestId = id;
            }
          });
          if (bestId) {
            currentVehId = bestId;
            vehSpeed = 0;
            playerRig.group.visible = false;
            soundEngine.playDoor();
          }
        }
      } else if (code === 'KeyE') {
        // 1. Inside an interior: check exit door, anchored NPC inside this building, or action station
        if (propsRef.current.activeInteriorId) {
          const curInt = findActiveInterior();
          if (curInt) {
            if (Math.hypot(curInt.interiorDoorX - posX, curInt.interiorDoorZ - posZ) < 3.4) {
              soundEngine.playDoor();
              propsRef.current.onExitInterior(curInt);
              return;
            }
            const intNpc = findNearbyNpc();
            if (intNpc) {
              soundEngine.playClick();
              propsRef.current.onInteractNpc(intNpc);
              return;
            }
            const st = INTERIOR_LAYOUTS[curInt.id]?.actionStation;
            if (
              curInt.actionModal &&
              st &&
              Math.hypot(curInt.interiorOriginX + st.x - posX, curInt.interiorOriginZ + st.z - posZ) < 3.6
            ) {
              soundEngine.playClick();
              propsRef.current.onInteriorAction(curInt);
              return;
            }
          }
          return;
        }
        // 2. Outdoors: check nearby prepared DPS speed camera spot (empty or occupied)
        const camSpot = findNearbyCameraSpot();
        if (camSpot) {
          soundEngine.playClick();
          propsRef.current.onSelectCameraSpot(camSpot.spot.id);
          return;
        }
        // 3. Exterior interactive door
        const door = findNearbyDoor();
        if (door && !currentVehId) {
          const inst = city.doors.find((d) => d.def.id === door.id);
          if (inst) inst.targetOpen = 1;
          soundEngine.playDoor();
          propsRef.current.onEnterInterior(door);
          return;
        }
        // 4. Fixed NPC
        const npc = findNearbyNpc();
        if (npc) {
          soundEngine.playClick();
          propsRef.current.onInteractNpc(npc);
          return;
        }
        // 5. POI Beacon
        const poi = findNearbyPoi();
        if (poi) {
          soundEngine.playClick();
          propsRef.current.onInteractPoi(poi);
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.code);
    };

    const onPointerLockChange = () => {
      pointerLocked = document.pointerLockElement === renderer.domElement;
      if (!pointerLocked) dragging = false;
    };

    const onPointerDown = (e: PointerEvent) => {
      soundEngine.unlock();
      if (propsRef.current.mode !== 'play' || propsRef.current.inputBlocked) return;
      if (e.button === 0 && !pointerLocked) {
        try {
          renderer.domElement.requestPointerLock?.();
        } catch {
          // graceful fallback to drag look
        }
      }
      if (e.button === 0 || e.button === 2) {
        dragging = true;
        lastMouseX = e.clientX;
        lastMouseY = e.clientY;
      }
    };
    const onPointerMove = (e: PointerEvent) => {
      if (propsRef.current.inputBlocked || propsRef.current.mode !== 'play') return;
      const sens = Math.max(0.25, Math.min(3.0, propsRef.current.uiSettings?.cameraSensitivity ?? 1.0));
      if (pointerLocked) {
        camYaw -= e.movementX * 0.0032 * sens;
        camPitch = THREE.MathUtils.clamp(camPitch + e.movementY * 0.0026 * sens, -0.22, 0.92);
        return;
      }
      if (!dragging) return;
      const dx = e.clientX - lastMouseX;
      const dy = e.clientY - lastMouseY;
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
      camYaw -= dx * 0.0055 * sens;
      camPitch = THREE.MathUtils.clamp(camPitch + dy * 0.0045 * sens, -0.22, 0.92);
    };
    const onPointerUp = () => {
      dragging = false;
    };
    const onContextMenu = (e: MouseEvent) => e.preventDefault();

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    document.addEventListener('pointerlockchange', onPointerLockChange);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('contextmenu', onContextMenu);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const findActiveInterior = (): BuildingDoorDef | null => {
      const id = propsRef.current.activeInteriorId;
      if (!id) return null;
      return BUILDING_DOORS.find((b) => b.id === id) || null;
    };

    const findNearbyDoor = (): BuildingDoorDef | null => {
      if (propsRef.current.activeInteriorId) return null;
      let best: BuildingDoorDef | null = null;
      let bestDist = 4.2;
      for (const b of BUILDING_DOORS) {
        const d = Math.hypot(b.doorX - posX, b.doorZ - posZ);
        if (d < bestDist) {
          bestDist = d;
          best = b;
        }
      }
      return best;
    };

    const findNearbyCameraSpot = (): { spot: FixedCameraSpotDef; camera: SpeedCamera | null } | null => {
      if (propsRef.current.activeInteriorId) return null;
      let best: FixedCameraSpotDef | null = null;
      let bestDist = 5.0;
      for (const spot of FIXED_CAMERA_SPOTS) {
        const d = Math.hypot(spot.x - posX, spot.z - posZ);
        if (d < bestDist) {
          bestDist = d;
          best = spot;
        }
      }
      if (!best) return null;
      const cam = propsRef.current.speedCameras.find((c) => c.spotId === best!.id) || null;
      return { spot: best, camera: cam };
    };

    const findNearbyNpc = (): FixedNpcDef | null => {
      const curIntId = propsRef.current.activeInteriorId;
      if (!curIntId) return null; // All NPCs reside strictly inside their anchored buildings!
      let best: FixedNpcDef | null = null;
      let bestDist = 4.6;
      for (const npc of FIXED_NPCS) {
        if (npc.interiorId !== curIntId) continue;
        const d = Math.hypot(npc.x - posX, npc.z - posZ);
        if (d < bestDist) {
          bestDist = d;
          best = npc;
        }
      }
      return best;
    };

    const findNearbyPoi = (): PointOfInterest | null => {
      if (propsRef.current.activeInteriorId) return null;
      let best: PointOfInterest | null = null;
      let bestDist = 6.2;
      for (const poi of POINTS_OF_INTEREST) {
        const d = Math.hypot(poi.x - posX, poi.z - posZ);
        if (d < bestDist) {
          bestDist = d;
          best = poi;
        }
      }
      return best;
    };

    const updateAtmosphere = (mins: number, weather: WeatherType, graphics: GraphicsQuality) => {
      if (propsRef.current.activeInteriorId) {
        // Soft, non-blinding interior lighting with outdoor sunlight & IBL dialed back
        _skyTop.set('#171521');
        scene.background = _skyTop;
        const fog = scene.fog as THREE.Fog;
        fog.color.set('#171521');
        fog.near = 60;
        fog.far = 160;
        sunLight.intensity = 0;
        hemiLight.intensity = 0.26;
        hemiLight.color.set('#d8d4e8');
        hemiLight.groundColor.set('#4a4452');
        scene.environmentIntensity = 0.2;
        sunDisc.visible = false;
        rainPoints.visible = false;
        return;
      }

      hemiLight.intensity = 0.72;
      scene.environmentIntensity = 0.68;
      const hour = mins / 60;
      if (hour >= 17.5 && hour < 20.5) {
        // Golden-Violet Sunset (default signature mood!)
        _skyTop.set('#4c2d5c');
        _fogCol.set('#75425f');
        _sunCol.set('#ff9e58');
        _hemiSky.set('#c48fd1');
        _hemiGround.set('#3d324d');
        sunLight.intensity = 2.05;
        sunLight.position.set(-20, 22, -140);
        sunDisc.visible = weather === 'clear';
        sunDisc.position.set(0, 18, -240);
      } else if (hour >= 20.5 || hour < 5.5) {
        // Cool Violet Night
        _skyTop.set('#141328');
        _fogCol.set('#1c1a33');
        _sunCol.set('#93c5fd');
        _hemiSky.set('#475569');
        _hemiGround.set('#1a1829');
        sunLight.intensity = 0.72;
        sunLight.position.set(40, 60, -80);
        sunDisc.visible = false;
      } else if (hour >= 5.5 && hour < 10) {
        // Bright Morning
        _skyTop.set('#6da2d9');
        _fogCol.set('#a8c5e3');
        _sunCol.set('#fff1cc');
        _hemiSky.set('#9fd0ff');
        _hemiGround.set('#59615b');
        sunLight.intensity = 2.25;
        sunLight.position.set(90, 50, -40);
        sunDisc.visible = weather === 'clear';
        sunDisc.position.set(160, 75, -100);
      } else {
        // Crisp Day
        _skyTop.set('#5c9be0');
        _fogCol.set('#98b9d9');
        _sunCol.set('#fff8e6');
        _hemiSky.set('#93c5fd');
        _hemiGround.set('#52525b');
        sunLight.intensity = 2.4;
        sunLight.position.set(50, 95, 30);
        sunDisc.visible = false;
      }

      if (weather === 'cloudy' || weather === 'rain') {
        _skyTop.lerp(new THREE.Color('#3b4152'), 0.45);
        _fogCol.lerp(new THREE.Color('#474f63'), 0.55);
        sunLight.intensity *= 0.65;
      } else if (weather === 'fog') {
        _fogCol.lerp(new THREE.Color('#646273'), 0.6);
      }

      scene.background = _skyTop;
      const fog = scene.fog as THREE.Fog;
      fog.color.copy(_fogCol);
      const baseFar = graphics === 'low' ? 140 : graphics === 'medium' ? 205 : 270;
      fog.near = weather === 'fog' ? 18 : 48;
      fog.far = weather === 'fog' ? 95 : baseFar;
      sunLight.color.copy(_sunCol);
      hemiLight.color.copy(_hemiSky);
      hemiLight.groundColor.copy(_hemiGround);

      // Streetlights brighter at dusk/night
      const nightMode = hour >= 17 || hour < 6.5;
      city.lampBulbs.forEach((m) => {
        m.color.set(nightMode ? '#ffc266' : '#858094');
      });
      rainPoints.visible = weather === 'rain';
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Main loop (respects software WebGL pacing via afterDraw!)
    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const dt = Math.min(0.05, clock.getDelta());
      const elapsed = clock.getElapsedTime();
      const p = propsRef.current;

      // Refresh appearance if character edited
      const appKey = JSON.stringify(p.appearance);
      if (appKey !== currentAppKey) {
        currentAppKey = appKey;
        const vis = playerRig.group.visible;
        scene.remove(playerRig.group);
        playerRig = buildCharacterModel(p.appearance);
        playerRig.group.position.set(posX, posY + 0.02, posZ);
        playerRig.group.rotation.y = rotY;
        playerRig.group.visible = vis;
        scene.add(playerRig.group);
      }

      // Sync interior streaming (load ONLY active interior, hide exterior city indoors!)
      if (p.activeInteriorId !== lastSyncedInteriorId) {
        const prevId = lastSyncedInteriorId;
        lastSyncedInteriorId = p.activeInteriorId;
        city.exteriorGroup.visible = !p.activeInteriorId;
        if (p.activeInteriorId) {
          const loaded = city.interiorStreamer.load(p.activeInteriorId);
          if (loaded) {
            const door = loaded.door;
            currentVehId = null;
            vehSpeed = 0;
            playerRig.group.visible = true;
            posX = door.enterSpawnX;
            posZ = door.enterSpawnZ;
            rotY = Math.PI;
            camYaw = Math.PI;
            camDistSmooth = 3.2;
            posY = 0;
            velY = 0;
          }
        } else if (prevId) {
          city.interiorStreamer.unload();
          const door = BUILDING_DOORS.find((b) => b.id === prevId);
          if (door) {
            posX = door.exitSpawnX;
            posZ = door.exitSpawnZ;
            rotY = door.doorRotY;
            camYaw = door.doorRotY;
            camDistSmooth = 6.8;
            posY = getElevationAt(posX, posZ, null);
            velY = 0;
            const inst = city.doors.find((d) => d.def.id === prevId);
            if (inst) {
              inst.openProgress = 0.85;
              inst.targetOpen = 0;
            }
          }
        }
      }

      // Sync owned vehicles
      syncLocalVehicles();

      // Handle GPS/admin teleport requests
      if (p.teleportTarget && p.teleportTarget.seq !== lastTeleportSeq) {
        lastTeleportSeq = p.teleportTarget.seq;
        if (!currentVehId) {
          posX = p.teleportTarget.x;
          posZ = p.teleportTarget.z;
          velY = 0;
          posY = 0;
        } else {
          const v = spawnedVehicles.get(currentVehId);
          if (v) {
            v.x = p.teleportTarget.x;
            v.z = p.teleportTarget.z;
            vehSpeed = 0;
          }
        }
      }

      // Atmosphere
      updateAtmosphere(p.gameTimeMinutes, p.weather, p.graphics);

      // Update synchronized Traffic Lights across all 9 intersections
      const worldSec = Date.now() / 1000;
      for (const tl of city.trafficLights) {
        const st = getTrafficSignalState(worldSec, tl.offsetSec, tl.axis);
        tl.rig.redMat.color.set(st.car === 'red' ? '#ff2a2a' : '#450a0a');
        tl.rig.yellowMat.color.set(st.car === 'yellow' ? '#facc15' : '#422006');
        tl.rig.greenMat.color.set(st.car === 'green' ? '#22c55e' : '#052e16');
        tl.rig.pedRedMat.color.set(st.ped === 'stop' ? '#ef4444' : '#450a0a');
        tl.rig.pedGreenMat.color.set(st.ped === 'walk' ? '#22c55e' : '#052e16');
      }

      // Sync & animate destructible props (trees, lamps, signs, bollards)
      for (const prop of city.destructibleProps) {
        if (prop.hitCooldown > 0) prop.hitCooldown -= dt;
        const srvState = p.knockedProps[prop.def.id];
        if (srvState?.knocked && !prop.knocked) {
          prop.knocked = true;
          prop.fallDirX = srvState.fallDirX;
          prop.fallDirZ = srvState.fallDirZ;
        }
        if (prop.knocked && prop.fallProgress < 1) {
          prop.fallProgress = Math.min(1, prop.fallProgress + dt * 2.1);
          const eased = 1 - Math.pow(1 - prop.fallProgress, 2);
          const angle = eased * (Math.PI / 2 - 0.08);
          // Rotate around axis perpendicular to fall direction (dirX, 0, dirZ)
          const axis = new THREE.Vector3(-prop.fallDirZ, 0, prop.fallDirX).normalize();
          if (axis.lengthSq() > 0.01) {
            prop.pivot.quaternion.setFromAxisAngle(axis, angle);
          }
          prop.pivot.position.y = 0.14 + (prop.def.kind.startsWith('tree') ? eased * 0.25 : 0);
        }
      }

      // Animate interactive exterior doors & update dynamic door collision state!
      openDoorIds.clear();
      for (const door of city.doors) {
        const near = !p.activeInteriorId && Math.hypot(door.def.doorX - posX, door.def.doorZ - posZ) < 4.5;
        if (!near && door.targetOpen > 0) door.targetOpen = 0;
        door.openProgress = THREE.MathUtils.damp(door.openProgress, door.targetOpen, 6, dt);
        door.rig.hinge.rotation.y = -door.openProgress * 1.45;
        door.rig.indicatorMat.color.set(near ? '#ffffff' : door.def.accentColor);
        if (door.openProgress > 0.35 || near) {
          openDoorIds.add(door.def.id);
        }
      }

      // Sync fixed-spot DPS speed cameras in 3D & update prepared mounting pads
      const liveCamIds = new Set(p.speedCameras.map((c) => c.id));
      const occupiedSpots = new Set<string>(p.speedCameras.map((c) => c.spotId));
      cameraMeshes.forEach((entry, cid) => {
        if (!liveCamIds.has(cid)) {
          city.exteriorGroup.remove(entry.group);
          cameraMeshes.delete(cid);
        }
      });
      for (const cam of p.speedCameras) {
        const key = `${cam.active ? 1 : 0}_${cam.faulty ? 1 : 0}_${cam.speedLimit}`;
        let entry = cameraMeshes.get(cam.id);
        if (!entry || entry.key !== key) {
          if (entry) city.exteriorGroup.remove(entry.group);
          const g = buildSpeedCameraModel(cam.active, Boolean(cam.faulty), cam.speedLimit);
          g.position.set(cam.x, 0.14, cam.z);
          g.rotation.y = cam.rotY;
          city.exteriorGroup.add(g);
          entry = { group: g, key, spotId: cam.spotId };
          cameraMeshes.set(cam.id, entry);
        }
      }
      city.cameraSpotPads.forEach((pad, spotId) => {
        const occupied = occupiedSpots.has(spotId);
        const stub = pad.getObjectByName('emptyStub');
        const label = pad.getObjectByName('emptyLabel');
        if (stub) stub.visible = !occupied;
        if (label) label.visible = !occupied;
      });

      // Animate POI beacons (NO ambient NPC traffic!)
      city.beaconMeshes.forEach((b, idx) => {
        b.mesh.position.y = b.baseY + Math.sin(elapsed * 2.2 + idx) * 0.22;
        b.mesh.rotation.y = elapsed * 1.4 + idx;
      });

      // Rain animation
      if (rainPoints.visible) {
        const arr = rainGeo.attributes.position.array as Float32Array;
        for (let i = 0; i < rainCount; i++) {
          arr[i * 3 + 1] -= 26 * dt;
          if (arr[i * 3 + 1] < 0) {
            arr[i * 3] = posX + (Math.random() - 0.5) * 90;
            arr[i * 3 + 1] = 26 + Math.random() * 6;
            arr[i * 3 + 2] = posZ + (Math.random() - 0.5) * 90;
          }
        }
        rainGeo.attributes.position.needsUpdate = true;
      }

      // Active Mission Beacon
      if (p.activeMission) {
        const tx = p.activeMission.stage === 'pickup' ? p.activeMission.pickupX : p.activeMission.targetX;
        const tz = p.activeMission.stage === 'pickup' ? p.activeMission.pickupZ : p.activeMission.targetZ;
        missionGroup.visible = true;
        missionGroup.position.set(tx, 0, tz);
        mRing.rotation.z = elapsed * 1.5;
        if (Math.hypot(tx - posX, tz - posZ) < 4.5) {
          p.onReachMission();
        }
      } else {
        missionGroup.visible = false;
      }

      let moving = false;
      let sprinting = false;

      if (p.mode === 'menu') {
        // Atmospheric sunset boulevard pan behind Auth / Character Creator
        const sway = Math.sin(elapsed * 0.16) * 4.5;
        camera.position.set(sway, 3.6, 55);
        camera.lookAt(0, 4.2, -30);
        soundEngine.updateEngine(false, 0);
      } else if (currentVehId) {
        // VEHICLE DRIVING MODE
        const v = spawnedVehicles.get(currentVehId)!;
        const fwd = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
        const steer = (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) - (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0);
        const braking = keys.has('Space');

        // Condition gently degrades handling & max speed
        const condFactor = 0.62 + 0.38 * Math.max(0, v.condition) / 100;
        const effectiveMaxSpeed = v.maxSpeed * condFactor;
        const effectiveHandling = v.handling * (0.72 + 0.28 * condFactor);

        if (!p.inputBlocked && !p.frozen && fwd !== 0 && v.fuel > 0) {
          vehSpeed += fwd * v.accel * condFactor * dt;
          v.fuel = Math.max(0, v.fuel - dt * 0.18);
        } else {
          vehSpeed *= Math.pow(0.28, dt);
        }
        if (braking) vehSpeed *= Math.pow(0.06, dt);
        vehSpeed = THREE.MathUtils.clamp(vehSpeed, -11, effectiveMaxSpeed);

        if (Math.abs(vehSpeed) > 0.4) {
          const dirSign = vehSpeed > 0 ? 1 : -1;
          v.rotY += steer * effectiveHandling * Math.min(1, Math.abs(vehSpeed) / 8) * dt * dirSign;
        }

        prevPosX = v.x;
        prevPosZ = v.z;
        const nx = v.x + Math.sin(v.rotY) * vehSpeed * dt;
        const nz = v.z + Math.cos(v.rotY) * vehSpeed * dt;

        // Check destructible world props collision (trees, lamps, signs, bollards)
        let propBlocked = false;
        for (const prop of city.destructibleProps) {
          if (prop.knocked || prop.hitCooldown > 0) continue;
          const dist = Math.hypot(nx - prop.def.x, nz - prop.def.z);
          if (dist < prop.def.radius + 1.15) {
            const impactSpeed = Math.abs(vehSpeed);
            const matType = prop.def.kind.startsWith('tree') ? 'wood' : 'metal';
            const dirX = Math.sin(v.rotY) * (vehSpeed >= 0 ? 1 : -1);
            const dirZ = Math.cos(v.rotY) * (vehSpeed >= 0 ? 1 : -1);
            if (impactSpeed >= prop.def.strength) {
              prop.knocked = true;
              prop.fallDirX = dirX;
              prop.fallDirZ = dirZ;
              prop.hitCooldown = 1.0;
              soundEngine.playCrash(Math.min(1, impactSpeed / 18), matType);
              vehSpeed *= 0.62;
              v.condition = Math.max(10, v.condition - prop.def.damage * 0.6);
              p.onPropHit(prop.def.id, dirX, dirZ);
              if (currentVehId !== 'courtesy_1') {
                p.onVehicleDamage(currentVehId, Math.round(prop.def.damage * 0.6), prop.def.damage > 14 ? 'engine' : 'body');
              }
            } else {
              propBlocked = true;
              prop.hitCooldown = 0.35;
              if (elapsed > crashCooldownUntil) {
                crashCooldownUntil = elapsed + 0.45;
                soundEngine.playCrash(Math.min(0.6, impactSpeed / 14), matType);
                if (currentVehId !== 'courtesy_1' && impactSpeed > 3) {
                  p.onVehicleDamage(currentVehId, 4, 'body');
                }
              }
              v.condition = Math.max(10, v.condition - 3);
              vehSpeed *= -0.3;
            }
            break;
          }
        }

        if (!propBlocked && !collidesAt(nx, nz, 1.35)) {
          v.x = nx;
          v.z = nz;
        } else if (!propBlocked) {
          const hitSpd = Math.abs(vehSpeed);
          if (hitSpd > 3.5 && elapsed > crashCooldownUntil) {
            crashCooldownUntil = elapsed + 0.55;
            soundEngine.playCrash(Math.min(1, hitSpd / 20), 'concrete');
            v.condition = Math.max(10, v.condition - Math.round(hitSpd * 0.6));
            if (currentVehId !== 'courtesy_1') {
              p.onVehicleDamage(currentVehId, Math.round(hitSpd * 0.6), hitSpd > 14 ? 'wheels' : 'body');
            }
          }
          vehSpeed *= -0.25;
        }

        // PDD Red-light crossing state machine (all 4 directions: S->N, N->S, E->W, W->E; never fines stopping before stop-line!)
        if (!p.activeInteriorId) {
          for (const sig of SIGNAL_INTERSECTIONS) {
            const dxPrev = prevPosX - sig.x;
            const dzPrev = prevPosZ - sig.z;
            const dxNow = v.x - sig.x;
            const dzNow = v.z - sig.z;
            const distNow = Math.hypot(dxNow, dzNow);

            const prevEntry = redLightEntries.get(sig.id);
            if (prevEntry && (elapsed - prevEntry.enteredAt > 8 || distNow > 14)) {
              redLightEntries.delete(sig.id);
            }

            if (Math.abs(vehSpeed) > 1.8) {
              // Step 1: Record stop-line crossing on RED (stop line sits at ±10.2m)
              if (!redLightEntries.has(sig.id)) {
                if (Math.abs(dxNow) < 6.0) {
                  const enteredSN = dzPrev >= 10.2 && dzNow < 10.2;
                  const enteredNS = dzPrev <= -10.2 && dzNow > -10.2;
                  if (enteredSN || enteredNS) {
                    const st = getTrafficSignalState(worldSec, sig.offsetSec, 'ns');
                    if (st.car === 'red') {
                      redLightEntries.set(sig.id, { axis: 'ns', enteredAt: elapsed });
                    }
                  }
                }
                if (!redLightEntries.has(sig.id) && Math.abs(dzNow) < 6.0) {
                  const enteredEW = dxPrev >= 10.2 && dxNow < 10.2;
                  const enteredWE = dxPrev <= -10.2 && dxNow > -10.2;
                  if (enteredEW || enteredWE) {
                    const st = getTrafficSignalState(worldSec, sig.offsetSec, 'ew');
                    if (st.car === 'red') {
                      redLightEntries.set(sig.id, { axis: 'ew', enteredAt: elapsed });
                    }
                  }
                }
              }

              // Step 2: Confirm driver actually continued >= 4.2m past stop-line into intersection box
              const entry = redLightEntries.get(sig.id);
              if (entry && elapsed > violationCooldownUntil) {
                const insideBox = entry.axis === 'ns'
                  ? Math.abs(dxNow) < 6.0 && Math.abs(dzNow) <= 6.0
                  : Math.abs(dzNow) < 6.0 && Math.abs(dxNow) <= 6.0;
                if (insideBox) {
                  redLightEntries.delete(sig.id);
                  violationCooldownUntil = elapsed + 10;
                  p.onTrafficViolation('red_light', {
                    location: getSpeedLimitAt(sig.x, sig.z).roadLabel,
                    intersectionId: sig.id,
                    axis: entry.axis,
                    x: v.x,
                    z: v.z,
                    vehiclePlate: v.plate,
                  });
                  break;
                }
              }
            }
          }
        }

        // PDD Speeding — STRICTLY inside active, non-faulty cameras mounted on the 3 fixed spots (NO map-wide speeding fines!)
        const curSpeedKmh = Math.round(Math.abs(vehSpeed) * 3.6);
        if (!p.activeInteriorId && elapsed > speedCamCooldownUntil && curSpeedKmh > 30) {
          for (const cam of p.speedCameras) {
            if (!cam.active || cam.faulty) continue;
            if (!FIXED_CAMERA_SPOTS.some((s) => s.id === cam.spotId)) continue;
            if (Math.hypot(v.x - cam.x, v.z - cam.z) > cam.radius) continue;
            if (cam.direction === 'ns' && Math.abs(Math.cos(v.rotY)) < 0.35) continue;
            if (cam.direction === 'ew' && Math.abs(Math.sin(v.rotY)) < 0.35) continue;
            if (curSpeedKmh > cam.speedLimit + 5) {
              speedCamCooldownUntil = elapsed + 12;
              p.onTrafficViolation('speeding', {
                location: `${cam.locationLabel} (камера ДПС)`,
                speedKmh: curSpeedKmh,
                limitKmh: cam.speedLimit,
                cameraId: cam.id,
                x: v.x,
                z: v.z,
                vehiclePlate: v.plate,
              });
              break;
            }
          }
        }

        const vehGroundY = getElevationAt(v.x, v.z, null);
        v.rig.group.position.set(v.x, vehGroundY + 0.02, v.z);
        v.rig.group.rotation.y = v.rotY;
        v.rig.wheels.forEach((w) => {
          w.rotation.x += vehSpeed * dt * 2.5;
        });
        v.rig.headlights.color.set(vehLightsOn ? '#fef3c7' : '#334155');
        v.rig.tailLights.color.set(braking || fwd < 0 ? '#ff2a2a' : vehLightsOn ? '#b91c1c' : '#450a0a');

        posX = v.x;
        posZ = v.z;
        rotY = v.rotY;
        moving = Math.abs(vehSpeed) > 0.5;
        soundEngine.updateEngine(true, vehSpeed / v.maxSpeed);

        // Smooth collision-aware vehicle chase camera (respects pointer-lock free look!)
        camYaw = THREE.MathUtils.damp(camYaw, v.rotY, pointerLocked || dragging ? 0.6 : 2.8, dt);
        if (cameraMode === 'first') {
          _camGoal.set(
            v.x + Math.sin(v.rotY) * 0.25,
            vehGroundY + 1.48,
            v.z + Math.cos(v.rotY) * 0.25,
          );
          camera.position.lerp(_camGoal, 1 - Math.exp(-16 * dt));
          camera.lookAt(
            v.x + Math.sin(camYaw) * 18,
            vehGroundY + 1.38 - Math.sin(camPitch) * 6,
            v.z + Math.cos(camYaw) * 18,
          );
        } else {
          const rawDist = 9.5 + Math.abs(vehSpeed) * 0.08;
          const pivotY = vehGroundY + 1.45;
          _targetPos.set(v.x, pivotY, v.z);
          _camGoal.set(
            v.x - Math.sin(camYaw) * rawDist,
            vehGroundY + 3.4 + camPitch * 4.5,
            v.z - Math.cos(camYaw) * rawDist,
          );
          resolveCameraPosition(v.x, pivotY, v.z, _camGoal.x, _camGoal.y, _camGoal.z, null, _vec3);
          const safeDist = _vec3.distanceTo(_targetPos);
          const dampLambda = safeDist < camDistSmooth ? 24 : 6.5;
          camDistSmooth = THREE.MathUtils.damp(camDistSmooth, safeDist, dampLambda, dt);
          const ratio = safeDist > 0.05 ? Math.min(1, camDistSmooth / safeDist) : 1;
          camera.position.set(
            v.x + (_vec3.x - v.x) * ratio,
            pivotY + (_vec3.y - pivotY) * ratio,
            v.z + (_vec3.z - v.z) * ratio,
          );
          camera.lookAt(_targetPos);
        }
      } else {
        // ON-FOOT CHARACTER CONTROLLER
        soundEngine.updateEngine(false, 0);
        const inputFwd = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
        const inputRight = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
        sprinting = keys.has('ShiftLeft') || keys.has('ShiftRight');
        const speed = sprinting ? 11.2 : 6.4;

        if (!p.inputBlocked && !p.frozen && (inputFwd !== 0 || inputRight !== 0)) {
          moving = true;
          const forwardX = Math.sin(camYaw);
          const forwardZ = Math.cos(camYaw);
          const rightX = -Math.cos(camYaw);
          const rightZ = Math.sin(camYaw);
          _vec3.set(
            forwardX * inputFwd + rightX * inputRight,
            0,
            forwardZ * inputFwd + rightZ * inputRight,
          ).normalize();

          const targetRot = Math.atan2(_vec3.x, _vec3.z);
          let diff = targetRot - rotY;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          rotY += diff * (1 - Math.exp(-12 * dt));

          const nx = posX + _vec3.x * speed * dt;
          const nz = posZ + _vec3.z * speed * dt;
          if (!collidesAt(nx, posZ)) posX = nx;
          if (!collidesAt(posX, nz)) posZ = nz;

          walkPhase += dt * (sprinting ? 14 : 9.5);
          if (elapsed - lastStepTime > (sprinting ? 0.28 : 0.42)) {
            lastStepTime = elapsed;
            soundEngine.playFootstep();
          }
        } else {
          walkPhase = THREE.MathUtils.damp(walkPhase, 0, 8, dt);
        }

        // Jump, gravity & walkable surface elevation (curbs, plaza slab, pier, stage stairs!)
        const groundY = getElevationAt(posX, posZ, p.activeInteriorId);
        if (!p.inputBlocked && !p.frozen && keys.has('Space') && posY <= groundY + 0.04) {
          velY = 6.2;
        }
        velY -= 16 * dt;
        posY += velY * dt;
        if (posY <= groundY) {
          posY = groundY;
          velY = 0;
        } else if (posY < groundY + 0.35 && velY <= 0) {
          // Smooth step-up for curbs & low stairs
          posY = THREE.MathUtils.damp(posY, groundY, 18, dt);
        }

        // Limb animations
        const swing = moving ? Math.sin(walkPhase) * (sprinting ? 0.72 : 0.45) : 0;
        playerRig.leftLeg.rotation.x = swing;
        playerRig.rightLeg.rotation.x = -swing;
        playerRig.leftArm.rotation.x = -swing * 0.85;
        playerRig.rightArm.rotation.x = swing * 0.85;
        playerRig.group.position.set(posX, posY + 0.02, posZ);
        playerRig.group.rotation.y = rotY;

        if (cameraMode === 'first') {
          playerRig.group.visible = false;
          _camGoal.set(posX, posY + 1.66, posZ);
          camera.position.lerp(_camGoal, 1 - Math.exp(-20 * dt));
          camera.lookAt(
            posX + Math.sin(camYaw) * Math.cos(camPitch) * 16,
            posY + 1.66 - Math.sin(camPitch) * 16,
            posZ + Math.cos(camYaw) * Math.cos(camPitch) * 16,
          );
        } else {
          playerRig.group.visible = true;
          const desiredDist = p.activeInteriorId ? 3.8 : 6.4;
          const pivotY = posY + 1.48;
          _targetPos.set(posX, pivotY, posZ);
          _camGoal.set(
            posX - Math.sin(camYaw) * Math.cos(camPitch) * desiredDist,
            posY + (p.activeInteriorId ? 2.05 : 2.28) + Math.sin(camPitch) * desiredDist * 0.72,
            posZ - Math.cos(camYaw) * Math.cos(camPitch) * desiredDist,
          );
          resolveCameraPosition(
            posX,
            pivotY,
            posZ,
            _camGoal.x,
            _camGoal.y,
            _camGoal.z,
            p.activeInteriorId,
            _vec3,
          );
          const safeDist = _vec3.distanceTo(_targetPos);
          const dampLambda = safeDist < camDistSmooth ? 24 : 6.5;
          camDistSmooth = THREE.MathUtils.damp(camDistSmooth, safeDist, dampLambda, dt);
          const ratio = safeDist > 0.05 ? Math.min(1, camDistSmooth / safeDist) : 1;
          camera.position.set(
            posX + (_vec3.x - posX) * ratio,
            pivotY + (_vec3.y - pivotY) * ratio,
            posZ + (_vec3.z - posZ) * ratio,
          );
          camera.lookAt(_targetPos);
        }
      }

      // Shadow frustum follows player for crisp shadows anywhere in the city
      sunLight.target.position.set(posX, 0, posZ);

      // Update remote multiplayer players (filtered by matching interiorId!)
      const visibleRemotes = p.remotePlayers.filter((rp) => (rp.interiorId || null) === (p.activeInteriorId || null));
      const activeIds = new Set(visibleRemotes.map((rp) => rp.charId));
      remoteRigs.forEach((entry, cid) => {
        if (!activeIds.has(cid)) {
          scene.remove(entry.rig.group);
          if (entry.vehRig) scene.remove(entry.vehRig.group);
          remoteRigs.delete(cid);
        }
      });

      visibleRemotes.forEach((rp) => {
        let entry = remoteRigs.get(rp.charId);
        if (!entry) {
          const rig = buildCharacterModel(rp.appearance);
          const label = createNameplateSprite(rp.name, '#a78bfa');
          label.position.y = 2.45;
          rig.group.add(label);
          scene.add(rig.group);
          entry = {
            rig,
            vehRig: null,
            vehModel: null,
            targetX: rp.x,
            targetZ: rp.z,
            targetRotY: rp.rotY,
            curX: rp.x,
            curZ: rp.z,
            curRotY: rp.rotY,
            label,
          };
          remoteRigs.set(rp.charId, entry);
        }
        entry.targetX = rp.x;
        entry.targetZ = rp.z;
        entry.targetRotY = rp.rotY;
        entry.curX = THREE.MathUtils.damp(entry.curX, entry.targetX, 10, dt);
        entry.curZ = THREE.MathUtils.damp(entry.curZ, entry.targetZ, 10, dt);
        entry.curRotY = THREE.MathUtils.damp(entry.curRotY, entry.targetRotY, 10, dt);

        if (rp.vehicleModelId) {
          entry.rig.group.visible = false;
          if (entry.vehModel !== rp.vehicleModelId) {
            if (entry.vehRig) scene.remove(entry.vehRig.group);
            const vdef = VEHICLE_CATALOG.find((v) => v.id === rp.vehicleModelId) || VEHICLE_CATALOG[0];
            entry.vehRig = buildVehicleModel(vdef, rp.vehicleColor || vdef.defaultColor, 0, false);
            scene.add(entry.vehRig.group);
            entry.vehModel = rp.vehicleModelId;
          }
          if (entry.vehRig) {
            entry.vehRig.group.position.set(entry.curX, 0.02, entry.curZ);
            entry.vehRig.group.rotation.y = entry.curRotY;
            entry.vehRig.headlights.color.set(rp.vehicleLights ? '#fef3c7' : '#334155');
          }
        } else {
          if (entry.vehRig) {
            scene.remove(entry.vehRig.group);
            entry.vehRig = null;
            entry.vehModel = null;
          }
          entry.rig.group.visible = true;
          entry.rig.group.position.set(entry.curX, 0.02, entry.curZ);
          entry.rig.group.rotation.y = entry.curRotY;
          const sw = rp.moving ? Math.sin(elapsed * (rp.sprinting ? 13 : 8.5)) * 0.48 : 0;
          entry.rig.leftLeg.rotation.x = sw;
          entry.rig.rightLeg.rotation.x = -sw;
          entry.rig.leftArm.rotation.x = -sw * 0.8;
          entry.rig.rightArm.rotation.x = sw * 0.8;
        }
      });

      // Throttled HUD telemetry callback
      if (elapsed - lastTelemetry > 0.08) {
        lastTelemetry = elapsed;
        const cv = currentVehId ? spawnedVehicles.get(currentVehId) : null;
        const curInt = findActiveInterior();
        const zone = getSpeedLimitAt(posX, posZ);
        let nearestSigColor: SignalColor | null = null;
        if (!curInt && cv) {
          for (const sig of SIGNAL_INTERSECTIONS) {
            if (Math.hypot(posX - sig.x, posZ - sig.z) < 22) {
              const axis = Math.abs(Math.sin(rotY)) > Math.abs(Math.cos(rotY)) ? 'ew' : 'ns';
              nearestSigColor = getTrafficSignalState(Date.now() / 1000, sig.offsetSec, axis).car;
              break;
            }
          }
        }
        p.onTelemetry({
          x: posX,
          y: posY,
          z: posZ,
          rotY,
          speedKmh: cv ? Math.round(Math.abs(vehSpeed) * 3.6) : 0,
          inVehicle: Boolean(cv),
          vehicleLabel: cv?.label || null,
          vehicleFuel: cv ? Math.round(cv.fuel) : 0,
          vehicleCondition: cv ? Math.round(cv.condition) : 100,
          vehicleLights: vehLightsOn,
          nearbyPoi: findNearbyPoi(),
          nearbyNpc: findNearbyNpc(),
          nearbyDoor: findNearbyDoor(),
          nearbyInteriorExit: curInt && Math.hypot(curInt.interiorDoorX - posX, curInt.interiorDoorZ - posZ) < 3.4 ? curInt : null,
          nearbyInteriorAction:
            curInt &&
            curInt.actionModal &&
            (() => {
              const st = INTERIOR_LAYOUTS[curInt.id]?.actionStation;
              return Boolean(
                st && Math.hypot(curInt.interiorOriginX + st.x - posX, curInt.interiorOriginZ + st.z - posZ) < 3.6,
              );
            })()
              ? curInt
              : null,
          nearbyCameraSpot: findNearbyCameraSpot(),
          activeInteriorId: curInt?.id || null,
          activeInteriorName: curInt?.name || null,
          speedLimitKmh: zone.limitKmh,
          roadLabel: curInt ? curInt.name : zone.roadLabel,
          signalColor: nearestSigColor,
          cameraMode,
          pointerLocked,
        });
      }

      // Throttled WebSocket multiplayer sync
      if (p.mode === 'play' && elapsed - lastBroadcast > 0.12) {
        lastBroadcast = elapsed;
        const cv = currentVehId ? spawnedVehicles.get(currentVehId) : null;
        p.onMoveBroadcast({
          x: posX,
          y: posY,
          z: posZ,
          rotY,
          moving,
          sprinting,
          vehicleId: currentVehId,
          vehicleModelId: cv?.modelId || null,
          vehicleColor: cv?.color || null,
          vehicleLights: vehLightsOn,
          interiorId: p.activeInteriorId || null,
        });
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      soundEngine.updateEngine(false, 0);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('contextmenu', onContextMenu);
      window.removeEventListener('resize', onResize);
      city.interiorStreamer.unload();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={mountRef} className="w-full h-full relative overflow-hidden" />;
}
