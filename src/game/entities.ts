import * as THREE from 'three';
import { STAFF_MAP } from './constants';
import { CheckoutItem, ProductId, StaffRole } from '../types/game';

export type VehicleStyle = 'sedan' | 'pickup' | 'van';

export interface VehicleActor {
  id: string;
  style: VehicleStyle;
  colorHex: number;
  group: THREE.Group;
  wheels: THREE.Mesh[];
  headlightsMat: THREE.MeshStandardMaterial;
  taillightsMat: THREE.MeshStandardMaterial;
  isCustomerCar: boolean;
  laneDir: number; // +1 or -1 for highway traffic
  speed: number;
  state:
    | 'highway'
    | 'approaching_pump'
    | 'at_pump'
    | 'leaving_pump'
    | 'approaching_wash'
    | 'at_wash'
    | 'leaving_wash';
  pumpId: string | null;
  washBayId: string | null;
  targetFuelLiters: number;
  waypoints: Array<{ x: number; z: number }>;
  waitTimer: number;
}

export type CustomerState =
  | 'entering'
  | 'browsing'
  | 'queuing'
  | 'leaving';

export interface CustomerActor {
  id: string;
  group: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  carriedBoxMesh: THREE.Mesh;
  state: CustomerState;
  waypoints: Array<{ x: number; z: number }>;
  browseTimer: number;
  waitTimer: number;
  maxWaitTime: number;
  cart: CheckoutItem[];
  walkPhase: number;
  unhappy: boolean;
  shirtColor: number;
}

export interface RemotePlayerActor {
  clientId: string;
  username: string;
  group: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  carriedBoxMesh: THREE.Mesh;
  nameSprite: THREE.Sprite;
  nameTexture: THREE.CanvasTexture;
  targetX: number;
  targetY: number;
  targetZ: number;
  targetYaw: number;
  isMoving: boolean;
  sprinting: boolean;
  walkPhase: number;
  carriedProductId: ProductId | null;
  carriedUnits: number;
  lastUpdateAt: number;
}

export interface WorkerActor {
  role: StaffRole;
  group: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  carriedBoxMesh: THREE.Mesh;
  waypoints: Array<{ x: number; z: number }>;
  walkPhase: number;
  taskTimer: number;
  stockerPhase: 'idle' | 'to_storage' | 'to_shelf' | 'returning';
  stockerJob: { shelfId: string; productId: ProductId; units: number } | null;
  targetPumpId: string | null;
}

const CAR_PALETTE = [
  0x2563eb,
  0xdc2626,
  0x0f766e,
  0xd97706,
  0x475569,
  0xf8fafc,
  0x7c3aed,
];

const SHIRT_PALETTE = [
  0x0284c7,
  0xe11d48,
  0x059669,
  0xd97706,
  0x6366f1,
  0x334155,
];

export function createCompositeVehicle(
  id: string,
  style: VehicleStyle,
  colorHex: number,
  contactShadowMap: THREE.Texture,
  isCustomerCar: boolean,
): VehicleActor {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.25,
    metalness: 0.55,
  });
  const cabinGlassMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.12,
    metalness: 0.85,
  });
  const bumperMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.75,
    metalness: 0.2,
  });
  const wheelMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.85,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.25,
    metalness: 0.8,
  });
  const headlightsMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: new THREE.Color(0xfef08a),
    emissiveIntensity: 0.4,
  });
  const taillightsMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: new THREE.Color(0xdc2626),
    emissiveIntensity: 0.5,
  });

  const length = style === 'van' ? 4.4 : style === 'pickup' ? 4.2 : 3.85;
  const width = 1.72;

  // Chassis lower hull (oriented along +Z forward so rotation.y aligns naturally)
  const hull = new THREE.Mesh(new THREE.BoxGeometry(width, 0.56, length), bodyMat);
  hull.position.y = 0.58;
  hull.castShadow = true;
  group.add(hull);

  // Cabin upper silhouette
  const cabinLen = style === 'van' ? 3.2 : style === 'pickup' ? 1.55 : 1.95;
  const cabinZ = style === 'van' ? -0.15 : style === 'pickup' ? 0.35 : -0.15;
  const cabinH = style === 'van' ? 0.82 : 0.58;
  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(width - 0.18, cabinH, cabinLen),
    bodyMat,
  );
  cabin.position.set(0, 0.86 + cabinH / 2, cabinZ);
  cabin.castShadow = true;
  group.add(cabin);

  // Windshield & rear glass inset
  const glass = new THREE.Mesh(
    new THREE.BoxGeometry(width - 0.12, cabinH * 0.68, cabinLen - 0.14),
    cabinGlassMat,
  );
  glass.position.set(0, 0.86 + cabinH * 0.48, cabinZ);
  group.add(glass);

  // Bumpers
  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(width + 0.04, 0.18, 0.16), bumperMat);
  frontBumper.position.set(0, 0.34, length / 2 + 0.04);
  const rearBumper = frontBumper.clone();
  rearBumper.position.z = -length / 2 - 0.04;
  group.add(frontBumper, rearBumper);

  // Headlights & Taillights
  for (const sx of [-0.58, 0.58]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.06), headlightsMat);
    hl.position.set(sx, 0.6, length / 2 + 0.01);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.06), taillightsMat);
    tl.position.set(sx, 0.62, -length / 2 - 0.01);
    group.add(hl, tl);
  }

  // 4 Wheels
  const wheels: THREE.Mesh[] = [];
  const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.23, 8);
  rimGeo.rotateZ(Math.PI / 2);

  const wheelCoords: Array<[number, number]> = [
    [-width / 2 + 0.02, length * 0.3],
    [width / 2 - 0.02, length * 0.3],
    [-width / 2 + 0.02, -length * 0.3],
    [width / 2 - 0.02, -length * 0.3],
  ];
  for (const [wx, wz] of wheelCoords) {
    const wMesh = new THREE.Mesh(wheelGeo, wheelMat);
    wMesh.position.set(wx, 0.32, wz);
    const rim = new THREE.Mesh(rimGeo, rimMat);
    wMesh.add(rim);
    group.add(wMesh);
    wheels.push(wMesh);
  }

  // Soft Contact Shadow Disc under vehicle
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(width + 0.6, length + 0.6),
    new THREE.MeshBasicMaterial({
      map: contactShadowMap,
      transparent: true,
      depthWrite: false,
      opacity: 0.42,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  group.add(shadow);

  return {
    id,
    style,
    colorHex,
    group,
    wheels,
    headlightsMat,
    taillightsMat,
    isCustomerCar,
    laneDir: 1,
    speed: 10,
    state: isCustomerCar ? 'approaching_pump' : 'highway',
    pumpId: null,
    washBayId: null,
    targetFuelLiters: 18 + Math.round(Math.random() * 22),
    waypoints: [],
    waitTimer: 0,
  };
}

export function createCompositeCustomer(
  id: string,
  contactShadowMap: THREE.Texture,
  forcedShirtColor?: number,
): CustomerActor {
  const group = new THREE.Group();
  const shirtHex =
    forcedShirtColor ?? SHIRT_PALETTE[Math.floor(Math.random() * SHIRT_PALETTE.length)];
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe6b89c, roughness: 0.72 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.78 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x291d16, roughness: 0.9 });

  // Torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.62, 0.26), shirtMat);
  torso.position.y = 1.06;
  torso.castShadow = true;

  // Head + Hair cap
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), skinMat);
  head.position.y = 1.56;
  head.castShadow = true;
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.166, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), hairMat);
  hair.position.y = 1.58;

  // Legs pivoted at hips
  const legGeo = new THREE.BoxGeometry(0.17, 0.72, 0.18);
  legGeo.translate(0, -0.36, 0);
  const leftLeg = new THREE.Mesh(legGeo, pantsMat);
  leftLeg.position.set(-0.12, 0.75, 0);
  leftLeg.castShadow = true;
  const rightLeg = new THREE.Mesh(legGeo, pantsMat);
  rightLeg.position.set(0.12, 0.75, 0);
  rightLeg.castShadow = true;

  // Arms pivoted at shoulders
  const armGeo = new THREE.BoxGeometry(0.14, 0.56, 0.14);
  armGeo.translate(0, -0.25, 0);
  const leftArm = new THREE.Mesh(armGeo, shirtMat);
  leftArm.position.set(-0.32, 1.32, 0);
  const rightArm = new THREE.Mesh(armGeo, shirtMat);
  rightArm.position.set(0.32, 1.32, 0);

  // Shopping item/bag held when cart has items
  const carriedBoxMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.24, 0.22),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.6 }),
  );
  carriedBoxMesh.position.set(0, 1.0, 0.28);
  carriedBoxMesh.visible = false;

  // Contact shadow disc
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.36, 14),
    new THREE.MeshBasicMaterial({
      map: contactShadowMap,
      transparent: true,
      depthWrite: false,
      opacity: 0.4,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.06;

  group.add(torso, head, hair, leftLeg, rightLeg, leftArm, rightArm, carriedBoxMesh, shadow);

  return {
    id,
    group,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    carriedBoxMesh,
    state: 'entering',
    waypoints: [],
    browseTimer: 0,
    waitTimer: 0,
    maxWaitTime: 48,
    cart: [],
    walkPhase: 0,
    unhappy: false,
    shirtColor: shirtHex,
  };
}

export function pickRandomCarColor(): number {
  return CAR_PALETTE[Math.floor(Math.random() * CAR_PALETTE.length)];
}

export function pickRandomVehicleStyle(): VehicleStyle {
  const r = Math.random();
  if (r < 0.55) return 'sedan';
  if (r < 0.85) return 'pickup';
  return 'van';
}

export function createCompositeWorker(
  role: StaffRole,
  contactShadowMap: THREE.Texture,
): WorkerActor {
  const def = STAFF_MAP[role];
  const group = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe2b193, roughness: 0.72 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: def.shirtColor, roughness: 0.72 });
  const accentMat = new THREE.MeshStandardMaterial({ color: def.accentColor, roughness: 0.55 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 });

  // Torso + uniform vest/apron accent
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.64, 0.28), shirtMat);
  torso.position.y = 1.06;
  torso.castShadow = true;

  const badge = new THREE.Mesh(new THREE.BoxGeometry(0.49, 0.26, 0.3), accentMat);
  badge.position.y = role === 'cashier' ? 0.92 : 1.12;

  // Head + Work Cap
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), skinMat);
  head.position.y = 1.56;
  head.castShadow = true;

  const capCrown = new THREE.Mesh(
    new THREE.SphereGeometry(0.168, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.52),
    shirtMat,
  );
  capCrown.position.y = 1.59;
  const capBrim = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.03, 0.14), accentMat);
  capBrim.position.set(0, 1.61, 0.14);

  // Legs
  const legGeo = new THREE.BoxGeometry(0.18, 0.72, 0.18);
  legGeo.translate(0, -0.36, 0);
  const leftLeg = new THREE.Mesh(legGeo, pantsMat);
  leftLeg.position.set(-0.12, 0.75, 0);
  leftLeg.castShadow = true;
  const rightLeg = new THREE.Mesh(legGeo, pantsMat);
  rightLeg.position.set(0.12, 0.75, 0);
  rightLeg.castShadow = true;

  // Arms
  const armGeo = new THREE.BoxGeometry(0.14, 0.56, 0.14);
  armGeo.translate(0, -0.25, 0);
  const leftArm = new THREE.Mesh(armGeo, shirtMat);
  leftArm.position.set(-0.33, 1.32, 0);
  const rightArm = new THREE.Mesh(armGeo, shirtMat);
  rightArm.position.set(0.33, 1.32, 0);

  // Carried supply box for stocker
  const carriedBoxMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.26, 0.3),
    new THREE.MeshStandardMaterial({ color: 0xc28e52, roughness: 0.78 }),
  );
  carriedBoxMesh.position.set(0, 1.04, 0.3);
  carriedBoxMesh.visible = false;

  // Contact shadow disc
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.38, 14),
    new THREE.MeshBasicMaterial({
      map: contactShadowMap,
      transparent: true,
      depthWrite: false,
      opacity: 0.4,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.06;

  group.add(
    torso,
    badge,
    head,
    capCrown,
    capBrim,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    carriedBoxMesh,
    shadow,
  );

  // Set default home position per role
  if (role === 'pump_attendant') {
    group.position.set(-1.6, 0, 4.4);
  } else if (role === 'pump_attendant_2') {
    group.position.set(7.2, 0, 4.4);
  } else if (role === 'car_washer') {
    group.position.set(11.4, 0, -4.8);
  } else if (role === 'cashier') {
    group.position.set(-4.1, 0, -6.1);
  } else {
    group.position.set(3.4, 0, -8.7);
  }

  return {
    role,
    group,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    carriedBoxMesh,
    waypoints: [],
    walkPhase: 0,
    taskTimer: 0,
    stockerPhase: 'idle',
    stockerJob: null,
    targetPumpId: null,
  };
}

function createUsernameLabelTexture(username: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Dark pill badge with amber/cyan border
  const padX = 24;
  const padY = 20;
  const w = canvas.width - padX * 2;
  const h = canvas.height - padY * 2;
  const r = 24;

  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  ctx.beginPath();
  ctx.moveTo(padX + r, padY);
  ctx.lineTo(padX + w - r, padY);
  ctx.quadraticCurveTo(padX + w, padY, padX + w, padY + r);
  ctx.lineTo(padX + w, padY + h - r);
  ctx.quadraticCurveTo(padX + w, padY + h, padX + w - r, padY + h);
  ctx.lineTo(padX + r, padY + h);
  ctx.quadraticCurveTo(padX, padY + h, padX, padY + h - r);
  ctx.lineTo(padX, padY + r);
  ctx.quadraticCurveTo(padX, padY, padX + r, padY);
  ctx.closePath();
  ctx.fill();

  ctx.lineWidth = 5;
  ctx.strokeStyle = '#38bdf8';
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 46px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(username.slice(0, 16), canvas.width / 2, canvas.height / 2 + 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createCompositeRemotePlayer(
  clientId: string,
  username: string,
  contactShadowMap: THREE.Texture,
): RemotePlayerActor {
  const group = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe6b89c, roughness: 0.72 });
  const jacketMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.65 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.86 });
  const bootsMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 });
  const packMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.75 });

  // Torso + co-op hi-vis vest trim
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.66, 0.28), jacketMat);
  torso.position.y = 1.07;
  torso.castShadow = true;

  const vestStripe = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.12, 0.3), trimMat);
  vestStripe.position.y = 1.08;

  // Small shoulder radio/backpack so player reads clearly from behind too
  const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.38, 0.14), packMat);
  backpack.position.set(0, 1.1, -0.2);

  // Head + Cap + Visor
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.165, 12, 10), skinMat);
  head.position.y = 1.58;
  head.castShadow = true;

  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(0.172, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.52),
    jacketMat,
  );
  cap.position.y = 1.6;
  const brim = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.03, 0.14), trimMat);
  brim.position.set(0, 1.62, 0.15);

  // Legs + boots pivoted at hips
  const legGeo = new THREE.BoxGeometry(0.18, 0.72, 0.18);
  legGeo.translate(0, -0.36, 0);
  const leftLeg = new THREE.Mesh(legGeo, pantsMat);
  leftLeg.position.set(-0.125, 0.75, 0);
  leftLeg.castShadow = true;
  const rightLeg = new THREE.Mesh(legGeo, pantsMat);
  rightLeg.position.set(0.125, 0.75, 0);
  rightLeg.castShadow = true;

  const bootGeo = new THREE.BoxGeometry(0.19, 0.12, 0.24);
  const leftBoot = new THREE.Mesh(bootGeo, bootsMat);
  leftBoot.position.set(0, -0.68, 0.03);
  leftLeg.add(leftBoot);
  const rightBoot = new THREE.Mesh(bootGeo, bootsMat);
  rightBoot.position.set(0, -0.68, 0.03);
  rightLeg.add(rightBoot);

  // Arms pivoted at shoulders
  const armGeo = new THREE.BoxGeometry(0.15, 0.56, 0.15);
  armGeo.translate(0, -0.25, 0);
  const leftArm = new THREE.Mesh(armGeo, jacketMat);
  leftArm.position.set(-0.34, 1.33, 0);
  const rightArm = new THREE.Mesh(armGeo, jacketMat);
  rightArm.position.set(0.34, 1.33, 0);

  // Carried supply box when partner holds product crates
  const carriedBoxMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.28, 0.32),
    new THREE.MeshStandardMaterial({ color: 0xc28e52, roughness: 0.78 }),
  );
  carriedBoxMesh.position.set(0, 1.05, 0.34);
  carriedBoxMesh.visible = false;

  // Grounded contact shadow disc
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.4, 14),
    new THREE.MeshBasicMaterial({
      map: contactShadowMap,
      transparent: true,
      depthWrite: false,
      opacity: 0.42,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.05;

  // Floating 3D username billboard sprite
  const nameTexture = createUsernameLabelTexture(username);
  const nameSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: nameTexture,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    }),
  );
  nameSprite.position.set(0, 2.15, 0);
  nameSprite.scale.set(1.5, 0.38, 1);
  nameSprite.renderOrder = 10;

  group.add(
    torso,
    vestStripe,
    backpack,
    head,
    cap,
    brim,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    carriedBoxMesh,
    shadow,
    nameSprite,
  );

  return {
    clientId,
    username,
    group,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    carriedBoxMesh,
    nameSprite,
    nameTexture,
    targetX: -2.0,
    targetY: 1.68,
    targetZ: 2.6,
    targetYaw: -0.38,
    isMoving: false,
    sprinting: false,
    walkPhase: 0,
    carriedProductId: null,
    carriedUnits: 0,
    lastUpdateAt: performance.now(),
  };
}

export function updateRemotePlayerUsername(actor: RemotePlayerActor, nextName: string): void {
  if (actor.username === nextName) return;
  actor.username = nextName;
  actor.nameTexture.dispose();
  const nextTex = createUsernameLabelTexture(nextName);
  actor.nameTexture = nextTex;
  actor.nameSprite.material.map = nextTex;
  actor.nameSprite.material.needsUpdate = true;
}

export function disposeRemotePlayer(actor: RemotePlayerActor): void {
  actor.nameTexture.dispose();
  actor.group.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Sprite) {
      obj.geometry.dispose();
      if (Array.isArray(obj.material)) {
        obj.material.forEach((m) => m.dispose());
      } else {
        obj.material.dispose();
      }
    }
  });
}


