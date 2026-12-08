import assert from 'node:assert/strict';
import test from 'node:test';
import {
  diagnosePublicSupabaseConfig,
  generateRoomCode,
  isSafePublicSupabaseConfig,
  isValidRoomCode,
  normalizeRoomCode,
  resolveRoomHost,
  sanitizeUsername,
  shouldBroadcastMove,
} from './multiplayerLogic';
import { PlayerTransformPayload, RoomPeer } from '../types/multiplayer';

test('generateRoomCode creates valid 6-char uppercase alphanumeric codes', () => {
  const code = generateRoomCode();
  assert.equal(code.length, 6);
  assert.equal(isValidRoomCode(code), true);
  assert.equal(/[01OI]/.test(code), false);
});

test('normalizeRoomCode strips invalid chars, uppercases, and truncates to 6', () => {
  assert.equal(normalizeRoomCode(' ab-12_cd9 '), 'AB12CD');
  assert.equal(normalizeRoomCode('k7m'), 'K7M');
  assert.equal(isValidRoomCode(normalizeRoomCode('k7m9p2')), true);
  assert.equal(isValidRoomCode('ABC'), false);
});

test('sanitizeUsername trims whitespace, limits to 16 chars, and provides fallback', () => {
  assert.equal(sanitizeUsername('   '), 'Oyunçu');
  assert.equal(sanitizeUsername('  Murad   Ali  '), 'Murad Ali');
  assert.equal(sanitizeUsername('VeryLongPlayerNameBeyondSixteen').length, 16);
});

test('resolveRoomHost keeps original host if present and promotes earliest peer on disconnect', () => {
  const hostPeer: RoomPeer = { clientId: 'p1', username: 'Host', isHost: true, joinedAt: 200 };
  const guestPeer: RoomPeer = { clientId: 'p2', username: 'Guest', isHost: false, joinedAt: 300 };

  assert.equal(resolveRoomHost([guestPeer, hostPeer])?.clientId, 'p1');
  // Original host disconnects -> remaining guest is promoted cleanly
  assert.equal(resolveRoomHost([guestPeer])?.clientId, 'p2');
  assert.equal(resolveRoomHost([]), null);
});

test('shouldBroadcastMove throttles sub-50ms sends, detects movement/carry deltas, and sends heartbeat', () => {
  const base: PlayerTransformPayload = {
    clientId: 'p1',
    username: 'Murad',
    x: -2.6,
    y: 1.68,
    z: 2.2,
    yaw: -0.38,
    pitch: -0.02,
    isMoving: false,
    sprinting: false,
    carriedProductId: null,
    carriedUnits: 0,
    sentAt: 1000,
  };

  assert.equal(shouldBroadcastMove(null, base, 0), true);
  // Under 50ms throttle even if moved
  assert.equal(shouldBroadcastMove(base, { ...base, x: -1.0 }, 30), false);
  // Idle unchanged at 120ms -> skip unnecessary traffic
  assert.equal(shouldBroadcastMove(base, { ...base }, 120), false);
  // Moved meaningfully at 60ms -> broadcast
  assert.equal(shouldBroadcastMove(base, { ...base, x: -2.5 }, 60), true);
  // Started carrying box -> broadcast
  assert.equal(
    shouldBroadcastMove(base, { ...base, carriedProductId: 'water', carriedUnits: 6 }, 60),
    true,
  );
  // Unchanged for >= 1000ms -> keepalive heartbeat
  assert.equal(shouldBroadcastMove(base, { ...base }, 1050), true);
});

test('isSafePublicSupabaseConfig & diagnosePublicSupabaseConfig validate URLs, keys, quotes, and reject secrets', () => {
  const fakeAnonJwt = [
    Buffer.from('{"alg":"HS256","typ":"JWT"}').toString('base64url'),
    Buffer.from('{"role":"anon","iss":"supabase"}').toString('base64url'),
    'signature_part_placeholder',
  ].join('.');
  const fakeServiceJwt = [
    Buffer.from('{"alg":"HS256","typ":"JWT"}').toString('base64url'),
    Buffer.from('{"role":"service_role","iss":"supabase"}').toString('base64url'),
    'signature_part_placeholder',
  ].join('.');

  assert.equal(isSafePublicSupabaseConfig('https://demo.supabase.co', fakeAnonJwt), true);
  assert.equal(
    isSafePublicSupabaseConfig(' "https://demo.supabase.co/" ', 'sb_publishable_demo_1234567890'),
    true,
  );
  assert.equal(diagnosePublicSupabaseConfig('', '').reason, 'missing');
  assert.equal(diagnosePublicSupabaseConfig('https://demo.supabase.co', fakeServiceJwt).reason, 'secret_key');
  assert.equal(
    diagnosePublicSupabaseConfig('https://demo.supabase.co', 'sb_secret_abcdef123456789012').reason,
    'secret_key',
  );
  assert.equal(diagnosePublicSupabaseConfig('not a url with space', fakeAnonJwt).reason, 'invalid_url');
  assert.equal(
    diagnosePublicSupabaseConfig('https://demo.supabase.co', 'has whitespace inside key string 123456').reason,
    'invalid_key',
  );
});
