import {
  CheckoutItem,
  PersistentGameState,
  ProductId,
  StaffRole,
  UpgradeId,
} from './game';

export type GameMode = 'single' | 'multiplayer';

export type MultiplayerConnectionStatus =
  | 'disconnected'
  | 'connecting'
  | 'waiting_host'
  | 'connected'
  | 'reconnecting'
  | 'error';

export interface RoomPeer {
  clientId: string;
  username: string;
  isHost: boolean;
  joinedAt: number;
}

export interface PlayerTransformPayload {
  clientId: string;
  username: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  isMoving: boolean;
  sprinting: boolean;
  carriedProductId: ProductId | null;
  carriedUnits: number;
  sentAt: number;
}

export interface SyncedCustomerActor {
  id: string;
  x: number;
  z: number;
  rotY: number;
  state: 'entering' | 'browsing' | 'queuing' | 'leaving';
  hasCart: boolean;
  shirtColor: number;
  isMoving: boolean;
}

export interface SyncedVehicleActor {
  id: string;
  x: number;
  z: number;
  rotY: number;
  style: 'sedan' | 'pickup' | 'van';
  colorHex: number;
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
  isMoving: boolean;
}

export interface SyncedWorkerActor {
  role: StaffRole;
  x: number;
  z: number;
  rotY: number;
  carryingBox: boolean;
  isMoving: boolean;
}

export interface SyncedPumpState {
  pumpId: string;
  status: 'idle' | 'waiting_car' | 'ready' | 'fueling' | 'awaiting_payment';
  liters: number;
  targetLiters: number;
}

export interface SyncedWashState {
  bayId: string;
  status: 'idle' | 'waiting_car' | 'ready' | 'washing' | 'awaiting_payment';
  progress: number;
}

export interface WorldTickPayload {
  seq: number;
  timeOfDay: number;
  dayCount: number;
  pumps: Record<string, SyncedPumpState>;
  washes: Record<string, SyncedWashState>;
  customers: SyncedCustomerActor[];
  vehicles: SyncedVehicleActor[];
  workers: SyncedWorkerActor[];
  checkoutCustomerIds: string[];
  frontCart: CheckoutItem[];
  scannedCount: number;
  sleepReadyIds?: string[];
}

export type CoopActionPayload =
  | { type: 'pickup_crate'; productId: ProductId }
  | { type: 'return_crate'; productId: ProductId; units: number }
  | {
      type: 'restock_shelf';
      shelfId: string;
      productId: ProductId;
      units: number;
    }
  | { type: 'interact_checkout' }
  | { type: 'interact_pump'; pumpId: string }
  | { type: 'interact_car_wash'; bayId: string }
  | { type: 'buy_box'; productId: ProductId }
  | { type: 'buy_upgrade'; upgradeId: UpgradeId }
  | { type: 'hire_staff'; role: StaffRole }
  | { type: 'fire_staff'; role: StaffRole }
  | { type: 'set_product_price'; productId: ProductId; price: number }
  | { type: 'set_fuel_price'; price: number }
  | { type: 'set_wash_price'; price: number }
  | { type: 'toggle_sleep_ready' };

export type CoopActionRequest = CoopActionPayload & {
  reqId: string;
  senderId: string;
};

export type CoopSoundCue = 'pickup' | 'restock' | 'cash' | 'beep' | 'chime' | 'upgrade';

export interface CoopActionResult {
  reqId: string;
  targetId: string;
  ok: boolean;
  notificationAz?: string;
  playSound?: CoopSoundCue;
  grantedCarry?: { productId: ProductId | null; units: number };
}

export interface WorldEventPayload {
  notificationAz?: string;
  playSound?: CoopSoundCue;
  burst?: { x: number; y: number; z: number; count: number; color: number };
  triggerSleep?: boolean;
}

export interface StateSyncPayload {
  state: PersistentGameState;
  started: boolean;
}

export interface MultiplayerHudStatus {
  active: boolean;
  roomCode: string | null;
  isHost: boolean;
  status: MultiplayerConnectionStatus;
  peers: RoomPeer[];
  username: string;
}
