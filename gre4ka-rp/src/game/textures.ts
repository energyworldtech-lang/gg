import * as THREE from 'three';

function finalizeTex(canvas: HTMLCanvasElement, anisotropy: number, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, anisotropy || 4);
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export function createAsphaltTexture(anisotropy: number, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#3b3744';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle asphalt grain
  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 48 + Math.floor(Math.random() * 26);
    ctx.fillStyle = `rgba(${v},${v - 2},${v + 6},0.28)`;
    ctx.fillRect(x, y, 2, 2);
  }
  return finalizeTex(c, anisotropy, repeatX, repeatY);
}

export function createSidewalkTexture(anisotropy: number, repeatX = 2, repeatY = 2): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#686270';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(32, 28, 40, 0.35)';
  ctx.lineWidth = 3;
  for (let x = 0; x <= 256; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }
  for (let y = 0; y <= 256; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,245,235,0.06)' : 'rgba(20,16,28,0.07)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
  }
  return finalizeTex(c, anisotropy, repeatX, repeatY);
}

export function createFacadeTexture(
  baseColor: string,
  trimColor: string,
  litColor: string,
  cols: number,
  rows: number,
  anisotropy: number,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle floor bands
  const rowH = 512 / rows;
  const colW = 512 / cols;
  ctx.fillStyle = trimColor;
  for (let r = 0; r < rows; r++) {
    ctx.fillRect(0, r * rowH + rowH - 8, 512, 6);
  }

  // Stylized windows (some warmly lit for dusk atmosphere!)
  for (let r = 0; r < rows; r++) {
    for (let cl = 0; cl < cols; cl++) {
      const wx = cl * colW + colW * 0.2;
      const wy = r * rowH + rowH * 0.18;
      const ww = colW * 0.6;
      const wh = rowH * 0.56;
      // Window frame
      ctx.fillStyle = '#252131';
      ctx.fillRect(wx - 4, wy - 4, ww + 8, wh + 8);
      const isLit = Math.random() < 0.34;
      if (isLit) {
        const grad = ctx.createLinearGradient(wx, wy, wx, wy + wh);
        grad.addColorStop(0, litColor);
        grad.addColorStop(1, '#c86a3a');
        ctx.fillStyle = grad;
      } else {
        const grad = ctx.createLinearGradient(wx, wy, wx, wy + wh);
        grad.addColorStop(0, '#5a6b8c');
        grad.addColorStop(1, '#30344d');
        ctx.fillStyle = grad;
      }
      ctx.fillRect(wx, wy, ww, wh);
      // Mullion
      ctx.fillStyle = 'rgba(30,26,40,0.45)';
      ctx.fillRect(wx + ww / 2 - 2, wy, 4, wh);
    }
  }
  return finalizeTex(c, anisotropy);
}

export function createBrickTexture(anisotropy: number, repeatX = 2, repeatY = 2): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#6c4d49';
  ctx.fillRect(0, 0, 256, 256);

  const brickH = 24;
  const brickW = 56;
  for (let row = 0; row < 12; row++) {
    const offset = row % 2 === 0 ? 0 : brickW / 2;
    for (let col = -1; col < 6; col++) {
      const shade = Math.floor(Math.random() * 24) - 12;
      ctx.fillStyle = `rgb(${156 + shade}, ${84 + Math.floor(shade * 0.5)}, ${64 + Math.floor(shade * 0.4)})`;
      ctx.fillRect(col * brickW + offset + 2, row * brickH + 2, brickW - 4, brickH - 4);
    }
  }
  return finalizeTex(c, anisotropy, repeatX, repeatY);
}

export function createSignTexture(
  text: string,
  bgColor: string,
  textColor: string,
  borderColor: string,
  glow = false,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, 512, 160);

  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 10;
  if (glow) {
    ctx.shadowColor = borderColor;
    ctx.shadowBlur = 18;
  }
  ctx.strokeRect(14, 14, 484, 132);

  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 54px "Outfit", sans-serif';
  if (glow) {
    ctx.shadowColor = textColor;
    ctx.shadowBlur = 22;
  }
  ctx.fillText(text, 256, 84);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 10, 64, 64, 60);
  grad.addColorStop(0, 'rgba(10,8,16,0.55)');
  grad.addColorStop(0.6, 'rgba(10,8,16,0.22)');
  grad.addColorStop(1, 'rgba(10,8,16,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createNameplateSprite(text: string, subColor = '#a78bfa'): THREE.Sprite {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = 'rgba(16, 14, 24, 0.78)';
  ctx.beginPath();
  ctx.roundRect(12, 10, 232, 44, 12);
  ctx.fill();
  ctx.strokeStyle = subColor;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#f8f6fc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '600 22px "Manrope", sans-serif';
  ctx.fillText(text, 128, 33, 212);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.4, 0.6, 1);
  return sprite;
}

export function createRoadSignTexture(kind: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 256);

  if (kind.startsWith('speed_')) {
    const num = kind.replace('speed_', '');
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(128, 128, 114, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 24;
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.font = '800 96px "Outfit", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(num, 128, 134);
  } else if (kind === 'stop') {
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const px = 128 + Math.cos(a) * 114;
      const py = 128 + Math.sin(a) * 114;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 66px "Outfit", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('STOP', 128, 132);
  } else if (kind === 'yield') {
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(22, 34);
    ctx.lineTo(234, 34);
    ctx.lineTo(128, 226);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 22;
    ctx.stroke();
  } else if (kind === 'main_road') {
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(128, 12);
    ctx.lineTo(244, 128);
    ctx.lineTo(128, 244);
    ctx.lineTo(12, 128);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(128, 48);
    ctx.lineTo(208, 128);
    ctx.lineTo(128, 208);
    ctx.lineTo(48, 128);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'parking') {
    ctx.fillStyle = '#2563eb';
    ctx.beginPath();
    ctx.roundRect(22, 22, 212, 212, 24);
    ctx.fill();
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 148px "Outfit", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('P', 128, 136);
  } else if (kind === 'no_entry') {
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(128, 128, 114, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(42, 102, 172, 52);
  } else if (kind === 'crosswalk') {
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(20, 20, 216, 216);
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(128, 44);
    ctx.lineTo(212, 204);
    ctx.lineTo(44, 204);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(82 + i * 26, 178, 16, 22);
    }
    ctx.beginPath();
    ctx.arc(128, 104, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(120, 120, 16, 42);
  } else if (kind === 'info_hospital') {
    ctx.fillStyle = '#2563eb';
    ctx.beginPath();
    ctx.roundRect(22, 22, 212, 212, 22);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(54, 54, 148, 148);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(110, 72, 36, 112);
    ctx.fillRect(72, 110, 112, 36);
  } else {
    ctx.fillStyle = '#2563eb';
    ctx.beginPath();
    ctx.arc(128, 128, 114, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.moveTo(128, 198);
    ctx.lineTo(128, 72);
    ctx.moveTo(82, 118);
    ctx.lineTo(128, 66);
    ctx.lineTo(174, 118);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// === PROCEDURAL INTERIOR MATERIALS (Zero blazing-white surfaces!) ===
export function createInteriorTileTexture(
  baseColor: string,
  groutColor: string,
  anisotropy: number,
  repeatX = 4,
  repeatY = 4,
  checkerColor?: string,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const cells = 2;
  const step = 256 / cells;
  for (let r = 0; r < cells; r++) {
    for (let cl = 0; cl < cells; cl++) {
      ctx.fillStyle = checkerColor && (r + cl) % 2 === 1 ? checkerColor : baseColor;
      ctx.fillRect(cl * step, r * step, step, step);
      // Subtle tile tone variation
      ctx.fillStyle = (r + cl) % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)';
      ctx.fillRect(cl * step + 4, r * step + 4, step - 8, step - 8);
    }
  }
  // Subtle stone speckle
  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(15,15,20,0.05)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  ctx.strokeStyle = groutColor;
  ctx.lineWidth = 4;
  for (let i = 0; i <= cells; i++) {
    ctx.beginPath();
    ctx.moveTo(i * step, 0);
    ctx.lineTo(i * step, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i * step);
    ctx.lineTo(256, i * step);
    ctx.stroke();
  }
  return finalizeTex(c, anisotropy, repeatX, repeatY);
}

export function createWoodPanelTexture(
  baseColor: string,
  grainColor: string,
  anisotropy: number,
  repeatX = 2,
  repeatY = 1,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 256, 256);

  // Vertical planks/slats with subtle grain
  const planks = 8;
  const pw = 256 / planks;
  for (let p = 0; p < planks; p++) {
    ctx.fillStyle = p % 2 === 0 ? 'rgba(255,240,215,0.04)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(p * pw, 0, pw, 256);
    ctx.strokeStyle = grainColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p * pw, 0);
    ctx.lineTo(p * pw, 256);
    ctx.stroke();
  }
  ctx.fillStyle = grainColor;
  for (let i = 0; i < 42; i++) {
    ctx.globalAlpha = 0.08 + Math.random() * 0.1;
    const x = Math.random() * 256;
    ctx.fillRect(x, 0, 1 + Math.random() * 2, 256);
  }
  ctx.globalAlpha = 1;
  return finalizeTex(c, anisotropy, repeatX, repeatY);
}

export function createPlasterWallTexture(
  upperColor: string,
  lowerPanelColor: string,
  trimColor: string,
  anisotropy: number,
  repeatX = 3,
  repeatY = 1,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  // Upper matte plaster
  ctx.fillStyle = upperColor;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 700; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.035)';
    ctx.fillRect(Math.random() * 256, Math.random() * 170, 3, 3);
  }
  // Wainscoting / decorative lower panel (bottom 34%)
  ctx.fillStyle = lowerPanelColor;
  ctx.fillRect(0, 168, 256, 88);
  // Subtle recessed panel frames
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 3;
  for (let x = 12; x < 244; x += 64) {
    ctx.strokeRect(x, 182, 48, 52);
  }
  // Chair rail molding & baseboard
  ctx.fillStyle = trimColor;
  ctx.fillRect(0, 162, 256, 10);
  ctx.fillRect(0, 244, 256, 12);
  return finalizeTex(c, anisotropy, repeatX, repeatY);
}

export function createConcreteWallTexture(
  baseColor: string,
  seamColor: string,
  accentStripeColor: string,
  anisotropy: number,
  repeatX = 3,
  repeatY = 1,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 950; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.045)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  // Panel grid seams
  ctx.strokeStyle = seamColor;
  ctx.lineWidth = 3;
  for (let x = 0; x <= 256; x += 128) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, 128);
  ctx.lineTo(256, 128);
  ctx.stroke();
  // Accent stripe along mid-lower wall
  ctx.fillStyle = accentStripeColor;
  ctx.fillRect(0, 168, 256, 10);
  // Baseboard
  ctx.fillStyle = seamColor;
  ctx.fillRect(0, 242, 256, 14);
  return finalizeTex(c, anisotropy, repeatX, repeatY);
}

export function createInfoBoardTexture(title: string, accent: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 160;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#1f2330';
  ctx.fillRect(0, 0, 256, 160);
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 256, 28);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 16px "Manrope", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 128, 15);

  // Stylized document / notice cards
  const cards = [
    [16, 44, 68, 48, '#e8e2d5'],
    [94, 44, 68, 44, '#d9e3ec'],
    [172, 44, 68, 52, '#f0e2c8'],
    [16, 102, 106, 42, '#cfd8dc'],
    [134, 102, 106, 42, '#e2d9f3'],
  ] as const;
  for (const [x, y, w, h, col] of cards) {
    ctx.fillStyle = col;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = 'rgba(20,22,30,0.35)';
    ctx.fillRect(x + 8, y + 10, w - 16, 4);
    ctx.fillRect(x + 8, y + 20, w - 22, 3);
    ctx.fillRect(x + 8, y + 28, w - 18, 3);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createPosterTexture(bg: string, accent: string, variant: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 192;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 192, 128);
  if (variant % 2 === 0) {
    // Stylized sunset city skyline painting
    const grad = ctx.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, '#3c2459');
    grad.addColorStop(0.55, '#a84f70');
    grad.addColorStop(1, '#f4a261');
    ctx.fillStyle = grad;
    ctx.fillRect(8, 8, 176, 112);
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(96, 74, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1b1429';
    ctx.fillRect(16, 72, 22, 48);
    ctx.fillRect(42, 56, 26, 64);
    ctx.fillRect(124, 62, 28, 58);
    ctx.fillRect(156, 76, 22, 44);
  } else {
    // Abstract architectural emblem / USG seal
    ctx.fillStyle = '#1e2030';
    ctx.fillRect(8, 8, 176, 112);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(96, 64, 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 26px "Outfit", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('USG', 96, 64);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

