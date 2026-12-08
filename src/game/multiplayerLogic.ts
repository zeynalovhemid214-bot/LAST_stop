import { PlayerTransformPayload, RoomPeer } from '../types/multiplayer';

// Unambiguous uppercase alphanumeric set (omits 0/O, 1/I)
const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateRoomCode(rng: () => number = Math.random): string {
  let code = '';
  for (let i = 0; i < 6; i++) {
    const idx = Math.floor(Math.max(0, Math.min(0.999999, rng())) * ROOM_CODE_ALPHABET.length);
    code += ROOM_CODE_ALPHABET[idx];
  }
  return code;
}

export function normalizeRoomCode(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6);
}

export function isValidRoomCode(code: string): boolean {
  return /^[A-Z0-9]{6}$/.test(code);
}

export function sanitizeUsername(raw: string): string {
  const trimmed = raw.trim().replace(/\s+/g, ' ');
  if (!trimmed) return 'Oyunçu';
  return trimmed.slice(0, 16);
}

export function resolveRoomHost(peers: RoomPeer[]): RoomPeer | null {
  if (peers.length === 0) return null;
  const sorted = [...peers].sort((a, b) => {
    if (a.isHost !== b.isHost) return a.isHost ? -1 : 1;
    if (a.joinedAt !== b.joinedAt) return a.joinedAt - b.joinedAt;
    return a.clientId.localeCompare(b.clientId);
  });
  return sorted[0];
}

export function shouldBroadcastMove(
  prev: PlayerTransformPayload | null,
  next: PlayerTransformPayload,
  elapsedMs: number,
): boolean {
  if (!prev) return true;
  if (elapsedMs < 50) return false; // Cap at <= 20Hz to preserve bandwidth
  if (elapsedMs >= 1000) return true; // Keepalive heartbeat

  const movedDist = Math.hypot(next.x - prev.x, next.z - prev.z);
  const yawDiff = Math.abs(next.yaw - prev.yaw);
  const pitchDiff = Math.abs(next.pitch - prev.pitch);
  const carryChanged =
    next.carriedProductId !== prev.carriedProductId ||
    next.carriedUnits !== prev.carriedUnits;
  const motionChanged =
    next.isMoving !== prev.isMoving || next.sprinting !== prev.sprinting;

  return (
    movedDist > 0.02 ||
    yawDiff > 0.03 ||
    pitchDiff > 0.04 ||
    carryChanged ||
    motionChanged
  );
}

export type SupabaseConfigReason =
  | 'ok'
  | 'missing'
  | 'placeholder'
  | 'secret_key'
  | 'invalid_url'
  | 'invalid_key';

export interface SupabaseConfigDiagnostic {
  configured: boolean;
  reason: SupabaseConfigReason;
  hasUrl: boolean;
  hasKey: boolean;
}

export function normalizeEnvValue(raw: string): string {
  let clean = raw.trim();
  if (
    (clean.startsWith('"') && clean.endsWith('"')) ||
    (clean.startsWith("'") && clean.endsWith("'"))
  ) {
    clean = clean.slice(1, -1).trim();
  }
  return clean;
}

export function diagnosePublicSupabaseConfig(
  url: string,
  anonKey: string,
): SupabaseConfigDiagnostic {
  const cleanUrl = normalizeEnvValue(url).replace(/\/+$/, '');
  const cleanKey = normalizeEnvValue(anonKey);
  const hasUrl = cleanUrl.length > 0;
  const hasKey = cleanKey.length > 0;

  if (!hasUrl || !hasKey) {
    return { configured: false, reason: 'missing', hasUrl, hasKey };
  }

  if (cleanUrl.includes('YOUR_PROJECT') || cleanKey.includes('YOUR_SUPABASE_ANON_KEY')) {
    return { configured: false, reason: 'placeholder', hasUrl, hasKey };
  }

  if (cleanKey.startsWith('sb_secret_')) {
    return { configured: false, reason: 'secret_key', hasUrl, hasKey };
  }

  // Guard against accidentally pasting a Supabase JWT with role=service_role in client env
  const jwtParts = cleanKey.split('.');
  if (jwtParts.length === 3) {
    try {
      const b64 = jwtParts[1].replace(/-/g, '+').replace(/_/g, '/');
      const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
      const json =
        typeof atob === 'function'
          ? atob(padded)
          : Buffer.from(padded, 'base64').toString('utf8');
      const payload = JSON.parse(json) as { role?: string };
      if (payload.role === 'service_role') {
        return { configured: false, reason: 'secret_key', hasUrl, hasKey };
      }
    } catch {
      // ignore non-standard key formats
    }
  }

  let validUrl = false;
  if (!/\s/.test(cleanUrl)) {
    try {
      const parsed = new URL(cleanUrl);
      validUrl =
        (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
        parsed.hostname.includes('.');
    } catch {
      validUrl = false;
    }
  }
  if (!validUrl) {
    return { configured: false, reason: 'invalid_url', hasUrl, hasKey };
  }

  const hasWhitespaceInKey = /\s/.test(cleanKey);
  const looksLikeJwt = jwtParts.length === 3 && cleanKey.startsWith('eyJ') && cleanKey.length >= 40;
  const looksLikePublishable = cleanKey.startsWith('sb_publishable_') && cleanKey.length >= 24;
  const looksLikeGenericOpaqueAnonKey = !hasWhitespaceInKey && cleanKey.length >= 24;
  if (hasWhitespaceInKey || (!looksLikeJwt && !looksLikePublishable && !looksLikeGenericOpaqueAnonKey)) {
    return { configured: false, reason: 'invalid_key', hasUrl, hasKey };
  }

  return { configured: true, reason: 'ok', hasUrl, hasKey };
}

export function isSafePublicSupabaseConfig(url: string, anonKey: string): boolean {
  return diagnosePublicSupabaseConfig(url, anonKey).configured;
}

