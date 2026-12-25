import * as THREE from 'three';
import { CharacterAppearance } from '../shared/types';
import { VehicleDef } from '../shared/worldData';
import { createContactShadowTexture, createNameplateSprite, createRoadSignTexture } from './textures';

let sharedShadowTex: THREE.CanvasTexture | null = null;
function getShadowTex(): THREE.CanvasTexture {
  if (!sharedShadowTex) sharedShadowTex = createContactShadowTexture();
  return sharedShadowTex;
}

export interface CharacterRig {
  group: THREE.Group;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  headGroup: THREE.Object3D;
}

export function buildCharacterModel(appearance: CharacterAppearance): CharacterRig {
  const group = new THREE.Group();
  const widthScale = appearance.build === 'athletic' ? 1.12 : appearance.build === 'slim' ? 0.88 : 1.0;

  const skinMat = new THREE.MeshStandardMaterial({ color: appearance.skinColor, roughness: 0.72, metalness: 0.02 });
  const jacketMat = new THREE.MeshStandardMaterial({ color: appearance.jacketColor, roughness: 0.68, metalness: 0.08 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: appearance.pantsColor, roughness: 0.82, metalness: 0.04 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: appearance.shoeColor, roughness: 0.55, metalness: 0.12 });
  const hairMat = new THREE.MeshStandardMaterial({ color: appearance.hairColor, roughness: 0.65, metalness: 0.08 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: appearance.eyeColor, roughness: 0.25, metalness: 0.1 });

  // Contact shadow disc
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.1, 1.1),
    new THREE.MeshBasicMaterial({ map: getShadowTex(), transparent: true, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  group.add(shadow);

  // Legs (pivoted at hip y = 0.82)
  const makeLeg = (xOff: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(xOff, 0.82, 0);
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.68, 0.2), pantsMat);
    leg.position.y = -0.34;
    leg.castShadow = true;
    pivot.add(leg);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 0.29), shoeMat);
    shoe.position.set(0, -0.75, 0.04);
    shoe.castShadow = true;
    pivot.add(shoe);
    group.add(pivot);
    return pivot;
  };
  const leftLeg = makeLeg(-0.13);
  const rightLeg = makeLeg(0.13);

  const shirtMat = new THREE.MeshStandardMaterial({ color: appearance.shirtColor || '#f1f5f9', roughness: 0.72, metalness: 0.02 });
  // Torso & jacket collar
  const torso = new THREE.Mesh(
    new THREE.BoxGeometry(0.48 * widthScale, 0.6, 0.28),
    jacketMat,
  );
  torso.position.y = 1.12;
  torso.castShadow = true;
  group.add(torso);

  // Inner shirt front panel
  const shirtPanel = new THREE.Mesh(
    new THREE.BoxGeometry(0.2 * widthScale, 0.56, 0.04),
    shirtMat,
  );
  shirtPanel.position.set(0, 1.12, 0.135);
  group.add(shirtPanel);

  // Chain necklace (from Clothing Store)
  if (appearance.chain && appearance.chain !== 'none') {
    const cColor = appearance.chain === 'gold' ? '#facc15' : appearance.chain === 'violet' ? '#a855f7' : '#cbd5e1';
    const chainMesh = new THREE.Mesh(
      new THREE.TorusGeometry(0.11, 0.016, 6, 16, Math.PI),
      new THREE.MeshStandardMaterial({ color: cColor, roughness: 0.22, metalness: 0.92 }),
    );
    chainMesh.rotation.z = Math.PI;
    chainMesh.position.set(0, 1.38, 0.13);
    group.add(chainMesh);
  }

  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.17, 0.1, 12),
    jacketMat,
  );
  collar.position.y = 1.43;
  group.add(collar);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.12, 10), skinMat);
  neck.position.y = 1.48;
  group.add(neck);

  // Arms (pivoted at shoulder)
  const makeArm = (xOff: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(xOff, 1.38, 0);
    const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.44, 0.16), jacketMat);
    sleeve.position.y = -0.22;
    sleeve.castShadow = true;
    pivot.add(sleeve);
    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.13), skinMat);
    hand.position.y = -0.51;
    pivot.add(hand);
    group.add(pivot);
    return pivot;
  };
  const leftArm = makeArm(-0.33 * widthScale);
  const rightArm = makeArm(0.33 * widthScale);

  // Wristwatch (Clothing Store)
  if (appearance.watch && appearance.watch !== 'none') {
    const wColor = appearance.watch === 'gold' ? '#eab308' : appearance.watch === 'sport' ? '#0ea5e9' : '#1e293b';
    const watchMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.165, 0.055, 0.165),
      new THREE.MeshStandardMaterial({ color: wColor, roughness: 0.25, metalness: 0.85 }),
    );
    watchMesh.position.set(0, -0.44, 0);
    leftArm.add(watchMesh);
  }
  // Ring jewelry
  if (appearance.jewelry === 'ring') {
    const ringMesh = new THREE.Mesh(
      new THREE.TorusGeometry(0.03, 0.008, 6, 12),
      new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.2, metalness: 0.9 }),
    );
    ringMesh.position.set(0, -0.54, 0.06);
    rightArm.add(ringMesh);
  }

  // Head group
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.66, 0);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.32, 0.28), skinMat);
  head.castShadow = true;
  headGroup.add(head);

  // Eyes (+Z is face front)
  const eyeGeo = new THREE.BoxGeometry(0.045, 0.045, 0.02);
  const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
  eyeL.position.set(-0.07, 0.02, 0.145);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.07;
  headGroup.add(eyeL, eyeR);

  // Hair styles
  const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.11, 0.31), hairMat);
  hairTop.position.y = 0.16;
  headGroup.add(hairTop);

  if (appearance.hairStyle === 1 || appearance.gender === 'female') {
    const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.36, 0.12), hairMat);
    hairBack.position.set(0, -0.02, -0.11);
    headGroup.add(hairBack);
  } else if (appearance.hairStyle === 2) {
    const quiff = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.09, 0.16), hairMat);
    quiff.position.set(0, 0.22, 0.1);
    headGroup.add(quiff);
  } else if (appearance.hairStyle === 3) {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), hairMat);
    bun.position.set(0, 0.18, -0.18);
    headGroup.add(bun);
  }

  // Store-bought Hats
  const activeHat = appearance.hat && appearance.hat !== 'none'
    ? appearance.hat
    : appearance.accessory === 'cap'
      ? 'cap'
      : 'none';
  if (activeHat === 'cap') {
    const capMat = new THREE.MeshStandardMaterial({ color: appearance.hatColor || '#8b5cf6', roughness: 0.65 });
    const dome = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.12, 0.32), capMat);
    dome.position.set(0, 0.19, 0);
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.03, 0.16), capMat);
    brim.position.set(0, 0.13, 0.2);
    headGroup.add(dome, brim);
  } else if (activeHat === 'beanie') {
    const bMat = new THREE.MeshStandardMaterial({ color: appearance.hatColor || '#1e293b', roughness: 0.85 });
    const beanie = new THREE.Mesh(new THREE.SphereGeometry(0.185, 12, 10), bMat);
    beanie.scale.set(1, 0.72, 1);
    beanie.position.set(0, 0.16, 0);
    headGroup.add(beanie);
  } else if (activeHat === 'fedora') {
    const fMat = new THREE.MeshStandardMaterial({ color: appearance.hatColor || '#44403c', roughness: 0.78 });
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.03, 14), fMat);
    brim.position.set(0, 0.17, 0);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.14, 12), fMat);
    crown.position.set(0, 0.25, 0);
    headGroup.add(brim, crown);
  }

  // Store-bought Glasses
  const activeGlasses = appearance.glasses && appearance.glasses !== 'none'
    ? appearance.glasses
    : appearance.accessory === 'glasses'
      ? 'classic'
      : 'none';
  if (activeGlasses !== 'none') {
    const gCol = activeGlasses === 'cyber' ? '#a855f7' : activeGlasses === 'aviator' ? '#f59e0b' : (appearance.glassesColor || '#111827');
    const frameMat = new THREE.MeshStandardMaterial({ color: gCol, roughness: 0.22, metalness: 0.82 });
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.27, activeGlasses === 'cyber' ? 0.085 : 0.068, 0.04), frameMat);
    glass.position.set(0, 0.02, 0.155);
    headGroup.add(glass);
  }

  // Earrings jewelry
  if (appearance.jewelry === 'earrings') {
    const eMat = new THREE.MeshStandardMaterial({ color: '#f472b6', roughness: 0.2, metalness: 0.9 });
    const eL = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), eMat);
    eL.position.set(-0.16, -0.02, 0.02);
    const eR = eL.clone();
    eR.position.x = 0.16;
    headGroup.add(eL, eR);
  }

  // Extra Accessories
  if (appearance.accessory === 'headphones') {
    const hpMat = new THREE.MeshStandardMaterial({ color: '#ec4899', roughness: 0.4, metalness: 0.4 });
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.022, 8, 16, Math.PI), hpMat);
    band.position.y = 0.06;
    const cupL = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.04, 10), hpMat);
    cupL.rotation.z = Math.PI / 2;
    cupL.position.set(-0.17, 0.02, 0);
    const cupR = cupL.clone();
    cupR.position.x = 0.17;
    headGroup.add(band, cupL, cupR);
  } else if (appearance.accessory === 'bag') {
    const bagMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.8 });
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.42, 0.16), bagMat);
    bag.position.set(0, 1.15, -0.2);
    bag.castShadow = true;
    group.add(bag);
  }

  group.add(headGroup);

  return { group, leftLeg, rightLeg, leftArm, rightArm, headGroup };
}

export interface VehicleRig {
  group: THREE.Group;
  wheels: THREE.Object3D[];
  headlights: THREE.MeshBasicMaterial;
  tailLights: THREE.MeshBasicMaterial;
  lightbarRed?: THREE.MeshBasicMaterial;
  lightbarBlue?: THREE.MeshBasicMaterial;
}

export function buildVehicleModel(
  def: VehicleDef,
  color: string,
  wheelStyle = 0,
  spoiler = false,
): VehicleRig {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.3,
    metalness: 0.55,
    clearcoat: 0.85,
    clearcoatRoughness: 0.18,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#1f2330', roughness: 0.72, metalness: 0.2 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#25324d',
    roughness: 0.12,
    metalness: 0.85,
    transparent: true,
    opacity: 0.82,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#151519', roughness: 0.9, metalness: 0.05 });
  const rimColors = ['#cbd5e1', '#f59e0b', '#a855f7'];
  const rimMat = new THREE.MeshStandardMaterial({
    color: rimColors[wheelStyle % rimColors.length],
    roughness: 0.25,
    metalness: 0.85,
  });

  // Ground contact shadow
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(def.width * 1.35, def.length * 1.25),
    new THREE.MeshBasicMaterial({ map: getShadowTex(), transparent: true, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  group.add(shadow);

  const lowerH = def.bodyStyle === 'bus' ? 1.05 : def.bodyStyle === 'truck' ? 0.82 : def.bodyStyle === 'suv' ? 0.68 : 0.52;
  const wheelR = def.bodyStyle === 'truck' || def.bodyStyle === 'bus' ? 0.44 : def.bodyStyle === 'suv' ? 0.38 : 0.33;
  const bodyY = wheelR + lowerH * 0.5;

  // Main chassis
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(def.width, lowerH, def.length), bodyMat);
  chassis.position.y = bodyY;
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  group.add(chassis);

  // Lower skirt/bumpers
  const bumperGeo = new THREE.BoxGeometry(def.width * 1.01, 0.2, def.length * 1.01);
  const bumper = new THREE.Mesh(bumperGeo, trimMat);
  bumper.position.y = wheelR + 0.06;
  group.add(bumper);

  // Cabin / greenhouse
  if (def.bodyStyle === 'truck') {
    const cab = new THREE.Mesh(new THREE.BoxGeometry(def.width * 0.94, 0.95, def.length * 0.32), bodyMat);
    cab.position.set(0, bodyY + lowerH * 0.5 + 0.42, def.length * 0.28);
    cab.castShadow = true;
    group.add(cab);
    const cargoMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.65, metalness: 0.25 });
    const cargo = new THREE.Mesh(new THREE.BoxGeometry(def.width * 0.98, 1.55, def.length * 0.62), cargoMat);
    cargo.position.set(0, bodyY + lowerH * 0.5 + 0.72, -def.length * 0.16);
    cargo.castShadow = true;
    group.add(cargo);
    const wind = new THREE.Mesh(new THREE.BoxGeometry(def.width * 0.88, 0.48, def.length * 0.33), glassMat);
    wind.position.set(0, bodyY + lowerH * 0.5 + 0.5, def.length * 0.28);
    group.add(wind);
  } else if (def.bodyStyle === 'bus') {
    const upper = new THREE.Mesh(new THREE.BoxGeometry(def.width * 0.97, 1.25, def.length * 0.98), bodyMat);
    upper.position.set(0, bodyY + lowerH * 0.5 + 0.58, 0);
    upper.castShadow = true;
    group.add(upper);
    const winBand = new THREE.Mesh(new THREE.BoxGeometry(def.width * 0.99, 0.7, def.length * 0.95), glassMat);
    winBand.position.set(0, bodyY + lowerH * 0.5 + 0.62, 0.04);
    group.add(winBand);
  } else {
    const cabLen = def.bodyStyle === 'suv' || def.bodyStyle === 'ambulance' ? def.length * 0.72 : def.bodyStyle === 'coupe' ? def.length * 0.46 : def.length * 0.54;
    const cabH = def.bodyStyle === 'ambulance' ? 1.1 : def.bodyStyle === 'suv' ? 0.68 : 0.52;
    const cabZ = def.bodyStyle === 'coupe' ? -0.18 : def.bodyStyle === 'ambulance' ? -0.35 : -0.1;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(def.width * 0.86, cabH, cabLen), glassMat);
    cabin.position.set(0, bodyY + lowerH * 0.5 + cabH * 0.45, cabZ);
    cabin.castShadow = true;
    group.add(cabin);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(def.width * 0.84, 0.08, cabLen * 0.92), bodyMat);
    roof.position.set(0, bodyY + lowerH * 0.5 + cabH * 0.9, cabZ);
    roof.castShadow = true;
    group.add(roof);
  }

  // Optional spoiler
  if (spoiler || def.bodyStyle === 'coupe') {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(def.width * 0.92, 0.07, 0.28), trimMat);
    wing.position.set(0, bodyY + lowerH * 0.5 + 0.24, -def.length * 0.45);
    const strutGeo = new THREE.BoxGeometry(0.08, 0.26, 0.14);
    const sL = new THREE.Mesh(strutGeo, trimMat);
    sL.position.set(-def.width * 0.3, bodyY + lowerH * 0.5 + 0.11, -def.length * 0.45);
    const sR = sL.clone();
    sR.position.x = def.width * 0.3;
    group.add(wing, sL, sR);
  }

  // Lights (+Z is forward)
  const headlights = new THREE.MeshBasicMaterial({ color: '#fef3c7' });
  const tailLights = new THREE.MeshBasicMaterial({ color: '#ef4444' });
  const hlGeo = new THREE.BoxGeometry(0.38, 0.14, 0.06);
  const hlL = new THREE.Mesh(hlGeo, headlights);
  hlL.position.set(-def.width * 0.32, bodyY + 0.06, def.length * 0.502);
  const hlR = hlL.clone();
  hlR.position.x = def.width * 0.32;
  const tlL = new THREE.Mesh(hlGeo, tailLights);
  tlL.position.set(-def.width * 0.32, bodyY + 0.08, -def.length * 0.502);
  const tlR = tlL.clone();
  tlR.position.x = def.width * 0.32;
  group.add(hlL, hlR, tlL, tlR);

  // Police / EMS lightbar
  let lightbarRed: THREE.MeshBasicMaterial | undefined;
  let lightbarBlue: THREE.MeshBasicMaterial | undefined;
  if (def.bodyStyle === 'police' || def.bodyStyle === 'ambulance') {
    lightbarRed = new THREE.MeshBasicMaterial({ color: '#ef4444' });
    lightbarBlue = new THREE.MeshBasicMaterial({ color: '#38bdf8' });
    const barY = def.bodyStyle === 'ambulance' ? bodyY + lowerH * 0.5 + 1.05 : bodyY + lowerH * 0.5 + 0.54;
    const red = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.18), lightbarRed);
    red.position.set(-0.24, barY, 0.1);
    const blue = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.18), lightbarBlue);
    blue.position.set(0.24, barY, 0.1);
    group.add(red, blue);
  }

  // Wheels
  const wheels: THREE.Object3D[] = [];
  const wheelZ = def.length * 0.32;
  const wheelX = def.width * 0.49;
  const tireGeo = new THREE.CylinderGeometry(wheelR, wheelR, 0.24, 14);
  tireGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(wheelR * 0.58, wheelR * 0.58, 0.26, 8);
  rimGeo.rotateZ(Math.PI / 2);

  [
    [-wheelX, wheelZ],
    [wheelX, wheelZ],
    [-wheelX, -wheelZ],
    [wheelX, -wheelZ],
  ].forEach(([wx, wz]) => {
    const wGroup = new THREE.Group();
    wGroup.position.set(wx, wheelR, wz);
    wGroup.add(new THREE.Mesh(tireGeo, tireMat));
    wGroup.add(new THREE.Mesh(rimGeo, rimMat));
    group.add(wGroup);
    wheels.push(wGroup);
  });

  return { group, wheels, headlights, tailLights, lightbarRed, lightbarBlue };
}

export function buildTreeModel(variant: 'green' | 'blossom' | 'sunset' = 'green'): THREE.Group {
  const group = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#4c3a32', roughness: 0.92, metalness: 0.02 });
  const leafColors =
    variant === 'blossom'
      ? ['#f4a7b9', '#e588a4', '#fcc2d4']
      : variant === 'sunset'
        ? ['#5d7c49', '#7b8948', '#46643a']
        : ['#3f6e4b', '#528557', '#2f593b'];

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 3.2, 7), trunkMat);
  trunk.position.y = 1.6;
  trunk.castShadow = true;
  group.add(trunk);

  const offsets = [
    [0, 4.1, 0, 1.55],
    [0.8, 3.55, 0.4, 1.05],
    [-0.75, 3.6, -0.35, 1.12],
    [0.2, 3.45, -0.78, 0.95],
  ];
  offsets.forEach(([x, y, z, r], i) => {
    const mat = new THREE.MeshStandardMaterial({
      color: leafColors[i % leafColors.length],
      roughness: 0.85,
      metalness: 0.02,
    });
    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), mat);
    puff.position.set(x, y, z);
    puff.castShadow = true;
    puff.receiveShadow = true;
    group.add(puff);
  });
  return group;
}

export function buildStreetLamp(): { group: THREE.Group; bulbMat: THREE.MeshBasicMaterial } {
  const group = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: '#2b2836', roughness: 0.5, metalness: 0.65 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 6.2, 8), poleMat);
  pole.position.y = 3.1;
  pole.castShadow = true;
  group.add(pole);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.12, 0.12), poleMat);
  arm.position.set(0.65, 6.1, 0);
  group.add(arm);

  const bulbMat = new THREE.MeshBasicMaterial({ color: '#ffbe6b' });
  const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.1, 0.24), bulbMat);
  bulb.position.set(1.12, 6.02, 0);
  group.add(bulb);

  return { group, bulbMat };
}

export function buildBusStop(): THREE.Group {
  const group = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: '#332f3f', roughness: 0.45, metalness: 0.7 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#93c5fd',
    transparent: true,
    opacity: 0.28,
    roughness: 0.12,
    metalness: 0.5,
  });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#7c553b', roughness: 0.85 });

  const roof = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.16, 2.2), frameMat);
  roof.position.y = 2.75;
  roof.castShadow = true;
  group.add(roof);

  [-2.35, 2.35].forEach((px) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.75, 0.12), frameMat);
    post.position.set(px, 1.375, -0.9);
    post.castShadow = true;
    group.add(post);
  });

  const backGlass = new THREE.Mesh(new THREE.BoxGeometry(4.65, 2.2, 0.06), glassMat);
  backGlass.position.set(0, 1.45, -0.9);
  group.add(backGlass);

  const bench = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.12, 0.48), woodMat);
  bench.position.set(0, 0.52, -0.42);
  group.add(bench);

  return group;
}

export interface TrafficLightRig {
  group: THREE.Group;
  redMat: THREE.MeshBasicMaterial;
  yellowMat: THREE.MeshBasicMaterial;
  greenMat: THREE.MeshBasicMaterial;
  pedRedMat: THREE.MeshBasicMaterial;
  pedGreenMat: THREE.MeshBasicMaterial;
}

export function buildTrafficLightRig(): TrafficLightRig {
  const group = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: '#27272a', roughness: 0.45, metalness: 0.7 });
  const housingMat = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.55, metalness: 0.5 });

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 5.2, 8), poleMat);
  pole.position.y = 2.6;
  pole.castShadow = true;
  group.add(pole);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 0.14), poleMat);
  arm.position.set(1.25, 4.95, 0);
  group.add(arm);

  // Car signal head facing +Z and -Z (mounted on cantilever)
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.56, 1.48, 0.44), housingMat);
  head.position.set(2.3, 4.6, 0);
  group.add(head);

  const redMat = new THREE.MeshBasicMaterial({ color: '#450a0a' });
  const yellowMat = new THREE.MeshBasicMaterial({ color: '#422006' });
  const greenMat = new THREE.MeshBasicMaterial({ color: '#052e16' });

  const bulbGeo = new THREE.CircleGeometry(0.16, 14);
  const ys = [5.05, 4.6, 4.15];
  const mats = [redMat, yellowMat, greenMat];
  ys.forEach((y, i) => {
    const f = new THREE.Mesh(bulbGeo, mats[i]);
    f.position.set(2.3, y, 0.23);
    group.add(f);
    const b = new THREE.Mesh(bulbGeo, mats[i]);
    b.rotation.y = Math.PI;
    b.position.set(2.3, y, -0.23);
    group.add(b);
  });

  // Pedestrian signal head on pole facing +X and -X
  const pedBox = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.72, 0.36), housingMat);
  pedBox.position.set(0, 2.55, 0.24);
  group.add(pedBox);

  const pedRedMat = new THREE.MeshBasicMaterial({ color: '#dc2626' });
  const pedGreenMat = new THREE.MeshBasicMaterial({ color: '#052e16' });
  const pGeo = new THREE.CircleGeometry(0.11, 10);
  const pTop = new THREE.Mesh(pGeo, pedRedMat);
  pTop.position.set(0, 2.72, 0.43);
  const pBot = new THREE.Mesh(pGeo, pedGreenMat);
  pBot.position.set(0, 2.38, 0.43);
  group.add(pTop, pBot);

  return { group, redMat, yellowMat, greenMat, pedRedMat, pedGreenMat };
}

const signTextureCache = new Map<string, THREE.CanvasTexture>();
export function buildRoadSignMesh(kind: string): THREE.Group {
  const group = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.4, metalness: 0.75 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 3.0, 8), poleMat);
  pole.position.y = 1.5;
  pole.castShadow = true;
  group.add(pole);

  let tex = signTextureCache.get(kind);
  if (!tex) {
    tex = createRoadSignTexture(kind);
    signTextureCache.set(kind, tex);
  }
  const faceMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide });
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 0.88), faceMat);
  plate.position.set(0, 2.85, 0.05);
  group.add(plate);

  const backMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.55, metalness: 0.5 });
  const back = new THREE.Mesh(new THREE.CircleGeometry(0.36, 12), backMat);
  back.rotation.y = Math.PI;
  back.position.set(0, 2.85, 0.01);
  group.add(back);

  return group;
}

export function buildSpeedCameraModel(active = true, faulty = false, speedLimit = 60): THREE.Group {
  const group = new THREE.Group();
  const concreteMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.9, metalness: 0.05 });
  const poleMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.42, metalness: 0.72 });
  const darkHousingMat = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.38, metalness: 0.65 });
  const warnOrangeMat = new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.45, metalness: 0.25 });
  const warnWhiteMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.55, metalness: 0.1 });

  // Heavy bolted concrete plinth (flush at y=0)
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.24, 0.92), concreteMat);
  plinth.position.y = 0.12;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.12, 10), darkHousingMat);
  flange.position.y = 0.28;
  group.add(flange);

  // Tapered mast with reflective warning bands
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.115, 2.75, 10), poleMat);
  mast.position.y = 1.65;
  mast.castShadow = true;
  group.add(mast);

  [0.85, 1.35, 1.85].forEach((by, i) => {
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.112 - i * 0.006, 0.116 - i * 0.006, 0.18, 10),
      i % 2 === 0 ? warnOrangeMat : warnWhiteMat,
    );
    band.position.y = by;
    group.add(band);
  });

  // Side battery/controller cabinet
  const cab = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.52, 0.26), darkHousingMat);
  cab.position.set(-0.22, 1.4, -0.04);
  cab.castShadow = true;
  group.add(cab);

  // Dual-lens radar housing + sun visor hood
  const head = new THREE.Group();
  head.position.set(0, 2.95, 0.08);
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.44, 0.46), darkHousingMat);
  box.castShadow = true;
  head.add(box);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.09, 0.49), warnOrangeMat);
  stripe.position.y = -0.15;
  head.add(stripe);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.05, 0.22), poleMat);
  visor.position.set(0, 0.23, 0.28);
  visor.rotation.x = 0.15;
  head.add(visor);

  // Dual optical lenses (left main camera + right IR flash)
  const lensColor = faulty ? '#f59e0b' : active ? '#38bdf8' : '#475569';
  const lensMat = new THREE.MeshBasicMaterial({ color: lensColor });
  const mainLens = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.115, 0.14, 14), lensMat);
  mainLens.rotation.x = Math.PI / 2;
  mainLens.position.set(-0.13, 0.03, 0.25);
  const irLens = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.075, 0.12, 12), new THREE.MeshBasicMaterial({ color: faulty ? '#ef4444' : active ? '#e0f2fe' : '#334155' }));
  irLens.rotation.x = Math.PI / 2;
  irLens.position.set(0.15, 0.04, 0.24);
  head.add(mainLens, irLens);

  // Top status strobe LED
  const ledColor = faulty ? '#f59e0b' : active ? '#22c55e' : '#ef4444';
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), new THREE.MeshBasicMaterial({ color: ledColor }));
  led.position.set(0.2, 0.28, -0.05);
  head.add(led);

  // Solar panel mounted slightly tilted behind
  const solar = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.04, 0.36), new THREE.MeshStandardMaterial({ color: '#1e3a8a', roughness: 0.2, metalness: 0.6 }));
  solar.position.set(0, 0.34, -0.32);
  solar.rotation.x = -0.45;
  head.add(solar);
  group.add(head);

  // Mini speed limit plate attached below head
  const speedKey = `speed_${speedLimit <= 50 ? 50 : speedLimit <= 60 ? 60 : speedLimit <= 70 ? 70 : 80}`;
  let tex = signTextureCache.get(speedKey);
  if (!tex) {
    tex = createRoadSignTexture(speedKey);
    signTextureCache.set(speedKey, tex);
  }
  const plate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.58, 0.58),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide }),
  );
  plate.position.set(0.42, 2.32, 0.1);
  group.add(plate);

  return group;
}

export function buildCameraSpotPadModel(spotNumber: number, speedLimit: number): THREE.Group {
  const group = new THREE.Group();
  const padMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.85, metalness: 0.12 });
  const borderMat = new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.65, side: THREE.DoubleSide });
  const stubMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.45, metalness: 0.7 });

  // Ground mounting slab
  const pad = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 1.4), padMat);
  pad.position.y = 0.04;
  pad.receiveShadow = true;
  group.add(pad);

  // Subtle square outline on ground so DPS officers immediately spot prepared sites
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.88, 1.05, 4), borderMat);
  ring.rotation.x = -Math.PI / 2;
  ring.rotation.z = Math.PI / 4;
  ring.position.y = 0.06;
  group.add(ring);

  // Empty steel socket anchor stub (hidden under camera plinth when mounted)
  const stub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.28, 8), stubMat);
  stub.name = 'emptyStub';
  stub.position.y = 0.14;
  group.add(stub);

  const label = createNameplateSprite(`Пост ДПС #${spotNumber} · ${speedLimit} км/ч`, '#38bdf8');
  label.name = 'emptyLabel';
  label.position.set(0, 1.9, 0);
  label.scale.set(2.1, 0.5, 1);
  group.add(label);

  return group;
}

export function buildBollardModel(): THREE.Group {
  const group = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.55, metalness: 0.5 });
  const stripeMat = new THREE.MeshBasicMaterial({ color: '#facc15' });
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.95, 10), baseMat);
  post.position.y = 0.475;
  post.castShadow = true;
  group.add(post);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.118, 0.16, 10), stripeMat);
  ring.position.y = 0.72;
  group.add(ring);
  return group;
}

export interface DoorRig {
  group: THREE.Group;
  hinge: THREE.Group;
  indicatorMat: THREE.MeshBasicMaterial;
}

export function buildDoorRig(w = 1.8, h = 2.6, frameColor = '#1e1b2e', accent = '#a855f7'): DoorRig {
  const group = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: frameColor, roughness: 0.5, metalness: 0.45 });
  const leafMat = new THREE.MeshStandardMaterial({ color: '#2e2740', roughness: 0.35, metalness: 0.4 });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#bae6fd', transparent: true, opacity: 0.32, roughness: 0.12, metalness: 0.5 });

  // Outer frame
  const top = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.22, 0.36), frameMat);
  top.position.set(0, h + 0.11, 0);
  const left = new THREE.Mesh(new THREE.BoxGeometry(0.18, h, 0.36), frameMat);
  left.position.set(-w / 2 - 0.08, h / 2, 0);
  const right = new THREE.Mesh(new THREE.BoxGeometry(0.18, h, 0.36), frameMat);
  right.position.set(w / 2 + 0.08, h / 2, 0);
  group.add(top, left, right);

  // Accent light strip above door
  const indicatorMat = new THREE.MeshBasicMaterial({ color: accent });
  const strip = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, 0.1, 0.12), indicatorMat);
  strip.position.set(0, h + 0.28, 0.14);
  group.add(strip);

  // Pivoted door leaf (hinged on left side)
  const hinge = new THREE.Group();
  hinge.position.set(-w / 2, 0, 0.02);
  const leaf = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.1), leafMat);
  leaf.position.set(w / 2, h / 2, 0);
  const win = new THREE.Mesh(new THREE.BoxGeometry(w * 0.65, h * 0.56, 0.12), glassMat);
  win.position.set(w / 2, h * 0.6, 0);
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.2), new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.85, roughness: 0.2 }));
  handle.position.set(w - 0.22, 1.12, 0.08);
  hinge.add(leaf, win, handle);
  group.add(hinge);

  // Subtle floor doormat glow
  const matGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(w + 0.8, 1.4),
    new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.22, side: THREE.DoubleSide }),
  );
  matGlow.rotation.x = -Math.PI / 2;
  matGlow.position.set(0, 0.03, 0.85);
  group.add(matGlow);

  return { group, hinge, indicatorMat };
}

