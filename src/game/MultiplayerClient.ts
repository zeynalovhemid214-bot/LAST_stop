import { RealtimeChannel } from '@supabase/supabase-js';
import { getSupabaseClient } from './supabaseClient';
import {
  isValidRoomCode,
  normalizeRoomCode,
  resolveRoomHost,
  sanitizeUsername,
} from './multiplayerLogic';
import {
  CoopActionRequest,
  CoopActionResult,
  MultiplayerConnectionStatus,
  PlayerTransformPayload,
  RoomPeer,
  StateSyncPayload,
  WorldEventPayload,
  WorldTickPayload,
} from '../types/multiplayer';

export interface MultiplayerCallbacks {
  onStatusChange: (status: MultiplayerConnectionStatus, errorMsg?: string) => void;
  onPeersChange: (peers: RoomPeer[], isHost: boolean) => void;
  onPeerJoined?: (peer: RoomPeer) => void;
  onPeerLeft?: (peer: RoomPeer) => void;
  onHostPromoted?: () => void;
  onSyncRequested?: (requesterId: string) => void;
  onGameStart: (payload: StateSyncPayload) => void;
  onStateSync: (payload: StateSyncPayload) => void;
  onWorldTick: (payload: WorldTickPayload) => void;
  onPlayerMove: (payload: PlayerTransformPayload) => void;
  onActionRequest: (payload: CoopActionRequest) => void;
  onActionResult: (payload: CoopActionResult) => void;
  onWorldEvent: (payload: WorldEventPayload) => void;
}

function makeClientId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export class MultiplayerClient {
  public readonly clientId: string;
  public username: string;
  public roomCode: string;
  public isHost: boolean;

  private channel: RealtimeChannel | null = null;
  private joinedAt = Date.now();
  private status: MultiplayerConnectionStatus = 'disconnected';
  private peers: RoomPeer[] = [];
  private callbacks: MultiplayerCallbacks;
  private intentionalLeave = false;
  private hasJoinedGame = false;
  private everSubscribed = false;

  constructor(
    username: string,
    roomCode: string,
    isHost: boolean,
    callbacks: MultiplayerCallbacks,
  ) {
    this.clientId = makeClientId();
    this.username = sanitizeUsername(username);
    this.roomCode = normalizeRoomCode(roomCode);
    this.isHost = isHost;
    this.callbacks = callbacks;
  }

  public setHasJoinedGame(joined: boolean): void {
    this.hasJoinedGame = joined;
  }

  public getStatus(): MultiplayerConnectionStatus {
    return this.status;
  }

  public getPeers(): RoomPeer[] {
    return this.peers;
  }

  private setStatus(next: MultiplayerConnectionStatus, errorMsg?: string): void {
    this.status = next;
    this.callbacks.onStatusChange(next, errorMsg);
  }

  public connect(): { ok: boolean; errorAz?: string } {
    if (!isValidRoomCode(this.roomCode)) {
      return { ok: false, errorAz: 'Otaq kodu 6 simvoldan ibarət olmalıdır.' };
    }
    const supabase = getSupabaseClient();
    if (!supabase) {
      return {
        ok: false,
        errorAz:
          'Supabase konfiqurasiyası tapılmadı (VITE_SUPABASE_URL və VITE_SUPABASE_ANON_KEY tələb olunur).',
      };
    }

    this.intentionalLeave = false;
    this.joinedAt = Date.now();
    this.setStatus('connecting');

    const channel = supabase.channel(`last_stop_room_${this.roomCode}`, {
      config: {
        broadcast: { self: false, ack: false },
        presence: { key: this.clientId },
      },
    });
    this.channel = channel;

    channel
      .on('presence', { event: 'sync' }, () => {
        this.handlePresenceSync();
      })
      .on('presence', { event: 'join' }, ({ newPresences }) => {
        for (const p of newPresences as Array<Partial<RoomPeer>>) {
          if (p.clientId && p.clientId !== this.clientId) {
            this.callbacks.onPeerJoined?.({
              clientId: p.clientId,
              username: p.username || 'Oyunçu',
              isHost: Boolean(p.isHost),
              joinedAt: typeof p.joinedAt === 'number' ? p.joinedAt : Date.now(),
            });
          }
        }
      })
      .on('presence', { event: 'leave' }, ({ leftPresences }) => {
        for (const p of leftPresences as Array<Partial<RoomPeer>>) {
          if (p.clientId && p.clientId !== this.clientId) {
            this.callbacks.onPeerLeft?.({
              clientId: p.clientId,
              username: p.username || 'Oyunçu',
              isHost: Boolean(p.isHost),
              joinedAt: typeof p.joinedAt === 'number' ? p.joinedAt : Date.now(),
            });
          }
        }
      })
      .on('broadcast', { event: 'game:start' }, ({ payload }) => {
        if (payload) this.callbacks.onGameStart(payload as StateSyncPayload);
      })
      .on('broadcast', { event: 'state:sync' }, ({ payload }) => {
        if (payload) this.callbacks.onStateSync(payload as StateSyncPayload);
      })
      .on('broadcast', { event: 'sync:request' }, ({ payload }) => {
        const reqId = (payload as { senderId?: string } | undefined)?.senderId;
        if (this.isHost && reqId) {
          this.callbacks.onSyncRequested?.(reqId);
        }
      })
      .on('broadcast', { event: 'world:tick' }, ({ payload }) => {
        if (!this.isHost && payload) {
          this.callbacks.onWorldTick(payload as WorldTickPayload);
        }
      })
      .on('broadcast', { event: 'player:move' }, ({ payload }) => {
        if (payload) {
          const move = payload as PlayerTransformPayload;
          if (move.clientId !== this.clientId) {
            this.callbacks.onPlayerMove(move);
          }
        }
      })
      .on('broadcast', { event: 'action:req' }, ({ payload }) => {
        if (this.isHost && payload) {
          this.callbacks.onActionRequest(payload as CoopActionRequest);
        }
      })
      .on('broadcast', { event: 'action:res' }, ({ payload }) => {
        if (payload) {
          const res = payload as CoopActionResult;
          if (res.targetId === this.clientId) {
            this.callbacks.onActionResult(res);
          }
        }
      })
      .on('broadcast', { event: 'world:event' }, ({ payload }) => {
        if (payload) {
          this.callbacks.onWorldEvent(payload as WorldEventPayload);
        }
      });

    channel.subscribe(async (status) => {
      if (this.intentionalLeave || this.channel !== channel) return;

      if (status === 'SUBSCRIBED') {
        await this.trackSelf();
        this.setStatus('connected');
        if (!this.isHost) {
          this.sendSyncRequest();
        }
        this.everSubscribed = true;
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        this.setStatus(
          this.everSubscribed ? 'reconnecting' : 'error',
          this.everSubscribed
            ? 'Bağlantı kəsildi, yenidən qoşulur...'
            : 'Otağa qoşulmaq mümkün olmadı.',
        );
      } else if (status === 'CLOSED') {
        if (!this.intentionalLeave) {
          this.setStatus('reconnecting', 'Bağlantı yenidən qurulur...');
        }
      }
    });

    return { ok: true };
  }

  private async trackSelf(): Promise<void> {
    if (!this.channel) return;
    try {
      await this.channel.track({
        clientId: this.clientId,
        username: this.username,
        isHost: this.isHost,
        joinedAt: this.joinedAt,
      });
    } catch {
      // ignore transient track errors
    }
  }

  private handlePresenceSync(): void {
    if (!this.channel || this.intentionalLeave) return;
    const rawState = this.channel.presenceState<RoomPeer>();
    const map = new Map<string, RoomPeer>();
    for (const entries of Object.values(rawState)) {
      for (const entry of entries) {
        if (entry && entry.clientId) {
          map.set(entry.clientId, {
            clientId: entry.clientId,
            username: sanitizeUsername(entry.username || 'Oyunçu'),
            isHost: Boolean(entry.isHost),
            joinedAt: typeof entry.joinedAt === 'number' ? entry.joinedAt : Date.now(),
          });
        }
      }
    }

    const peerList = Array.from(map.values());
    const others = peerList.filter((p) => p.clientId !== this.clientId);

    // Enforce 2-player maximum room size
    if (!this.isHost && others.length >= 2) {
      this.leave();
      this.setStatus('error', 'Bu otaq artıq doludur (maksimum 2 oyunçu).');
      return;
    }

    this.peers = peerList;

    // Deterministic host failover if host left mid-game
    if (!this.isHost && this.hasJoinedGame) {
      const elected = resolveRoomHost(peerList);
      if (elected && elected.clientId === this.clientId) {
        this.isHost = true;
        void this.trackSelf();
        this.callbacks.onHostPromoted?.();
      }
    }

    this.callbacks.onPeersChange(this.peers, this.isHost);
  }

  public sendGameStart(payload: StateSyncPayload): void {
    if (!this.channel) return;
    void this.channel.send({ type: 'broadcast', event: 'game:start', payload });
  }

  public sendStateSync(payload: StateSyncPayload): void {
    if (!this.channel) return;
    void this.channel.send({ type: 'broadcast', event: 'state:sync', payload });
  }

  public sendSyncRequest(): void {
    if (!this.channel) return;
    void this.channel.send({
      type: 'broadcast',
      event: 'sync:request',
      payload: { senderId: this.clientId },
    });
  }

  public sendWorldTick(payload: WorldTickPayload): void {
    if (!this.channel) return;
    void this.channel.send({ type: 'broadcast', event: 'world:tick', payload });
  }

  public sendPlayerMove(payload: PlayerTransformPayload): void {
    if (!this.channel) return;
    void this.channel.send({ type: 'broadcast', event: 'player:move', payload });
  }

  public sendActionRequest(payload: CoopActionRequest): void {
    if (!this.channel) return;
    void this.channel.send({ type: 'broadcast', event: 'action:req', payload });
  }

  public sendActionResult(payload: CoopActionResult): void {
    if (!this.channel) return;
    void this.channel.send({ type: 'broadcast', event: 'action:res', payload });
  }

  public sendWorldEvent(payload: WorldEventPayload): void {
    if (!this.channel) return;
    void this.channel.send({ type: 'broadcast', event: 'world:event', payload });
  }

  public leave(): void {
    this.intentionalLeave = true;
    const ch = this.channel;
    this.channel = null;
    if (ch) {
      try {
        void ch.untrack();
      } catch {
        // ignore
      }
      const supabase = getSupabaseClient();
      if (supabase) {
        void supabase.removeChannel(ch);
      }
    }
    this.peers = [];
    this.setStatus('disconnected');
  }
}
