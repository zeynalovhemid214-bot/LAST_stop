export interface AABB {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  enabled?: boolean;
}

export interface WorldBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

/**
 * Resolves a 2D horizontal circle (x, z, radius) against a list of AABB colliders
 * and clamps the result within world bounds.
 */
export function resolveCircleCollisions(
  x: number,
  z: number,
  radius: number,
  colliders: AABB[],
  bounds: WorldBounds,
): { x: number; z: number } {
  let rx = x;
  let rz = z;

  // Iterative resolution (2 passes prevents corner snagging)
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < colliders.length; i++) {
      const box = colliders[i];
      if (box.enabled === false) continue;

      const closestX = Math.max(box.minX, Math.min(rx, box.maxX));
      const closestZ = Math.max(box.minZ, Math.min(rz, box.maxZ));

      const dx = rx - closestX;
      const dz = rz - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < radius * radius) {
        if (distSq > 1e-6) {
          const dist = Math.sqrt(distSq);
          const overlap = radius - dist;
          rx += (dx / dist) * overlap;
          rz += (dz / dist) * overlap;
        } else {
          // Center inside AABB: push out along shallowest axis
          const penLeft = Math.abs(rx - box.minX);
          const penRight = Math.abs(box.maxX - rx);
          const penTop = Math.abs(rz - box.minZ);
          const penBottom = Math.abs(box.maxZ - rz);
          const minPen = Math.min(penLeft, penRight, penTop, penBottom);

          if (minPen === penLeft) rx = box.minX - radius;
          else if (minPen === penRight) rx = box.maxX + radius;
          else if (minPen === penTop) rz = box.minZ - radius;
          else rz = box.maxZ + radius;
        }
      }
    }

    rx = Math.max(bounds.minX + radius, Math.min(bounds.maxX - radius, rx));
    rz = Math.max(bounds.minZ + radius, Math.min(bounds.maxZ - radius, rz));
  }

  return { x: rx, z: rz };
}

export function buildStaticColliders(upgrades: {
  extra_shelf: boolean;
  refrigerator: boolean;
  second_pump: boolean;
  expand_shop: boolean;
  car_wash?: boolean;
  car_wash_expand?: boolean;
  isOnlineCoop?: boolean;
}): AABB[] {
  const list: AABB[] = [
    // Store Back Wall (z = -12.5)
    { id: 'store_back_wall', minX: -6.7, maxX: 6.7, minZ: -12.75, maxZ: -12.25 },
    // Store Left Wall (x = -6.5) - leaves opening when expand_shop is bought
    { id: 'store_left_wall_front', minX: -6.75, maxX: -6.25, minZ: -5.2, maxZ: -2.4 },
    {
      id: 'store_left_wall_door_block',
      minX: -6.75,
      maxX: -6.25,
      minZ: -7.6,
      maxZ: -5.2,
      enabled: !upgrades.expand_shop,
    },
    { id: 'store_left_wall_back', minX: -6.75, maxX: -6.25, minZ: -12.6, maxZ: -7.6 },

    // Store Right Wall (x = 6.5)
    { id: 'store_right_wall', minX: 6.25, maxX: 6.75, minZ: -12.6, maxZ: -2.4 },

    // Store Front Wall left & right of entrance door (door x: -1.2 to +1.2)
    { id: 'store_front_left', minX: -6.6, maxX: -1.25, minZ: -2.75, maxZ: -2.25 },
    { id: 'store_front_right', minX: 1.25, maxX: 6.6, minZ: -2.75, maxZ: -2.25 },

    // Storage divider wall inside store (x = 2.2, doorway at z = -9.6 to -7.6)
    { id: 'storage_wall_front', minX: 2.0, maxX: 2.4, minZ: -7.6, maxZ: -2.5 },
    { id: 'storage_wall_back', minX: 2.0, maxX: 2.4, minZ: -12.5, maxZ: -9.8 },

    // Checkout Counter (near front-left inside store)
    { id: 'checkout_counter', minX: -5.4, maxX: -2.8, minZ: -5.8, maxZ: -4.4 },

    // Shelf 1 (Snacks, center-left)
    { id: 'shelf_1', minX: -3.2, maxX: -0.4, minZ: -9.8, maxZ: -8.9 },
    // Shelf 2 (Drinks, center-left back)
    { id: 'shelf_2', minX: -3.2, maxX: -0.4, minZ: -11.6, maxZ: -10.7 },
    // Shelf 3 (Extra Shelf, unlocked)
    {
      id: 'shelf_3',
      minX: -0.3,
      maxX: 1.6,
      minZ: -6.4,
      maxZ: -5.5,
      enabled: upgrades.extra_shelf,
    },
    // Refrigerator (against back wall left)
    {
      id: 'fridge_1',
      minX: -5.8,
      maxX: -3.7,
      minZ: -12.2,
      maxZ: -11.2,
      enabled: upgrades.refrigerator,
    },
    // Storage Rack (inside storage room right wall)
    { id: 'storage_rack', minX: 4.9, maxX: 6.1, minZ: -11.8, maxZ: -5.5 },

    // Fuel Island 1 & Canopy Pillars
    { id: 'pump_island_1', minX: -2.8, maxX: 2.8, minZ: 4.3, maxZ: 6.1 },
    // Fuel Island 2 (unlocked via second_pump)
    {
      id: 'pump_island_2',
      minX: 6.2,
      maxX: 11.4,
      minZ: 4.3,
      maxZ: 6.1,
      enabled: upgrades.second_pump,
    },
    // Car Wash Control Kiosk (x=11.6..12.6, z=-7.2..-5.8) & Bay 1 Side Posts
    {
      id: 'car_wash_kiosk',
      minX: 11.5,
      maxX: 12.6,
      minZ: -7.2,
      maxZ: -5.8,
      enabled: Boolean(upgrades.car_wash),
    },
    {
      id: 'car_wash_1_post_l',
      minX: 12.3,
      maxX: 12.8,
      minZ: -9.2,
      maxZ: -8.7,
      enabled: Boolean(upgrades.car_wash),
    },
    {
      id: 'car_wash_1_post_r',
      minX: 16.4,
      maxX: 16.9,
      minZ: -9.2,
      maxZ: -8.7,
      enabled: Boolean(upgrades.car_wash),
    },
    // Price Totem near highway
    { id: 'price_totem', minX: -14.8, maxX: -13.2, minZ: 10.6, maxZ: 12.2 },

    // Home Cabin (x: -21.2..-15.8, z: -12.4..-7.6, doorway x: -19.25..-17.75 at z=-7.6)
    { id: 'cabin_back_wall', minX: -21.35, maxX: -15.65, minZ: -12.6, maxZ: -12.15 },
    { id: 'cabin_left_wall', minX: -21.4, maxX: -20.95, minZ: -12.55, maxZ: -7.45 },
    { id: 'cabin_right_wall', minX: -16.05, maxX: -15.6, minZ: -12.55, maxZ: -7.45 },
    { id: 'cabin_front_left', minX: -21.35, maxX: -19.25, minZ: -7.8, maxZ: -7.4 },
    { id: 'cabin_front_right', minX: -17.75, maxX: -15.65, minZ: -7.8, maxZ: -7.4 },
    // Bed 1 (always present) and Bed 2 (online co-op only)
    { id: 'cabin_bed_1', minX: -20.75, maxX: -19.4, minZ: -11.8, maxZ: -9.5 },
    {
      id: 'cabin_bed_2',
      minX: -17.6,
      maxX: -16.25,
      minZ: -11.8,
      maxZ: -9.5,
      enabled: Boolean(upgrades.isOnlineCoop),
    },
  ];

  if (upgrades.car_wash && upgrades.car_wash_expand) {
    list.push(
      { id: 'car_wash_2_post_r', minX: 21.4, maxX: 21.9, minZ: -9.2, maxZ: -8.7 },
    );
  }

  if (upgrades.expand_shop) {
    list.push(
      { id: 'annex_back', minX: -10.5, maxX: -6.5, minZ: -10.4, maxZ: -9.9 },
      { id: 'annex_left', minX: -10.6, maxX: -10.1, minZ: -10.4, maxZ: -3.5 },
      { id: 'annex_front', minX: -10.5, maxX: -6.5, minZ: -4.0, maxZ: -3.5 },
    );
  }

  return list;
}
