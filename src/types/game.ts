export type GamePhase = 'title' | 'playing' | 'paused';

export type ProductId =
  | 'water'
  | 'soda'
  | 'chips'
  | 'chocolate'
  | 'energy'
  | 'coffee'
  | 'sandwich';

export type UpgradeId =
  | 'extra_shelf'
  | 'refrigerator'
  | 'second_pump'
  | 'pump_upgrade'
  | 'expand_shop'
  | 'store_appearance'
  | 'extra_products'
  | 'car_wash'
  | 'car_wash_auto'
  | 'car_wash_expand';

export type GraphicsQuality = 'low' | 'medium' | 'high';

export type StaffRole =
  | 'pump_attendant'
  | 'pump_attendant_2'
  | 'car_washer'
  | 'cashier'
  | 'stocker';

export interface StaffDefinition {
  id: StaffRole;
  nameAz: string;
  roleTitleAz: string;
  descriptionAz: string;
  hireCost: number;
  dailyWage: number;
  shirtColor: number;
  accentColor: number;
  unlockUpgrade?: UpgradeId;
}

export interface ProductDefinition {
  id: ProductId;
  nameAz: string;
  category: 'drink' | 'snack' | 'fresh';
  wholesalePrice: number;
  boxSize: number;
  defaultRetailPrice: number;
  minRetailPrice: number;
  maxRetailPrice: number;
  primaryColor: number;
  accentColor: number;
  unlockUpgrade?: UpgradeId;
}

export interface UpgradeDefinition {
  id: UpgradeId;
  nameAz: string;
  descriptionAz: string;
  price: number;
  requiredLevel: number;
  unlockUpgrade?: UpgradeId;
}

export interface ShelfSlotState {
  productId: ProductId | null;
  quantity: number;
  maxQuantity: number;
}

export interface ShelfState {
  id: string;
  nameAz: string;
  unlocked: boolean;
  isFridge: boolean;
  slots: ShelfSlotState[];
}

export interface CheckoutItem {
  productId: ProductId;
  quantity: number;
  unitPrice: number;
}

export interface PersistentGameState {
  money: number;
  totalRevenue: number;
  customersServed: number;
  fuelSoldLiters: number;
  carsWashed: number;
  satisfaction: number; // 0 to 100
  level: number;
  dayCount: number;
  timeOfDay: number; // 0 to 24 hours (starts at 9.5 = 09:30)
  fuelRetailPrice: number; // per liter
  carWashPrice: number; // per car wash
  storageStock: Record<ProductId, number>; // units in storage boxes
  retailPrices: Record<ProductId, number>;
  shelves: Record<string, ShelfState>;
  upgrades: Record<UpgradeId, boolean>;
  staff: Record<StaffRole, boolean>;
  unlockedProducts: Record<ProductId, boolean>;
  tutorialFlags: {
    restockedOnce: boolean;
    servedCheckoutOnce: boolean;
    fueledCarOnce: boolean;
    washedCarOnce: boolean;
    boughtUpgradeOnce: boolean;
  };
}

export interface GameSettings {
  masterVolume: number; // 0..1
  muted: boolean;
  graphicsQuality: GraphicsQuality;
  mobileControls: boolean;
  mouseSensitivity: number; // 0.4..2.0
}

export interface ActivePumpHud {
  pumpId: string;
  status: 'idle' | 'waiting_car' | 'ready' | 'fueling' | 'awaiting_payment';
  liters: number;
  targetLiters: number;
  totalPrice: number;
}

export interface ActiveCarWashHud {
  bayId: string;
  status: 'idle' | 'waiting_car' | 'ready' | 'washing' | 'awaiting_payment';
  progress: number; // 0..100
  price: number;
}

export interface ActiveCheckoutHud {
  waitingCount: number;
  currentCustomerItems: CheckoutItem[];
  scannedCount: number;
  totalPrice: number;
}

export interface HudSnapshot {
  money: number;
  level: number;
  dayCount: number;
  timeFormatted: string;
  isNight: boolean;
  satisfaction: number;
  objectiveAz: string;
  carriedProductId: ProductId | null;
  carriedUnits: number;
  interactionPromptAz: string | null;
  interactionKeyLabel: string | null;
  pointerLocked: boolean;
  activePump: ActivePumpHud | null;
  activeCarWash: ActiveCarWashHud | null;
  checkout: ActiveCheckoutHud;
  notificationAz: string | null;
  isSleepTime: boolean;
  isSleepingOverlay: boolean;
  sleepReadyCount: number;
  sleepNeededCount: number;
}
