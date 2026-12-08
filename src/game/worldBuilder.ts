import * as THREE from 'three';
import { PRODUCTS } from './constants';
import { PersistentGameState, ProductId } from '../types/game';
import {
  drawCarWashDisplayCanvas,
  drawFuelDisplayCanvas,
  drawTotemCanvas,
  ProceduralTextureSet,
} from './textures';

export type InteractTargetType =
  | 'storage_crate'
  | 'shelf'
  | 'checkout'
  | 'pump'
  | 'car_wash'
  | 'bed';

export interface InteractableMeta {
  type: InteractTargetType;
  id: string;
  productId?: ProductId;
}

export interface ShelfVisualRef {
  shelfId: string;
  group: THREE.Group;
  slotGroups: THREE.Group[];
}

export interface PumpVisualRef {
  pumpId: string;
  group: THREE.Group;
  nozzleMesh: THREE.Mesh;
  displayCanvas: HTMLCanvasElement;
  displayTexture: THREE.CanvasTexture;
  screenLightMesh: THREE.Mesh;
  active: boolean;
}

export interface CarWashVisualRef {
  bayId: string;
  group: THREE.Group;
  brushTop: THREE.Mesh;
  brushLeft: THREE.Mesh;
  brushRight: THREE.Mesh;
  foamArch: THREE.Mesh;
  displayCanvas: HTMLCanvasElement;
  displayTexture: THREE.CanvasTexture;
  active: boolean;
}

export interface StorageCrateRef {
  productId: ProductId;
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  fillMesh: THREE.Mesh;
}

export interface BuiltWorld {
  root: THREE.Group;
  interactables: THREE.Object3D[];
  doorLeft: THREE.Mesh;
  doorRight: THREE.Mesh;
  shelves: Record<string, ShelfVisualRef>;
  pumps: Record<string, PumpVisualRef>;
  carWashes: Record<string, CarWashVisualRef>;
  storageCrates: Record<ProductId, StorageCrateRef>;
  upgradeGroups: {
    shelf3: THREE.Group;
    fridge1: THREE.Group;
    pump2: THREE.Group;
    wash2: THREE.Group;
    expandAnnex: THREE.Group;
    leftDoorBlocker: THREE.Mesh;
    neonTrim: THREE.Group;
    pump1DigitalBadge: THREE.Mesh;
  };
  nightLights: {
    canopyLights: THREE.PointLight[];
    storeLight: THREE.PointLight;
    streetLightLeft: THREE.PointLight;
    streetLightRight: THREE.PointLight;
    emissiveFixtures: THREE.MeshStandardMaterial[];
  };
  totemCanvas: HTMLCanvasElement;
  totemTexture: THREE.CanvasTexture;
  updateShelfMeshes: (state: PersistentGameState) => void;
  updateStorageCrates: (state: PersistentGameState) => void;
  updateUpgradesVisibility: (state: PersistentGameState) => void;
  setHomeBedCount: (count: 1 | 2) => void;
  updatePumpDisplay: (
    pumpId: string,
    liters: number,
    total: number,
    pricePerLiter: number,
    statusText: string,
  ) => void;
  updateCarWashDisplay: (
    bayId: string,
    progress: number,
    price: number,
    statusText: string,
  ) => void;
  updateTotemPrice: (pricePerLiter: number) => void;
  dispose: () => void;
}

function createProductItemMesh(productId: ProductId): THREE.Group {
  const def = PRODUCTS[productId];
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: def.primaryColor,
    roughness: def.category === 'drink' ? 0.22 : 0.65,
    metalness: productId === 'soda' || productId === 'energy' ? 0.45 : 0.05,
  });
  const capMat = new THREE.MeshStandardMaterial({
    color: def.accentColor,
    roughness: 0.4,
    metalness: 0.1,
  });

  if (productId === 'water' || productId === 'soda' || productId === 'energy') {
    const r = productId === 'water' ? 0.052 : 0.045;
    const h = productId === 'water' ? 0.21 : 0.16;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 10), bodyMat);
    body.position.y = h / 2;
    const top = new THREE.Mesh(
      new THREE.CylinderGeometry(r * 0.45, r * 0.9, 0.04, 10),
      capMat,
    );
    top.position.y = h + 0.02;
    group.add(body, top);
  } else if (productId === 'coffee') {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.04, 0.15, 10), bodyMat);
    cup.position.y = 0.075;
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.02, 10), capMat);
    lid.position.y = 0.16;
    group.add(cup, lid);
  } else {
    // Chips bag, chocolate bar, or sandwich pack
    const w = productId === 'chocolate' ? 0.12 : 0.15;
    const h = productId === 'chocolate' ? 0.04 : 0.18;
    const d = productId === 'chocolate' ? 0.07 : 0.07;
    const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bodyMat);
    box.position.y = h / 2;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(w + 0.004, h * 0.3, d + 0.004), capMat);
    stripe.position.y = h * 0.55;
    group.add(box, stripe);
  }
  return group;
}

function buildFuelPump(
  pumpId: string,
  x: number,
  z: number,
  textures: ProceduralTextureSet,
): PumpVisualRef {
  const group = new THREE.Group();
  group.position.set(x, 0.18, z);

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.35,
    metalness: 0.25,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.25,
    metalness: 0.65,
  });
  const darkMetal = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.5,
    metalness: 0.6,
  });

  // Base pedestal
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.22, 0.65), darkMetal);
  base.position.y = 0.11;
  base.castShadow = true;
  base.receiveShadow = true;

  // Main housing
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.38, 0.52), bodyMat);
  torso.position.y = 0.91;
  torso.castShadow = true;

  // Upper metallic canopy arch
  const crown = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.24, 0.58), trimMat);
  crown.position.y = 1.72;
  crown.castShadow = true;

  // Side pillars
  const pillarL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.5, 0.54), trimMat);
  pillarL.position.set(-0.42, 0.95, 0);
  const pillarR = pillarL.clone();
  pillarR.position.x = 0.42;

  // Digital Display Screen (front & back)
  const displayCanvas = document.createElement('canvas');
  displayCanvas.width = 256;
  displayCanvas.height = 140;
  drawFuelDisplayCanvas(displayCanvas, 0, 0, 1.6, 'HAZIR');
  const displayTexture = new THREE.CanvasTexture(displayCanvas);
  displayTexture.colorSpace = THREE.SRGBColorSpace;

  const screenMat = new THREE.MeshStandardMaterial({
    map: displayTexture,
    emissiveMap: displayTexture,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.55,
    roughness: 0.2,
  });
  const screenF = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.36), screenMat);
  screenF.position.set(0, 1.24, 0.265);
  const screenB = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.36), screenMat);
  screenB.position.set(0, 1.24, -0.265);
  screenB.rotation.y = Math.PI;

  // Hose using TubeGeometry
  const hoseCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.45, 1.35, 0.12),
    new THREE.Vector3(0.68, 0.95, 0.22),
    new THREE.Vector3(0.62, 0.55, 0.18),
    new THREE.Vector3(0.46, 0.96, 0.08),
  ]);
  const hoseGeo = new THREE.TubeGeometry(hoseCurve, 14, 0.028, 8, false);
  const hoseMesh = new THREE.Mesh(hoseGeo, darkMetal);

  // Nozzle grip
  const nozzleMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.22, 0.16),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4, metalness: 0.2 }),
  );
  nozzleMesh.position.set(0.47, 1.0, 0.08);

  // Invisible oversized hit collider for easy raycast aiming
  const hitBox = new THREE.Mesh(
    new THREE.BoxGeometry(1.3, 2.0, 1.1),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitBox.position.y = 1.0;
  hitBox.userData.interact = { type: 'pump', id: pumpId } satisfies InteractableMeta;

  // Contact shadow disc
  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.95, 18),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadowMap,
      transparent: true,
      depthWrite: false,
      opacity: 0.35,
    }),
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.015;

  group.add(
    base,
    torso,
    crown,
    pillarL,
    pillarR,
    screenF,
    screenB,
    hoseMesh,
    nozzleMesh,
    hitBox,
    shadowDisc,
  );

  return {
    pumpId,
    group,
    nozzleMesh,
    displayCanvas,
    displayTexture,
    screenLightMesh: screenF,
    active: true,
  };
}

function buildCarWashBay(
  bayId: string,
  x: number,
  z: number,
  textures: ProceduralTextureSet,
  withKiosk: boolean,
): CarWashVisualRef {
  const group = new THREE.Group();
  group.position.set(x, 0, z);

  const wetFloorMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.16,
    metalness: 0.25,
  });
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    roughness: 0.35,
    metalness: 0.55,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.45,
    metalness: 0.45,
  });
  const railMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.4,
    metalness: 0.2,
  });
  const brushMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    roughness: 0.72,
    metalness: 0.08,
  });

  // Wet concrete bay slab & yellow tire guide rails
  const floorSlab = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.05, 6.2), wetFloorMat);
  floorSlab.position.set(0, 0.055, 0);
  floorSlab.receiveShadow = true;

  const railL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 5.6), railMat);
  railL.position.set(-1.35, 0.11, 0);
  const railR = railL.clone();
  railR.position.x = 1.35;
  group.add(floorSlab, railL, railR);

  // 4 Structural canopy columns & roof
  const colPositions: Array<[number, number]> = [
    [-1.95, -2.5],
    [1.95, -2.5],
    [-1.95, 2.5],
    [1.95, 2.5],
  ];
  for (const [cx, cz] of colPositions) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.2, 0.24), frameMat);
    col.position.set(cx, 1.6, cz);
    col.castShadow = true;
    group.add(col);
  }
  const roof = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.28, 6.0), roofMat);
  roof.position.set(0, 3.3, 0);
  roof.castShadow = true;
  const trim = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.18, 6.1), frameMat);
  trim.position.set(0, 3.25, 0);
  group.add(roof, trim);

  // Overhead illuminated AVTOYUMA sign facing +Z (road & player spawn)
  const signMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(3.8, 0.85),
    new THREE.MeshStandardMaterial({
      map: textures.carWashSignMap,
      emissiveMap: textures.carWashSignMap,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.55,
      roughness: 0.3,
    }),
  );
  signMesh.position.set(0, 3.28, 3.06);
  group.add(signMesh);

  // Washing Gantry Arch + 3 Spinning Brush Rollers
  const gantry = new THREE.Group();
  const gPostL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.55, 0.45), frameMat);
  gPostL.position.set(-1.65, 1.3, 0);
  const gPostR = gPostL.clone();
  gPostR.position.x = 1.65;
  const gBeam = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.24, 0.48), frameMat);
  gBeam.position.set(0, 2.6, 0);
  gantry.add(gPostL, gPostR, gBeam);

  const brushTopGeo = new THREE.CylinderGeometry(0.28, 0.28, 2.2, 12);
  brushTopGeo.rotateZ(Math.PI / 2);
  const brushTop = new THREE.Mesh(brushTopGeo, brushMat);
  brushTop.position.set(0, 2.02, 0);

  const brushSideGeo = new THREE.CylinderGeometry(0.26, 0.26, 1.55, 12);
  const brushLeft = new THREE.Mesh(brushSideGeo, brushMat);
  brushLeft.position.set(-1.18, 1.05, 0);
  const brushRight = new THREE.Mesh(brushSideGeo, brushMat);
  brushRight.position.set(1.18, 1.05, 0);
  gantry.add(brushTop, brushLeft, brushRight);
  group.add(gantry);

  // Auto-Foam & Wax Glow Arch (shown when car_wash_auto upgrade bought)
  const foamArch = new THREE.Mesh(
    new THREE.BoxGeometry(3.3, 0.12, 0.14),
    new THREE.MeshStandardMaterial({
      color: 0x67e8f9,
      emissive: new THREE.Color(0x22d3ee),
      emissiveIntensity: 1.2,
    }),
  );
  foamArch.position.set(0, 2.42, 0.36);
  foamArch.visible = false;
  group.add(foamArch);

  // Control Kiosk beside bay (left side so player can interact easily)
  const kioskX = withKiosk ? -2.55 : -2.35;
  const kiosk = new THREE.Mesh(
    new THREE.BoxGeometry(0.75, 1.45, 0.65),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.45 }),
  );
  kiosk.position.set(kioskX, 0.72, 0.4);
  kiosk.castShadow = true;

  const displayCanvas = document.createElement('canvas');
  displayCanvas.width = 256;
  displayCanvas.height = 140;
  drawCarWashDisplayCanvas(displayCanvas, 0, 14, 'BOŞ');
  const displayTexture = new THREE.CanvasTexture(displayCanvas);
  displayTexture.colorSpace = THREE.SRGBColorSpace;
  const screenMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.56, 0.32),
    new THREE.MeshStandardMaterial({
      map: displayTexture,
      emissiveMap: displayTexture,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.6,
    }),
  );
  screenMesh.position.set(kioskX, 1.15, 0.735);
  group.add(kiosk, screenMesh);

  // Invisible hit collider around kiosk & bay entrance for easy raycast interaction
  const hitBox = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 2.2, 2.8),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitBox.position.set(kioskX + 0.4, 1.1, 0.4);
  hitBox.userData.interact = { type: 'car_wash', id: bayId } satisfies InteractableMeta;
  group.add(hitBox);

  return {
    bayId,
    group,
    brushTop,
    brushLeft,
    brushRight,
    foamArch,
    displayCanvas,
    displayTexture,
    active: bayId === 'wash_1',
  };
}

function buildDisplayShelf(
  shelfId: string,
  x: number,
  z: number,
  rotY: number,
  slotCount: number,
  isFridge: boolean,
): ShelfVisualRef {
  const group = new THREE.Group();
  group.position.set(x, 0.02, z);
  group.rotation.y = rotY;

  const width = Math.max(1.6, slotCount * 0.72);
  const height = isFridge ? 2.15 : 1.75;
  const depth = 0.68;

  const frameMat = new THREE.MeshStandardMaterial({
    color: isFridge ? 0x1e293b : 0x334155,
    roughness: 0.35,
    metalness: 0.6,
  });
  const boardMat = new THREE.MeshStandardMaterial({
    color: isFridge ? 0xe0f2fe : 0xd6b588,
    roughness: isFridge ? 0.2 : 0.75,
    metalness: 0.05,
    emissive: isFridge ? new THREE.Color(0x0284c7) : new THREE.Color(0x000000),
    emissiveIntensity: isFridge ? 0.25 : 0,
  });

  // Back panel & side posts
  const back = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.06), frameMat);
  back.position.set(0, height / 2, -depth / 2 + 0.03);
  back.castShadow = true;

  const postL = new THREE.Mesh(new THREE.BoxGeometry(0.06, height, depth), frameMat);
  postL.position.set(-width / 2 + 0.03, height / 2, 0);
  const postR = postL.clone();
  postR.position.x = width / 2 - 0.03;

  group.add(back, postL, postR);

  // 3 horizontal shelf tiers
  const tiers = [0.22, 0.78, 1.32];
  for (const ty of tiers) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(width - 0.08, 0.05, depth - 0.04), boardMat);
    plank.position.set(0, ty, 0);
    plank.receiveShadow = true;
    const priceStrip = new THREE.Mesh(
      new THREE.BoxGeometry(width - 0.1, 0.03, 0.015),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 }),
    );
    priceStrip.position.set(0, ty, depth / 2 - 0.01);
    group.add(plank, priceStrip);
  }

  if (isFridge) {
    const topCap = new THREE.Mesh(new THREE.BoxGeometry(width, 0.2, depth), frameMat);
    topCap.position.set(0, height - 0.1, 0);
    const glassDoor = new THREE.Mesh(
      new THREE.BoxGeometry(width - 0.14, height - 0.3, 0.02),
      new THREE.MeshPhysicalMaterial({
        color: 0xdbeafe,
        transparent: true,
        opacity: 0.28,
        roughness: 0.08,
        metalness: 0.05,
        depthWrite: false,
      }),
    );
    glassDoor.position.set(0, height / 2 - 0.05, depth / 2 - 0.01);
    group.add(topCap, glassDoor);
  }

  const slotGroups: THREE.Group[] = [];
  for (let i = 0; i < slotCount; i++) {
    const sg = new THREE.Group();
    const offsetX = -width / 2 + 0.42 + i * ((width - 0.84) / Math.max(1, slotCount - 1));
    sg.position.set(slotCount === 1 ? 0 : offsetX, 0, 0);
    group.add(sg);
    slotGroups.push(sg);
  }

  // Hit box for raycasting
  const hitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.2, height + 0.1, depth + 0.25),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitMesh.position.set(0, height / 2, 0);
  hitMesh.userData.interact = { type: 'shelf', id: shelfId } satisfies InteractableMeta;
  group.add(hitMesh);

  return { shelfId, group, slotGroups };
}

function buildCabinBed(bedId: string, blanketColor: number): THREE.Group {
  const bed = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.78 });
  const sheetMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 });
  const blanketMat = new THREE.MeshStandardMaterial({ color: blanketColor, roughness: 0.82 });

  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.24, 2.05), woodMat);
  frame.position.y = 0.18;
  frame.castShadow = true;

  const headboard = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.65, 0.1), woodMat);
  headboard.position.set(0, 0.48, -0.97);
  headboard.castShadow = true;

  const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.16, 1.9), sheetMat);
  mattress.position.set(0, 0.36, 0.02);

  const blanket = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.18, 1.32), blanketMat);
  blanket.position.set(0, 0.37, 0.3);

  const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.12, 0.36), sheetMat);
  pillow.position.set(0, 0.48, -0.68);

  const hitBox = new THREE.Mesh(
    new THREE.BoxGeometry(1.35, 1.15, 2.2),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitBox.position.y = 0.55;
  hitBox.userData.interact = { type: 'bed', id: bedId } satisfies InteractableMeta;

  bed.add(frame, headboard, mattress, blanket, pillow, hitBox);
  return bed;
}

function buildHomeCabin(
  emissiveFixtures: THREE.MeshStandardMaterial[],
): { group: THREE.Group; bed1: THREE.Group; bed2: THREE.Group; signTexture: THREE.CanvasTexture } {
  const group = new THREE.Group();
  group.position.set(-18.5, 0, -10.0);

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 });
  const woodWallMat = new THREE.MeshStandardMaterial({ color: 0x8b5a3c, roughness: 0.85 });
  const floorMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.82 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x3e2723, roughness: 0.75 });
  const warmGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: new THREE.Color(0xfbbf24),
    emissiveIntensity: 0.75,
    roughness: 0.3,
  });
  emissiveFixtures.push(warmGlowMat);

  // Foundation slab & interior wood floor
  const foundation = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.12, 5.0), stoneMat);
  foundation.position.y = 0.06;
  foundation.receiveShadow = true;
  const floor = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.04, 4.6), floorMat);
  floor.position.y = 0.12;
  floor.receiveShadow = true;

  // Cozy rug in the center
  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 0.015, 2.2),
    new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.92 }),
  );
  rug.position.set(0, 0.145, 0.1);

  // Walls (doorway opening on +Z face: local x = -0.75..+0.75)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(5.4, 2.7, 0.24), woodWallMat);
  backWall.position.set(0, 1.4, -2.35);
  backWall.castShadow = true;
  backWall.receiveShadow = true;

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.7, 4.9), woodWallMat);
  leftWall.position.set(-2.6, 1.4, 0);
  leftWall.castShadow = true;

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.7, 4.9), woodWallMat);
  rightWall.position.set(2.6, 1.4, 0);
  rightWall.castShadow = true;

  const frontLeft = new THREE.Mesh(new THREE.BoxGeometry(1.95, 2.7, 0.24), woodWallMat);
  frontLeft.position.set(-1.72, 1.4, 2.35);
  frontLeft.castShadow = true;

  const frontRight = new THREE.Mesh(new THREE.BoxGeometry(1.95, 2.7, 0.24), woodWallMat);
  frontRight.position.set(1.72, 1.4, 2.35);
  frontRight.castShadow = true;

  const frontHeader = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.65, 0.26), woodWallMat);
  frontHeader.position.set(0, 2.42, 2.35);

  // Door jambs + porch step
  const jambL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.15, 0.28), trimMat);
  jambL.position.set(-0.76, 1.12, 2.35);
  const jambR = jambL.clone();
  jambR.position.x = 0.76;
  const porchStep = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.1, 0.75), stoneMat);
  porchStep.position.set(0, 0.05, 2.78);

  // Glowing cozy windows (front right & front left)
  const winL = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.75, 0.08), warmGlowMat);
  winL.position.set(-1.7, 1.45, 2.45);
  const winR = winL.clone();
  winR.position.x = 1.7;

  // Porch awning + lantern + interior ceiling lamp
  const awning = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.1, 0.9), roofMat);
  awning.position.set(0, 2.38, 2.78);
  awning.rotation.x = 0.15;
  const lantern = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.18), warmGlowMat);
  lantern.position.set(0.95, 2.05, 2.55);
  const ceilingLamp = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.12, 10), warmGlowMat);
  ceilingLamp.position.set(0, 2.62, 0);

  // Pitched cabin gable roof
  const roofLeft = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.16, 5.5), roofMat);
  roofLeft.position.set(-1.42, 3.15, 0);
  roofLeft.rotation.z = 0.34;
  roofLeft.castShadow = true;
  const roofRight = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.16, 5.5), roofMat);
  roofRight.position.set(1.42, 3.15, 0);
  roofRight.rotation.z = -0.34;
  roofRight.castShadow = true;
  const gableFill = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.45, 4.7), woodWallMat);
  gableFill.position.set(0, 2.82, 0);

  // "EVİMİZ" wooden sign above entrance
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 256;
  signCanvas.height = 96;
  const ctx = signCanvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#3e2723';
    ctx.fillRect(0, 0, 256, 96);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 6;
    ctx.strokeRect(5, 5, 246, 86);
    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 42px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('EVİMİZ', 128, 49);
  }
  const signTexture = new THREE.CanvasTexture(signCanvas);
  signTexture.colorSpace = THREE.SRGBColorSpace;
  const signMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.45, 0.48, 0.08),
    new THREE.MeshStandardMaterial({
      map: signTexture,
      emissiveMap: signTexture,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.35,
      roughness: 0.4,
    }),
  );
  signMesh.position.set(0, 2.75, 2.52);

  // Nightstand between the two beds
  const nightstand = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.52, 0.55), trimMat);
  nightstand.position.set(0, 0.38, -1.78);
  const lampShade = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 0.22, 8), warmGlowMat);
  lampShade.position.set(0, 0.78, -1.78);

  // Beds: Bed 1 (left, always visible) & Bed 2 (right, online co-op only)
  const bed1 = buildCabinBed('bed_1', 0xd97706);
  bed1.position.set(-1.6, 0.12, -0.75);

  const bed2 = buildCabinBed('bed_2', 0x0284c7);
  bed2.position.set(1.6, 0.12, -0.75);
  bed2.visible = false;

  group.add(
    foundation,
    floor,
    rug,
    backWall,
    leftWall,
    rightWall,
    frontLeft,
    frontRight,
    frontHeader,
    jambL,
    jambR,
    porchStep,
    winL,
    winR,
    awning,
    lantern,
    ceilingLamp,
    roofLeft,
    roofRight,
    gableFill,
    signMesh,
    nightstand,
    lampShade,
    bed1,
    bed2,
  );

  return { group, bed1, bed2, signTexture };
}

export function buildGasStationWorld(
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean,
): BuiltWorld {
  const root = new THREE.Group();
  const interactables: THREE.Object3D[] = [];
  const disposableGeometries: THREE.BufferGeometry[] = [];
  const disposableMaterials: THREE.Material[] = [];

  // 1. Extended Desert Steppe Terrain + Distant Horizon Mesas
  const groundMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.desertGroundMap,
    roughness: 0.94,
    metalness: 0.0,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = 0;
  ground.receiveShadow = true;
  root.add(ground);

  // Distant low-poly desert ridges around perimeter so horizon never looks empty
  const ridgeMat = new THREE.MeshStandardMaterial({
    color: 0xa17c55,
    roughness: 0.92,
    metalness: 0.0,
  });
  const ridgePositions: Array<[number, number, number, number, number]> = [
    [-55, -52, 24, 9, 14],
    [15, -62, 34, 12, 16],
    [60, -45, 22, 8, 12],
    [-64, -10, 18, 7, 24],
    [66, -4, 20, 8, 28],
    [-40, 56, 32, 8, 14],
    [38, 60, 28, 10, 14],
  ];
  for (const [rx, rz, rw, rh, rd] of ridgePositions) {
    const hill = new THREE.Mesh(new THREE.ConeGeometry(rw * 0.65, rh, 6), ridgeMat);
    hill.scale.set(1.3, 1, rd / rw);
    hill.position.set(rx, rh * 0.42, rz);
    root.add(hill);
  }

  // Instanced roadside rocks & scrub bushes (> 20 instances)
  const bushGeo = new THREE.DodecahedronGeometry(0.65, 0);
  const bushMat = new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0.0 });
  const bushCount = 48;
  const bushes = new THREE.InstancedMesh(bushGeo, bushMat, bushCount);
  const dummy = new THREE.Object3D();
  const cColor = new THREE.Color();
  for (let i = 0; i < bushCount; i++) {
    const angle = (i / bushCount) * Math.PI * 2;
    const dist = 26 + ((i * 7) % 24);
    let bx = Math.cos(angle) * dist;
    let bz = Math.sin(angle) * dist;
    if (bz > 12 && bz < 24) bz += 13; // Keep off the highway
    const scale = 0.75 + ((i * 13) % 10) * 0.05;
    dummy.position.set(bx, 0.22 * scale, bz);
    dummy.scale.set(scale * 1.1, scale * 0.85, scale);
    dummy.rotation.y = i * 1.1;
    dummy.updateMatrix();
    bushes.setMatrixAt(i, dummy.matrix);
    cColor.setHex(i % 3 === 0 ? 0x5f7140 : i % 3 === 1 ? 0x6f7d49 : 0x8a7c5a);
    bushes.setColorAt(i, cColor);
  }
  bushes.computeBoundingSphere();
  root.add(bushes);

  // 2. Highway Road & Forecourt Concrete Pad
  const roadMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.asphaltMap,
    bumpMap: textures.asphaltBump,
    bumpScale: 0.04,
    roughness: 0.88,
    metalness: 0.05,
  });
  const highway = new THREE.Mesh(new THREE.BoxGeometry(160, 0.06, 9.5), roadMat);
  highway.position.set(0, 0.015, 19.2);
  highway.receiveShadow = true;
  root.add(highway);

  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.concreteMap,
    roughness: 0.85,
    metalness: 0.05,
  });
  const forecourt = new THREE.Mesh(new THREE.BoxGeometry(46, 0.08, 28), concreteMat);
  forecourt.position.set(2.5, 0.02, 0.5);
  forecourt.receiveShadow = true;
  root.add(forecourt);

  // Painted parking stall lines on the left parking zone (clear of store wall)
  const lineMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 });
  for (let i = 0; i < 4; i++) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.01, 3.8), lineMat);
    stripe.position.set(-15.5 + i * 2.5, 0.065, 1.5);
    root.add(stripe);
  }

  // Welcome doormat outside store entrance
  const doormat = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.018, 1.1),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.92 }),
  );
  doormat.position.set(0, 0.065, -1.7);
  root.add(doormat);

  // 3. Fuel Canopy & Pump Islands
  const canopyGroup = new THREE.Group();
  const islandMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.75 });
  const bollardMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35, metalness: 0.3 });

  const island1 = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.18, 1.8), islandMat);
  island1.position.set(0, 0.09, 5.2);
  island1.receiveShadow = true;
  canopyGroup.add(island1);

  const island2Group = new THREE.Group();
  const island2 = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.18, 1.8), islandMat);
  island2.position.set(8.8, 0.09, 5.2);
  island2.receiveShadow = true;
  island2Group.add(island2);

  // Protective bollards on islands
  const island1Bollards: Array<[number, number]> = [
    [-2.5, 4.55], [-2.5, 5.85], [2.5, 4.55], [2.5, 5.85],
  ];
  for (const [bx, bz] of island1Bollards) {
    const bol = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.85, 8), bollardMat);
    bol.position.set(bx, 0.6, bz);
    bol.castShadow = true;
    canopyGroup.add(bol);
  }
  const island2Bollards: Array<[number, number]> = [
    [6.5, 4.55], [6.5, 5.85], [11.1, 4.55], [11.1, 5.85],
  ];
  for (const [bx, bz] of island2Bollards) {
    const bol = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.85, 8), bollardMat);
    bol.position.set(bx, 0.6, bz);
    bol.castShadow = true;
    island2Group.add(bol);
  }
  island2Group.visible = false;
  canopyGroup.add(island2Group);

  // Canopy pillars & roof
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35, metalness: 0.55 });
  const pillarOffsets = [
    [-3.6, 5.2], [4.2, 5.2], [11.6, 5.2],
  ];
  for (const [px, pz] of pillarOffsets) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.45, 4.6, 0.45), pillarMat);
    col.position.set(px, 2.35, pz);
    col.castShadow = true;
    canopyGroup.add(col);
  }

  const canopyRoof = new THREE.Mesh(
    new THREE.BoxGeometry(17.5, 0.55, 6.2),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.4 }),
  );
  canopyRoof.position.set(4.0, 4.85, 5.2);
  canopyRoof.castShadow = true;
  canopyGroup.add(canopyRoof);

  // Canopy Fascia Band (Orange/Amber) + Sign
  const fasciaMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.35, metalness: 0.25 });
  const fasciaFront = new THREE.Mesh(new THREE.BoxGeometry(17.6, 0.36, 6.3), fasciaMat);
  fasciaFront.position.set(4.0, 4.92, 5.2);
  canopyGroup.add(fasciaFront);

  const canopySign = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 1.15),
    new THREE.MeshStandardMaterial({
      map: textures.stationSignMap,
      emissiveMap: textures.stationSignMap,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.5,
      roughness: 0.3,
    }),
  );
  canopySign.position.set(0.5, 5.0, 8.37);
  canopyGroup.add(canopySign);

  // Emissive soffit lights under canopy
  const emissiveFixtures: THREE.MeshStandardMaterial[] = [];
  const fixtureMat = new THREE.MeshStandardMaterial({
    color: 0xfff7ed,
    emissive: new THREE.Color(0xfde68a),
    emissiveIntensity: 0.6,
  });
  emissiveFixtures.push(fixtureMat);
  for (const lx of [-1.5, 4.0, 9.0]) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.06, 0.7), fixtureMat);
    panel.position.set(lx, 4.55, 5.2);
    canopyGroup.add(panel);
  }
  root.add(canopyGroup);

  // Fuel Pumps
  const pump1 = buildFuelPump('pump_1', 0, 5.2, textures);
  const pump2 = buildFuelPump('pump_2', 8.8, 5.2, textures);
  pump2.group.visible = false;
  root.add(pump1.group, pump2.group);

  // Pump 1 Digital Badge (shown on pump_upgrade)
  const pump1DigitalBadge = new THREE.Mesh(
    new THREE.BoxGeometry(0.75, 0.22, 0.16),
    new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.8,
    }),
  );
  pump1DigitalBadge.position.set(0, 2.02, 0);
  pump1DigitalBadge.visible = false;
  pump1.group.add(pump1DigitalBadge);

  // Price Totem near Road
  const totemGroup = new THREE.Group();
  totemGroup.position.set(-14, 0, 11.4);
  const totemPole = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 4.2, 0.45),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.6 }),
  );
  totemPole.position.y = 2.1;
  totemPole.castShadow = true;

  const totemCanvas = document.createElement('canvas');
  totemCanvas.width = 256;
  totemCanvas.height = 360;
  drawTotemCanvas(totemCanvas, 1.6);
  const totemTexture = new THREE.CanvasTexture(totemCanvas);
  totemTexture.colorSpace = THREE.SRGBColorSpace;
  const totemBoard = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 2.3, 0.28),
    new THREE.MeshStandardMaterial({
      map: totemTexture,
      emissiveMap: totemTexture,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.4,
      roughness: 0.3,
    }),
  );
  totemBoard.position.y = 3.55;
  totemBoard.castShadow = true;
  totemGroup.add(totemPole, totemBoard);
  root.add(totemGroup);

  // 4. Convenience Store Building (x: -6.5..6.5, z: -12.5..-2.5)
  const storeGroup = new THREE.Group();

  // Store Floor
  const storeFloor = new THREE.Mesh(
    new THREE.BoxGeometry(13.0, 0.06, 10.0),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.storeFloorMap,
      roughness: 0.55,
      metalness: 0.05,
    }),
  );
  storeFloor.position.set(0, 0.045, -7.5);
  storeFloor.receiveShadow = true;
  storeGroup.add(storeFloor);

  const brickMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.brickWallMap,
    bumpMap: textures.brickWallBump,
    bumpScale: 0.03,
    roughness: 0.85,
  });
  const stuccoMat = new THREE.MeshStandardMaterial({ color: 0xe7e0d3, roughness: 0.82 });
  const trimDark = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.5 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xcbeafe,
    transparent: true,
    opacity: isSoftwareGl ? 0.35 : 0.3,
    roughness: 0.08,
    metalness: 0.1,
    depthWrite: false,
  });

  // Back wall
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(13.4, 3.6, 0.32), brickMat);
  backWall.position.set(0, 1.8, -12.5);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  storeGroup.add(backWall);

  // Right wall
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.6, 10.2), brickMat);
  rightWall.position.set(6.5, 1.8, -7.5);
  rightWall.castShadow = true;
  storeGroup.add(rightWall);

  // Left wall (split to allow annex doorway opening!)
  const leftWallFront = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.6, 2.7), brickMat);
  leftWallFront.position.set(-6.5, 1.8, -3.85);
  const leftWallBack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.6, 5.0), brickMat);
  leftWallBack.position.set(-6.5, 1.8, -10.1);
  const leftWallHeader = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.0, 2.4), brickMat);
  leftWallHeader.position.set(-6.5, 3.1, -6.4);
  const leftDoorBlocker = new THREE.Mesh(new THREE.BoxGeometry(0.3, 2.6, 2.4), stuccoMat);
  leftDoorBlocker.position.set(-6.5, 1.3, -6.4);
  storeGroup.add(leftWallFront, leftWallBack, leftWallHeader, leftDoorBlocker);

  // Front Storefront (low brick knees + large windows + center automatic sliding door at x=-1.2..1.2)
  const frontKneeL = new THREE.Mesh(new THREE.BoxGeometry(5.3, 0.95, 0.3), brickMat);
  frontKneeL.position.set(-3.9, 0.48, -2.5);
  const frontKneeR = new THREE.Mesh(new THREE.BoxGeometry(5.3, 0.95, 0.3), brickMat);
  frontKneeR.position.set(3.9, 0.48, -2.5);
  const frontHeader = new THREE.Mesh(new THREE.BoxGeometry(13.4, 0.95, 0.34), stuccoMat);
  frontHeader.position.set(0, 3.12, -2.5);

  const windowL = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 1.75), glassMat);
  windowL.position.set(-3.9, 1.82, -2.5);
  const windowR = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 1.75), glassMat);
  windowR.position.set(3.9, 1.82, -2.5);

  // Door frame posts
  const jambL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.65, 0.36), trimDark);
  jambL.position.set(-1.25, 1.32, -2.5);
  const jambR = jambL.clone();
  jambR.position.x = 1.25;

  // Automatic Sliding Glass Doors
  const doorLeft = new THREE.Mesh(new THREE.BoxGeometry(1.18, 2.55, 0.08), glassMat);
  doorLeft.position.set(-0.6, 1.28, -2.5);
  const doorRight = new THREE.Mesh(new THREE.BoxGeometry(1.18, 2.55, 0.08), glassMat);
  doorRight.position.set(0.6, 1.28, -2.5);

  storeGroup.add(
    frontKneeL, frontKneeR, frontHeader,
    windowL, windowR,
    jambL, jambR, doorLeft, doorRight,
  );

  // Store Roof & Rooftop Sign
  const roofSlab = new THREE.Mesh(new THREE.BoxGeometry(13.8, 0.35, 10.6), trimDark);
  roofSlab.position.set(0, 3.72, -7.5);
  roofSlab.castShadow = true;
  storeGroup.add(roofSlab);

  const storeSign = new THREE.Mesh(
    new THREE.BoxGeometry(6.2, 1.1, 0.25),
    new THREE.MeshStandardMaterial({
      map: textures.stationSignMap,
      emissiveMap: textures.stationSignMap,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.45,
      roughness: 0.3,
    }),
  );
  storeSign.position.set(0, 4.45, -2.45);
  storeGroup.add(storeSign);

  // Storage Room Partition Wall (x = 2.2, open doorway between z=-9.8 and z=-7.6)
  const storWallFront = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.55, 5.1), stuccoMat);
  storWallFront.position.set(2.2, 1.78, -5.05);
  const storWallBack = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.55, 2.7), stuccoMat);
  storWallBack.position.set(2.2, 1.78, -11.15);
  const storHeader = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.95, 2.2), stuccoMat);
  storHeader.position.set(2.2, 3.08, -8.7);
  storeGroup.add(storWallFront, storWallBack, storHeader);

  // Checkout Counter & POS Terminal
  const counterGroup = new THREE.Group();
  counterGroup.position.set(-4.1, 0.05, -5.1);
  const counterBase = new THREE.Mesh(
    new THREE.BoxGeometry(2.5, 0.95, 1.05),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.65 }),
  );
  counterBase.position.y = 0.475;
  counterBase.castShadow = true;
  const counterTop = new THREE.Mesh(
    new THREE.BoxGeometry(2.65, 0.08, 1.2),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3 }),
  );
  counterTop.position.y = 0.98;
  const posBody = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.22, 0.38), trimDark);
  posBody.position.set(0.4, 1.12, 0);
  const posScreen = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.26, 0.04),
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.65,
    }),
  );
  posScreen.position.set(0.4, 1.32, -0.08);
  posScreen.rotation.x = -0.25;
  const cashDrawer = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.1, 0.36), trimDark);
  cashDrawer.position.set(-0.35, 1.06, 0.1);

  const checkoutHit = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 1.6, 1.5),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  checkoutHit.position.y = 0.9;
  checkoutHit.userData.interact = { type: 'checkout', id: 'main_checkout' } satisfies InteractableMeta;
  counterGroup.add(counterBase, counterTop, posBody, posScreen, cashDrawer, checkoutHit);
  storeGroup.add(counterGroup);

  // Storage Rack & Interactive Product Crates
  const rackGroup = new THREE.Group();
  rackGroup.position.set(5.5, 0.05, -8.6);
  const rackFrame = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.3, 6.0), trimDark);
  rackFrame.position.set(0.35, 1.15, 0);
  rackFrame.scale.set(0.15, 1, 1);
  rackGroup.add(rackFrame);
  for (const ry of [0.15, 0.95, 1.75]) {
    const tier = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.06, 6.0),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.5, metalness: 0.4 }),
    );
    tier.position.set(0, ry, 0);
    rackGroup.add(tier);
  }
  storeGroup.add(rackGroup);

  const storageCrates = {} as Record<ProductId, StorageCrateRef>;
  const crateProductIds: ProductId[] = [
    'water', 'soda', 'chips', 'chocolate', 'energy', 'coffee', 'sandwich',
  ];
  const crateBaseMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.crateMap,
    roughness: 0.78,
  });

  crateProductIds.forEach((pid, idx) => {
    const cg = new THREE.Group();
    const row = idx < 5 ? 0 : 1;
    const col = idx < 5 ? idx : idx - 5;
    const cz = -10.9 + col * 1.15;
    const cy = row === 0 ? 0.22 : 1.02;
    cg.position.set(5.35, cy, cz);

    const crateBox = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.48, 0.72), crateBaseMat);
    crateBox.position.y = 0.24;
    crateBox.castShadow = true;

    const labelBadge = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.24, 0.42),
      new THREE.MeshStandardMaterial({
        color: PRODUCTS[pid].primaryColor,
        roughness: 0.4,
      }),
    );
    labelBadge.position.set(-0.34, 0.25, 0);

    const fillMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.14, 0.58),
      new THREE.MeshStandardMaterial({ color: PRODUCTS[pid].accentColor, roughness: 0.45 }),
    );
    fillMesh.position.y = 0.51;

    const hitMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.75, 0.9),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    hitMesh.position.y = 0.35;
    hitMesh.userData.interact = {
      type: 'storage_crate',
      id: `crate_${pid}`,
      productId: pid,
    } satisfies InteractableMeta;

    cg.add(crateBox, labelBadge, fillMesh, hitMesh);
    storeGroup.add(cg);
    storageCrates[pid] = { productId: pid, group: cg, hitMesh, fillMesh };
  });

  // Shelves
  const shelf1 = buildDisplayShelf('shelf_1', -1.8, -9.35, 0, 2, false);
  const shelf2 = buildDisplayShelf('shelf_2', -1.8, -11.15, 0, 3, false);
  const shelf3 = buildDisplayShelf('shelf_3', 0.65, -5.95, 0, 3, false);
  shelf3.group.visible = false;

  const fridge1 = buildDisplayShelf('fridge_1', -4.75, -11.7, 0, 3, true);
  fridge1.group.visible = false;

  storeGroup.add(shelf1.group, shelf2.group, shelf3.group, fridge1.group);

  // Store Expansion Annex (x: -10.5..-6.5, z: -10..-3.8)
  const expandAnnex = new THREE.Group();
  expandAnnex.visible = false;
  const annexFloor = new THREE.Mesh(
    new THREE.BoxGeometry(4.0, 0.06, 6.2),
    storeFloor.material,
  );
  annexFloor.position.set(-8.5, 0.045, -6.9);
  const annexBack = new THREE.Mesh(new THREE.BoxGeometry(4.1, 3.6, 0.3), brickMat);
  annexBack.position.set(-8.5, 1.8, -10.1);
  const annexLeft = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3.6, 6.4), brickMat);
  annexLeft.position.set(-10.35, 1.8, -6.9);
  const annexFront = new THREE.Mesh(new THREE.BoxGeometry(4.1, 3.6, 0.3), glassMat);
  annexFront.position.set(-8.5, 1.8, -3.8);
  const annexRoof = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.35, 6.8), trimDark);
  annexRoof.position.set(-8.5, 3.72, -6.9);
  // Cafe table & stools inside annex
  const cafeTable = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.55, 0.06, 12),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.4 }),
  );
  cafeTable.position.set(-8.6, 0.78, -6.8);
  const cafeLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.18, 0.76, 8), trimDark);
  cafeLeg.position.set(-8.6, 0.38, -6.8);
  expandAnnex.add(annexFloor, annexBack, annexLeft, annexFront, annexRoof, cafeTable, cafeLeg);
  storeGroup.add(expandAnnex);

  // Neon Trim & Appearance Upgrade
  const neonTrim = new THREE.Group();
  neonTrim.visible = false;
  const neonMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: new THREE.Color(0x0ea5e9),
    emissiveIntensity: 1.4,
  });
  const neonFront = new THREE.Mesh(new THREE.BoxGeometry(13.5, 0.1, 0.1), neonMat);
  neonFront.position.set(0, 3.55, -2.28);
  const neonCanopy = new THREE.Mesh(new THREE.BoxGeometry(17.7, 0.09, 0.1), neonMat);
  neonCanopy.position.set(4.0, 4.7, 8.38);
  neonTrim.add(neonFront, neonCanopy);
  storeGroup.add(neonTrim);

  root.add(storeGroup);

  // 4b. Car Wash Station (Avtoyuma: wash_1 at x=14.6, wash_2 at x=19.6)
  const wash1 = buildCarWashBay('wash_1', 14.6, -6.5, textures, false);
  const wash2 = buildCarWashBay('wash_2', 19.6, -6.5, textures, false);
  wash1.group.visible = false;
  wash2.group.visible = false;
  root.add(wash1.group, wash2.group);

  // 4c. Home Cabin / Rest Shelter ("EVİMİZ" at x=-18.5, z=-10.0)
  const homeCabin = buildHomeCabin(emissiveFixtures);
  root.add(homeCabin.group);

  // 5. Outdoor Streetlights & Night Lighting Rig
  const streetPoleMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.6 });
  const lampHeadMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: new THREE.Color(0xfbbf24),
    emissiveIntensity: 0.7,
  });
  emissiveFixtures.push(lampHeadMat);

  for (const sx of [-11, 22.8]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 5.4, 8), streetPoleMat);
    pole.position.set(sx, 2.7, 13.5);
    pole.castShadow = true;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 1.3), streetPoleMat);
    arm.position.set(sx, 5.3, 14.0);
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 0.35), lampHeadMat);
    bulb.position.set(sx, 5.2, 14.55);
    root.add(pole, arm, bulb);
  }

  // Unshadowed point lights (budget <= 5 total)
  const canopyLight1 = new THREE.PointLight(0xfff1d6, 0, 18, 1.6);
  canopyLight1.position.set(-0.5, 4.3, 5.2);
  const canopyLight2 = new THREE.PointLight(0xfff1d6, 0, 18, 1.6);
  canopyLight2.position.set(8.5, 4.3, 5.2);
  const storeLight = new THREE.PointLight(0xf8fafc, 1.8, 18, 1.4);
  storeLight.position.set(-0.5, 3.2, -7.2);
  const streetLightLeft = new THREE.PointLight(0xfbbf24, 0, 18, 1.6);
  streetLightLeft.position.set(-11, 4.9, 14.2);
  const streetLightRight = new THREE.PointLight(0xfbbf24, 0, 18, 1.6);
  streetLightRight.position.set(14, 4.9, 14.2);
  root.add(canopyLight1, canopyLight2, storeLight, streetLightLeft, streetLightRight);

  // Register interactables
  interactables.push(
    pump1.group.getObjectByProperty('userData', pump1.group.children.find((c) => c.userData.interact)?.userData)!,
  );
  // Traverse to collect all interactable hit meshes cleanly
  interactables.length = 0;
  root.traverse((obj) => {
    if (obj.userData && obj.userData.interact) {
      interactables.push(obj);
    }
  });

  const shelves: Record<string, ShelfVisualRef> = {
    shelf_1: shelf1,
    shelf_2: shelf2,
    shelf_3: shelf3,
    fridge_1: fridge1,
  };
  const pumps: Record<string, PumpVisualRef> = {
    pump_1: pump1,
    pump_2: pump2,
  };
  const carWashes: Record<string, CarWashVisualRef> = {
    wash_1: wash1,
    wash_2: wash2,
  };

  const updateShelfMeshes = (state: PersistentGameState) => {
    for (const [sid, shelfRef] of Object.entries(shelves)) {
      const shelfState = state.shelves[sid];
      if (!shelfState) continue;
      shelfRef.group.visible = shelfState.unlocked;
      if (!shelfState.unlocked) continue;

      shelfRef.slotGroups.forEach((slotGroup, idx) => {
        while (slotGroup.children.length > 0) {
          const child = slotGroup.children[0];
          slotGroup.remove(child);
        }
        const slot = shelfState.slots[idx];
        if (!slot || !slot.productId || slot.quantity <= 0) return;

        const tiers = [0.25, 0.81, 1.35];
        const itemsToShow = Math.min(slot.quantity, 9);
        for (let n = 0; n < itemsToShow; n++) {
          const tierIdx = n % 3;
          const colIdx = Math.floor(n / 3);
          const itemMesh = createProductItemMesh(slot.productId);
          itemMesh.position.set((colIdx - 1) * 0.18, tiers[tierIdx], 0.08 - (n % 2) * 0.14);
          slotGroup.add(itemMesh);
        }
      });
    }
  };

  const updateStorageCrates = (state: PersistentGameState) => {
    for (const pid of crateProductIds) {
      const ref = storageCrates[pid];
      const unlocked = state.unlockedProducts[pid];
      const stock = state.storageStock[pid] || 0;
      ref.group.visible = unlocked;
      ref.fillMesh.visible = stock > 0;
      ref.fillMesh.scale.y = Math.max(0.3, Math.min(1.3, stock / 12));
    }
  };

  const updateUpgradesVisibility = (state: PersistentGameState) => {
    shelf3.group.visible = state.upgrades.extra_shelf;
    fridge1.group.visible = state.upgrades.refrigerator;
    pump2.group.visible = state.upgrades.second_pump;
    island2Group.visible = state.upgrades.second_pump;
    pump2.active = state.upgrades.second_pump;
    wash1.group.visible = state.upgrades.car_wash;
    wash1.active = state.upgrades.car_wash;
    wash2.group.visible = state.upgrades.car_wash && state.upgrades.car_wash_expand;
    wash2.active = state.upgrades.car_wash && state.upgrades.car_wash_expand;
    wash1.foamArch.visible = state.upgrades.car_wash && state.upgrades.car_wash_auto;
    wash2.foamArch.visible =
      state.upgrades.car_wash && state.upgrades.car_wash_expand && state.upgrades.car_wash_auto;
    expandAnnex.visible = state.upgrades.expand_shop;
    leftDoorBlocker.visible = !state.upgrades.expand_shop;
    neonTrim.visible = state.upgrades.store_appearance;
    pump1DigitalBadge.visible = state.upgrades.pump_upgrade;
  };

  const updatePumpDisplay = (
    pumpId: string,
    liters: number,
    total: number,
    pricePerLiter: number,
    statusText: string,
  ) => {
    const p = pumps[pumpId];
    if (!p) return;
    drawFuelDisplayCanvas(p.displayCanvas, liters, total, pricePerLiter, statusText);
    p.displayTexture.needsUpdate = true;
  };

  const updateCarWashDisplay = (
    bayId: string,
    progress: number,
    price: number,
    statusText: string,
  ) => {
    const w = carWashes[bayId];
    if (!w) return;
    drawCarWashDisplayCanvas(w.displayCanvas, progress, price, statusText);
    w.displayTexture.needsUpdate = true;
  };

  const updateTotemPrice = (pricePerLiter: number) => {
    drawTotemCanvas(totemCanvas, pricePerLiter);
    totemTexture.needsUpdate = true;
  };

  const setHomeBedCount = (count: 1 | 2) => {
    homeCabin.bed1.visible = true;
    homeCabin.bed2.visible = count === 2;
  };

  return {
    root,
    interactables,
    doorLeft,
    doorRight,
    shelves,
    pumps,
    carWashes,
    storageCrates,
    upgradeGroups: {
      shelf3: shelf3.group,
      fridge1: fridge1.group,
      pump2: pump2.group,
      wash2: wash2.group,
      expandAnnex,
      leftDoorBlocker,
      neonTrim,
      pump1DigitalBadge,
    },
    nightLights: {
      canopyLights: [canopyLight1, canopyLight2],
      storeLight,
      streetLightLeft,
      streetLightRight,
      emissiveFixtures,
    },
    totemCanvas,
    totemTexture,
    updateShelfMeshes,
    updateStorageCrates,
    updateUpgradesVisibility,
    setHomeBedCount,
    updatePumpDisplay,
    updateCarWashDisplay,
    updateTotemPrice,
    dispose: () => {
      pump1.displayTexture.dispose();
      pump2.displayTexture.dispose();
      wash1.displayTexture.dispose();
      wash2.displayTexture.dispose();
      totemTexture.dispose();
      homeCabin.signTexture.dispose();
      disposableGeometries.forEach((g) => g.dispose());
      disposableMaterials.forEach((m) => m.dispose());
    },
  };
}
