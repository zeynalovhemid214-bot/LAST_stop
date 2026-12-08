import {
  ProductDefinition,
  ProductId,
  StaffDefinition,
  StaffRole,
  UpgradeDefinition,
  UpgradeId,
} from '../types/game';

export const SAVE_STORAGE_KEY = 'last_stop_save_v1';
export const SETTINGS_STORAGE_KEY = 'last_stop_settings_v1';

export const FUEL_WHOLESALE_PRICE_PER_LITER = 1.05;
export const FUEL_DEFAULT_RETAIL_PRICE = 1.60;
export const FUEL_MIN_PRICE = 1.15;
export const FUEL_MAX_PRICE = 2.60;

export const CAR_WASH_SUPPLY_COST = 3.50;
export const CAR_WASH_DEFAULT_PRICE = 14.00;
export const CAR_WASH_MIN_PRICE = 8.00;
export const CAR_WASH_MAX_PRICE = 24.00;
export const DAILY_STATION_UPKEEP_BASE = 28;

export const PRODUCT_ORDER: ProductId[] = [
  'water',
  'soda',
  'chips',
  'chocolate',
  'energy',
  'coffee',
  'sandwich',
];

export const PRODUCTS: Record<ProductId, ProductDefinition> = {
  water: {
    id: 'water',
    nameAz: 'Su',
    category: 'drink',
    wholesalePrice: 0.45,
    boxSize: 6,
    defaultRetailPrice: 1.20,
    minRetailPrice: 0.60,
    maxRetailPrice: 3.00,
    primaryColor: 0x38bdf8,
    accentColor: 0xe0f2fe,
  },
  soda: {
    id: 'soda',
    nameAz: 'Qazlı içki',
    category: 'drink',
    wholesalePrice: 0.85,
    boxSize: 6,
    defaultRetailPrice: 2.00,
    minRetailPrice: 1.00,
    maxRetailPrice: 4.50,
    primaryColor: 0xdc2626,
    accentColor: 0xfef2f2,
  },
  chips: {
    id: 'chips',
    nameAz: 'Çips',
    category: 'snack',
    wholesalePrice: 1.10,
    boxSize: 6,
    defaultRetailPrice: 2.50,
    minRetailPrice: 1.30,
    maxRetailPrice: 5.50,
    primaryColor: 0xf59e0b,
    accentColor: 0x78350f,
  },
  chocolate: {
    id: 'chocolate',
    nameAz: 'Şokolad',
    category: 'snack',
    wholesalePrice: 1.25,
    boxSize: 6,
    defaultRetailPrice: 2.80,
    minRetailPrice: 1.50,
    maxRetailPrice: 6.00,
    primaryColor: 0x5c3317,
    accentColor: 0xfbbf24,
  },
  energy: {
    id: 'energy',
    nameAz: 'Enerji içkisi',
    category: 'drink',
    wholesalePrice: 1.60,
    boxSize: 6,
    defaultRetailPrice: 3.60,
    minRetailPrice: 1.90,
    maxRetailPrice: 7.50,
    primaryColor: 0x16a34a,
    accentColor: 0xa3e635,
  },
  coffee: {
    id: 'coffee',
    nameAz: 'Qəhvə',
    category: 'fresh',
    wholesalePrice: 1.40,
    boxSize: 6,
    defaultRetailPrice: 3.80,
    minRetailPrice: 1.80,
    maxRetailPrice: 8.00,
    primaryColor: 0x451a03,
    accentColor: 0xfde68a,
    unlockUpgrade: 'extra_products',
  },
  sandwich: {
    id: 'sandwich',
    nameAz: 'Sendviç',
    category: 'fresh',
    wholesalePrice: 2.10,
    boxSize: 6,
    defaultRetailPrice: 5.20,
    minRetailPrice: 2.50,
    maxRetailPrice: 10.00,
    primaryColor: 0xca8a04,
    accentColor: 0x4ade80,
    unlockUpgrade: 'extra_products',
  },
};

export const UPGRADES: UpgradeDefinition[] = [
  {
    id: 'extra_shelf',
    nameAz: 'Əlavə Məhsul Rəfi',
    descriptionAz: 'Mağazada əlavə satış rəfi quraşdırır və məhsul tutumunu artırır.',
    price: 280,
    requiredLevel: 1,
  },
  {
    id: 'store_appearance',
    nameAz: 'Neon Dekor və İşıqlandırma',
    descriptionAz: 'Fasad işıqlarını və görünüşü yeniləyir, müştəri məmnuniyyətini artırır.',
    price: 360,
    requiredLevel: 1,
  },
  {
    id: 'extra_products',
    nameAz: 'Yeni Məhsul Çeşidləri',
    descriptionAz: 'Qəhvə və Sendviç kimi yüksək gəlirli yeni məhsulları açır.',
    price: 420,
    requiredLevel: 2,
  },
  {
    id: 'pump_upgrade',
    nameAz: 'Sürətli Nasos Sistemi',
    descriptionAz: 'Yanacaq doldurma sürətini iki dəfə artırır və rəqəmsal panel əlavə edir.',
    price: 460,
    requiredLevel: 2,
  },
  {
    id: 'refrigerator',
    nameAz: 'Soyuducu Vitrin',
    descriptionAz: 'İşıqlı soyuducu quraşdırır və soyuq içkilərə tələbatı artırır.',
    price: 500,
    requiredLevel: 2,
  },
  {
    id: 'car_wash',
    nameAz: 'Avtoyuma Məntəqəsi',
    descriptionAz: 'Məntəqənin yanında maşın yuma boksu tikir və əlavə gəlir mənbəyi açır.',
    price: 620,
    requiredLevel: 2,
  },
  {
    id: 'car_wash_auto',
    nameAz: 'Avtomatik Fırça və Köpük',
    descriptionAz: 'Avtoyuma sürətini 2 dəfə artırır və yuma qiymətinə +25% keyfiyyət bonusu verir.',
    price: 540,
    requiredLevel: 3,
    unlockUpgrade: 'car_wash',
  },
  {
    id: 'second_pump',
    nameAz: 'İkinci Yanacaq Nasosu',
    descriptionAz: 'Eyni anda iki avtomobilə yanacaq doldurmaq üçün 2-ci nasosu aktiv edir.',
    price: 720,
    requiredLevel: 3,
  },
  {
    id: 'car_wash_expand',
    nameAz: 'Avtoyumanı Böyüt (2-ci Boks)',
    descriptionAz: 'Maşın yuma sahəsini genişləndirərək eyni anda 2 avtomobil üçün əlavə boks açır.',
    price: 780,
    requiredLevel: 3,
    unlockUpgrade: 'car_wash',
  },
  {
    id: 'expand_shop',
    nameAz: 'Mağazanı Genişləndir',
    descriptionAz: 'Yan istirahət guşəsi və əlavə vitrin açaraq müştəri axınını artırır.',
    price: 950,
    requiredLevel: 4,
  },
];

export const UPGRADE_MAP: Record<UpgradeId, UpgradeDefinition> = UPGRADES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<UpgradeId, UpgradeDefinition>,
);

export const STAFF_DEFINITIONS: StaffDefinition[] = [
  {
    id: 'pump_attendant',
    nameAz: 'Pompaçı (1-ci Nasos)',
    roleTitleAz: '1-ci Nasos Operatoru',
    descriptionAz: '1-ci nasosa yaxınlaşan avtomobillərə avtomatik yanacaq doldurur və ödənişi qəbul edir.',
    hireCost: 420,
    dailyWage: 45,
    shirtColor: 0xea580c,
    accentColor: 0xfacc15,
  },
  {
    id: 'pump_attendant_2',
    nameAz: 'Pompaçı (2-ci Nasos)',
    roleTitleAz: '2-ci Nasos Operatoru',
    descriptionAz: '2-ci nasosa gələn avtomobillərə ayrıca xidmət göstərir, yanacaq doldurur və ödənişi alır.',
    hireCost: 480,
    dailyWage: 50,
    shirtColor: 0x0d9488,
    accentColor: 0xfacc15,
    unlockUpgrade: 'second_pump',
  },
  {
    id: 'car_washer',
    nameAz: 'Avtoyuma İşçisi',
    roleTitleAz: 'Maşın Yuma Operatoru',
    descriptionAz: 'Avtoyuma bokslarına girən avtomobilləri avtomatik yuyur və ödənişi qəbul edir.',
    hireCost: 400,
    dailyWage: 42,
    shirtColor: 0x0284c7,
    accentColor: 0x67e8f9,
    unlockUpgrade: 'car_wash',
  },
  {
    id: 'cashier',
    nameAz: 'Marketçi (Kassir)',
    roleTitleAz: 'Kassa İşçisi',
    descriptionAz: 'Kassada dayanaraq növbədəki müştərilərin məhsullarını skan edir və satışı tamamlayır.',
    hireCost: 380,
    dailyWage: 40,
    shirtColor: 0x1d4ed8,
    accentColor: 0xe2e8f0,
  },
  {
    id: 'stocker',
    nameAz: 'Rəf Dolduran',
    roleTitleAz: 'Anbar və Rəf İşçisi',
    descriptionAz: 'Anbardan məhsul qutularını götürüb boşalan mağaza rəflərini avtomatik doldurur.',
    hireCost: 340,
    dailyWage: 35,
    shirtColor: 0x15803d,
    accentColor: 0xfde047,
  },
];

export const STAFF_MAP: Record<StaffRole, StaffDefinition> = STAFF_DEFINITIONS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<StaffRole, StaffDefinition>,
);

// World layout coordinates (in meters)
export const WORLD_BOUNDS = {
  minX: -24,
  maxX: 26,
  minZ: -20,
  maxZ: 14, // Road starts around z = 14.5
};

export const STORE_LAYOUT = {
  minX: -6.5,
  maxX: 6.5,
  minZ: -12.5,
  maxZ: -2.5,
  doorX: 0,
  doorZ: -2.5,
  doorHalfWidth: 1.2,
  storageWallX: 2.2,
  storageDoorZ: -8.6,
};
