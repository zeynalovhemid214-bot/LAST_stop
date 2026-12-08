import * as THREE from 'three';

export interface ProceduralTextureSet {
  asphaltMap: THREE.CanvasTexture;
  asphaltBump: THREE.CanvasTexture;
  concreteMap: THREE.CanvasTexture;
  storeFloorMap: THREE.CanvasTexture;
  brickWallMap: THREE.CanvasTexture;
  brickWallBump: THREE.CanvasTexture;
  desertGroundMap: THREE.CanvasTexture;
  crateMap: THREE.CanvasTexture;
  stationSignMap: THREE.CanvasTexture;
  carWashSignMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function configureColorTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  return tex;
}

function configureDataTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  return tex;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const aniso = Math.max(1, Math.min(8, maxAnisotropy));

  // 1. Highway Asphalt + Dashed Line
  const [asphaltCanvas, aCtx] = makeCanvas(512, 512);
  aCtx.fillStyle = '#2b2d33';
  aCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 6000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 35 + Math.floor(Math.random() * 30);
    aCtx.fillStyle = `rgb(${v},${v + 1},${v + 3})`;
    aCtx.fillRect(x, y, 2, 2);
  }
  // Subtle road edge lines and center dashes
  aCtx.fillStyle = '#e2e8f0';
  aCtx.fillRect(0, 18, 512, 10);
  aCtx.fillRect(0, 484, 512, 10);
  aCtx.fillStyle = '#f59e0b';
  for (let x = 24; x < 512; x += 128) {
    aCtx.fillRect(x, 250, 72, 12);
  }
  const asphaltMap = configureColorTexture(asphaltCanvas, aniso, 10, 1);

  const [asphaltBumpCanvas, abCtx] = makeCanvas(256, 256);
  abCtx.fillStyle = '#808080';
  abCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4000; i++) {
    const g = 90 + Math.floor(Math.random() * 80);
    abCtx.fillStyle = `rgb(${g},${g},${g})`;
    abCtx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const asphaltBump = configureDataTexture(asphaltBumpCanvas, aniso, 16, 4);

  // 2. Forecourt Concrete Slabs
  const [concCanvas, cCtx] = makeCanvas(512, 512);
  cCtx.fillStyle = '#787b80';
  cCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4500; i++) {
    const g = 108 + Math.floor(Math.random() * 28);
    cCtx.fillStyle = `rgb(${g},${g},${g - 2})`;
    cCtx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }
  cCtx.strokeStyle = '#56595e';
  cCtx.lineWidth = 4;
  for (let p = 0; p <= 512; p += 128) {
    cCtx.beginPath();
    cCtx.moveTo(p, 0);
    cCtx.lineTo(p, 512);
    cCtx.stroke();
    cCtx.beginPath();
    cCtx.moveTo(0, p);
    cCtx.lineTo(512, p);
    cCtx.stroke();
  }
  const concreteMap = configureColorTexture(concCanvas, aniso, 5, 4);

  // 3. Store Interior Tile Floor
  const [floorCanvas, fCtx] = makeCanvas(512, 512);
  const tile = 64;
  for (let y = 0; y < 512; y += tile) {
    for (let x = 0; x < 512; x += tile) {
      const alt = ((x / tile) + (y / tile)) % 2 === 0;
      fCtx.fillStyle = alt ? '#e4dfd5' : '#cfc7b9';
      fCtx.fillRect(x, y, tile, tile);
      fCtx.strokeStyle = '#9c9487';
      fCtx.lineWidth = 2;
      fCtx.strokeRect(x, y, tile, tile);
    }
  }
  const storeFloorMap = configureColorTexture(floorCanvas, aniso, 4, 3);

  // 4. Brick & Stucco Wall Texture
  const [brickCanvas, bCtx] = makeCanvas(512, 512);
  bCtx.fillStyle = '#b45a3c';
  bCtx.fillRect(0, 0, 512, 512);
  const bh = 32;
  const bw = 64;
  for (let row = 0; row < 512 / bh; row++) {
    const offset = (row % 2) * (bw / 2);
    for (let col = -1; col <= 512 / bw; col++) {
      const bx = col * bw + offset;
      const by = row * bh;
      const shade = 155 + Math.floor(Math.random() * 35);
      bCtx.fillStyle = `rgb(${shade}, ${Math.floor(shade * 0.48)}, ${Math.floor(shade * 0.34)})`;
      bCtx.fillRect(bx + 2, by + 2, bw - 4, bh - 4);
    }
  }
  const brickWallMap = configureColorTexture(brickCanvas, aniso, 3, 2);

  const [brickBumpCanvas, bbCtx] = makeCanvas(512, 512);
  bbCtx.fillStyle = '#404040';
  bbCtx.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 512 / bh; row++) {
    const offset = (row % 2) * (bw / 2);
    for (let col = -1; col <= 512 / bw; col++) {
      bbCtx.fillStyle = '#d8d8d8';
      bbCtx.fillRect(col * bw + offset + 2, row * bh + 2, bw - 4, bh - 4);
    }
  }
  const brickWallBump = configureDataTexture(brickBumpCanvas, aniso, 3, 2);

  // 5. Desert Steppe Ground
  const [desertCanvas, dCtx] = makeCanvas(512, 512);
  dCtx.fillStyle = '#b99364';
  dCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 8000; i++) {
    const r = 160 + Math.floor(Math.random() * 45);
    const g = Math.floor(r * 0.78);
    const b = Math.floor(r * 0.52);
    dCtx.fillStyle = `rgb(${r},${g},${b})`;
    dCtx.fillRect(Math.random() * 512, Math.random() * 512, 3, 3);
  }
  const desertGroundMap = configureColorTexture(desertCanvas, aniso, 24, 24);

  // 6. Wooden Storage Crate
  const [crateCanvas, crCtx] = makeCanvas(256, 256);
  crCtx.fillStyle = '#b68952';
  crCtx.fillRect(0, 0, 256, 256);
  crCtx.strokeStyle = '#734f27';
  crCtx.lineWidth = 14;
  crCtx.strokeRect(7, 7, 242, 242);
  crCtx.beginPath();
  crCtx.moveTo(14, 14);
  crCtx.lineTo(242, 242);
  crCtx.stroke();
  crCtx.lineWidth = 4;
  for (let y = 42; y < 230; y += 42) {
    crCtx.beginPath();
    crCtx.moveTo(14, y);
    crCtx.lineTo(242, y);
    crCtx.stroke();
  }
  const crateMap = configureColorTexture(crateCanvas, aniso, 1, 1);

  // 7. Illuminated Station Sign ("LAST STOP")
  const [signCanvas, sCtx] = makeCanvas(1024, 256);
  sCtx.fillStyle = '#121826';
  sCtx.fillRect(0, 0, 1024, 256);
  sCtx.strokeStyle = '#f59e0b';
  sCtx.lineWidth = 14;
  sCtx.strokeRect(12, 12, 1000, 232);
  sCtx.fillStyle = '#fbbf24';
  sCtx.font = 'bold 118px system-ui, sans-serif';
  sCtx.textAlign = 'center';
  sCtx.textBaseline = 'middle';
  sCtx.fillText('LAST STOP', 512, 114);
  sCtx.fillStyle = '#38bdf8';
  sCtx.font = 'bold 34px system-ui, sans-serif';
  sCtx.fillText('YANACAQ · MARKET · 24/7', 512, 198);
  const stationSignMap = configureColorTexture(signCanvas, aniso, 1, 1);
  stationSignMap.wrapS = THREE.ClampToEdgeWrapping;
  stationSignMap.wrapT = THREE.ClampToEdgeWrapping;

  // 7b. Car Wash Sign ("AVTOYUMA")
  const [cwCanvas, cwCtx] = makeCanvas(768, 192);
  cwCtx.fillStyle = '#082f49';
  cwCtx.fillRect(0, 0, 768, 192);
  cwCtx.strokeStyle = '#38bdf8';
  cwCtx.lineWidth = 10;
  cwCtx.strokeRect(10, 10, 748, 172);
  cwCtx.fillStyle = '#e0f2fe';
  cwCtx.font = 'bold 78px system-ui, sans-serif';
  cwCtx.textAlign = 'center';
  cwCtx.textBaseline = 'middle';
  cwCtx.fillText('AVTOYUMA', 384, 82);
  cwCtx.fillStyle = '#38bdf8';
  cwCtx.font = 'bold 28px system-ui, sans-serif';
  cwCtx.fillText('KÖPÜK · TƏZYİQLİ SU · PARLAQLIQ', 384, 146);
  const carWashSignMap = configureColorTexture(cwCanvas, aniso, 1, 1);
  carWashSignMap.wrapS = THREE.ClampToEdgeWrapping;
  carWashSignMap.wrapT = THREE.ClampToEdgeWrapping;

  // 8. Soft Radial Contact Shadow Disc
  const [shadowCanvas, shCtx] = makeCanvas(128, 128);
  const grad = shCtx.createRadialGradient(64, 64, 8, 64, 64, 62);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.55)');
  grad.addColorStop(0.6, 'rgba(0, 0, 0, 0.25)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  shCtx.fillStyle = grad;
  shCtx.fillRect(0, 0, 128, 128);
  const contactShadowMap = new THREE.CanvasTexture(shadowCanvas);

  return {
    asphaltMap,
    asphaltBump,
    concreteMap,
    storeFloorMap,
    brickWallMap,
    brickWallBump,
    desertGroundMap,
    crateMap,
    stationSignMap,
    carWashSignMap,
    contactShadowMap,
    dispose: () => {
      asphaltMap.dispose();
      asphaltBump.dispose();
      concreteMap.dispose();
      storeFloorMap.dispose();
      brickWallMap.dispose();
      brickWallBump.dispose();
      desertGroundMap.dispose();
      crateMap.dispose();
      stationSignMap.dispose();
      carWashSignMap.dispose();
      contactShadowMap.dispose();
    },
  };
}

export function drawFuelDisplayCanvas(
  canvas: HTMLCanvasElement,
  liters: number,
  total: number,
  pricePerLiter: number,
  statusText: string,
): void {
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#091510';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = '#1f4d36';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);

  ctx.fillStyle = '#4ade80';
  ctx.font = 'bold 34px monospace';
  ctx.textAlign = 'right';
  ctx.fillText(`$${total.toFixed(2)}`, canvas.width - 18, 46);

  ctx.fillStyle = '#a7f3d0';
  ctx.font = 'bold 24px monospace';
  ctx.fillText(`${liters.toFixed(1)} L`, canvas.width - 18, 82);

  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`$${pricePerLiter.toFixed(2)}/L`, 16, 40);
  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText(statusText, 16, 114);
}

export function drawTotemCanvas(canvas: HTMLCanvasElement, pricePerLiter: number): void {
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);

  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 42px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('LAST STOP', canvas.width / 2, 68);

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(28, 98, canvas.width - 56, 110);
  ctx.fillStyle = '#4ade80';
  ctx.font = 'bold 58px monospace';
  ctx.fillText(`$${pricePerLiter.toFixed(2)}`, canvas.width / 2, 172);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('BENZİN / LİTR', canvas.width / 2, 246);

  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('MARKET AÇIQDIR', canvas.width / 2, 304);
}

export function drawCarWashDisplayCanvas(
  canvas: HTMLCanvasElement,
  progress: number,
  price: number,
  statusText: string,
): void {
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#071824';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = '#0284c7';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);

  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 28px monospace';
  ctx.textAlign = 'right';
  ctx.fillText(`$${price.toFixed(2)}`, canvas.width - 16, 42);

  ctx.fillStyle = '#bae6fd';
  ctx.font = 'bold 24px monospace';
  ctx.fillText(`${Math.round(progress)}%`, canvas.width - 16, 78);

  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('AVTOYUMA', 16, 38);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText(statusText, 16, 114);
}
