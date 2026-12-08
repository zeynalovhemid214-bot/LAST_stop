import React, { useState } from 'react';
import {
  isValidRoomCode,
  normalizeRoomCode,
  SupabaseConfigReason,
} from '../game/multiplayerLogic';
import { MultiplayerConnectionStatus, RoomPeer } from '../types/multiplayer';

interface MultiplayerModalProps {
  supabaseConfigured: boolean;
  supabaseReason?: SupabaseConfigReason;
  username: string;
  onChangeUsername: (name: string) => void;
  roomCode: string | null;
  isHost: boolean;
  status: MultiplayerConnectionStatus;
  errorMsg: string | null;
  peers: RoomPeer[];
  hasSave: boolean;
  useSavedWorld: boolean;
  onToggleUseSavedWorld: (useSave: boolean) => void;
  onCreateRoom: () => void;
  onJoinRoom: (code: string) => void;
  onStartCoopGame: () => void;
  onLeaveRoom: () => void;
  onClose: () => void;
}

export const MultiplayerModal: React.FC<MultiplayerModalProps> = ({
  supabaseConfigured,
  supabaseReason = 'missing',
  username,
  onChangeUsername,
  roomCode,
  isHost,
  status,
  errorMsg,
  peers,
  hasSave,
  useSavedWorld,
  onToggleUseSavedWorld,
  onCreateRoom,
  onJoinRoom,
  onStartCoopGame,
  onLeaveRoom,
  onClose,
}) => {
  const [joinInput, setJoinInput] = useState('');
  const [copied, setCopied] = useState(false);

  const inLobby = Boolean(roomCode) && status !== 'disconnected';
  const normalizedJoin = normalizeRoomCode(joinInput);
  const canJoin = isValidRoomCode(normalizedJoin) && username.trim().length > 0 && supabaseConfigured;

  const handleCopyCode = async () => {
    if (!roomCode) return;
    try {
      await navigator.clipboard.writeText(roomCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const statusTextAz =
    status === 'connecting'
      ? 'Serverə qoşulur...'
      : status === 'waiting_host'
        ? 'Host məlumatları gözlənilir...'
        : status === 'reconnecting'
          ? 'Bağlantı bərpa edilir...'
          : status === 'connected'
            ? isHost
              ? 'Otaq hazırdır'
              : 'Otağa qoşuldu — Host oyunu başladanda avtomatik daxil olacaqsınız'
            : status === 'error'
              ? 'Bağlantı xətası'
              : 'Hazır';

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/75">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Onlayn Co-op Multiplayer"
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl bg-[#111722] border border-sky-500/45 shadow-2xl text-slate-100"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800 bg-[#0c1119]">
          <div>
            <h2 className="text-lg font-black text-sky-400 tracking-wide">
              ONLAYN CO-OP (2 OYUNÇU)
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Eyni yanacaqdoldurma məntəqəsini dostunuzla birlikdə idarə edin
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              if (inLobby) onLeaveRoom();
              onClose();
            }}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
          >
            Geri [Esc]
          </button>
        </div>

        <div className="p-5 space-y-5">
          {!supabaseConfigured && (
            <div className="p-3.5 rounded-lg bg-amber-500/10 border border-amber-500/40 text-amber-200 text-xs leading-relaxed">
              <div className="font-bold text-amber-300 mb-1">
                {supabaseReason === 'secret_key'
                  ? 'Təhlükəsizlik xətası: Gizli service_role açarı qəbul edilmir'
                  : supabaseReason === 'invalid_url' || supabaseReason === 'invalid_key'
                    ? 'Supabase dəyərləri düzgün formatda deyil'
                    : 'Supabase Realtime konfiqurasiyası tələb olunur'}
              </div>
              {supabaseReason === 'secret_key' ? (
                <>
                  <code className="px-1 py-0.5 rounded bg-slate-900 text-sky-300">
                    VITE_SUPABASE_ANON_KEY
                  </code>{' '}
                  üçün yalnız ictimai (anon / sb_publishable_) açardan istifadə edin.
                </>
              ) : supabaseReason === 'invalid_url' ? (
                <>
                  <code className="px-1 py-0.5 rounded bg-slate-900 text-sky-300">
                    VITE_SUPABASE_URL
                  </code>{' '}
                  mövcuddur, lakin etibarlı{' '}
                  <code className="px-1 py-0.5 rounded bg-slate-900 text-sky-300">
                    https://...supabase.co
                  </code>{' '}
                  ünvanı deyil (boşluqsuz tam URL daxil edin).
                </>
              ) : supabaseReason === 'invalid_key' ? (
                <>
                  <code className="px-1 py-0.5 rounded bg-slate-900 text-sky-300">
                    VITE_SUPABASE_ANON_KEY
                  </code>{' '}
                  mövcuddur, lakin etibarlı Supabase publishable/anon açarı formatında deyil
                  (boşluqsuz{' '}
                  <code className="px-1 py-0.5 rounded bg-slate-900 text-sky-300">
                    sb_publishable_...
                  </code>{' '}
                  və ya{' '}
                  <code className="px-1 py-0.5 rounded bg-slate-900 text-sky-300">eyJ...</code>{' '}
                  daxil edin).
                </>
              ) : (
                <>
                  Onlayn otaq yaratmaq və qoşulmaq üçün layihənin mühit dəyişənlərində{' '}
                  <code className="px-1 py-0.5 rounded bg-slate-900 text-sky-300">
                    VITE_SUPABASE_URL
                  </code>{' '}
                  və{' '}
                  <code className="px-1 py-0.5 rounded bg-slate-900 text-sky-300">
                    VITE_SUPABASE_ANON_KEY
                  </code>{' '}
                  təyin edilməlidir.
                </>
              )}
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-lg bg-rose-500/15 border border-rose-500/45 text-rose-200 text-xs font-semibold">
              {errorMsg}
            </div>
          )}

          {!inLobby ? (
            <>
              {/* Username Input */}
              <div>
                <label
                  htmlFor="mp-username"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5"
                >
                  Oyunçu Adınız
                </label>
                <input
                  id="mp-username"
                  type="text"
                  maxLength={16}
                  value={username}
                  onChange={(e) => onChangeUsername(e.target.value)}
                  placeholder="Məs: Murad"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#161f2d] border border-slate-700 focus:border-sky-400 outline-none text-sm font-semibold text-white"
                />
              </div>

              {/* Create Room Card */}
              <div className="p-4 rounded-lg bg-[#161f2d] border border-amber-500/35 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-extrabold text-sm text-amber-300">Yeni Otaq Yarat</h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      6 simvollu məxfi otaq kodu yaradın və dostunuzu dəvət edin
                    </p>
                  </div>
                </div>

                {hasSave && (
                  <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={useSavedWorld}
                      onChange={(e) => onToggleUseSavedWorld(e.target.checked)}
                      className="accent-amber-500 w-4 h-4"
                    />
                    <span>Mövcud saxlanılmış məntəqədən davam et</span>
                  </label>
                )}

                <button
                  type="button"
                  disabled={!supabaseConfigured || username.trim().length === 0}
                  onClick={onCreateRoom}
                  className="w-full py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-extrabold text-sm cursor-pointer disabled:cursor-not-allowed transition-colors"
                >
                  Otaq Yarat
                </button>
              </div>

              {/* Join Room Card */}
              <div className="p-4 rounded-lg bg-[#161f2d] border border-sky-500/35 space-y-3">
                <div>
                  <h3 className="font-extrabold text-sm text-sky-300">Otağa Qoşul</h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Dostunuzun paylaşdığı 6 simvollu otaq kodunu daxil edin
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    aria-label="6 simvollu otaq kodu"
                    maxLength={6}
                    value={normalizedJoin}
                    onChange={(e) => setJoinInput(normalizeRoomCode(e.target.value))}
                    placeholder="KOD (məs: K7M9P2)"
                    className="min-w-0 flex-1 px-3.5 py-2.5 rounded-lg bg-[#0d131d] border border-slate-700 focus:border-sky-400 outline-none text-sm font-black tracking-[0.22em] text-center uppercase text-white placeholder:tracking-normal placeholder:font-normal placeholder:text-slate-500"
                  />
                  <button
                    type="button"
                    disabled={!canJoin}
                    onClick={() => onJoinRoom(normalizedJoin)}
                    className="shrink-0 px-5 py-2.5 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-extrabold text-sm cursor-pointer disabled:cursor-not-allowed transition-colors"
                  >
                    Otağa Qoşul
                  </button>
                </div>
              </div>
            </>
          ) : (
            /* Active Lobby View */
            <div className="space-y-4">
              <div className="p-4 rounded-lg bg-[#161f2d] border border-amber-500/45 flex items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Otaq Kodu
                  </div>
                  <div
                    data-testid="room-code-display"
                    className="text-2xl font-black tracking-[0.25em] text-amber-400 tabular-nums mt-0.5"
                  >
                    {roomCode}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-bold text-slate-100 cursor-pointer"
                >
                  {copied ? 'Kopyalandı!' : 'Kodu Kopyala'}
                </button>
              </div>

              <div className="text-xs text-sky-300 font-semibold">{statusTextAz}</div>

              {/* Connected Peers List (Supabase Presence) */}
              <div className="space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Otaqdakı Oyunçular ({Math.min(2, peers.length)}/2)
                </div>
                <div className="space-y-2">
                  {peers.map((peer) => (
                    <div
                      key={peer.clientId}
                      className="px-3.5 py-2.5 rounded-lg bg-[#161f2d] border border-slate-700/80 flex items-center justify-between"
                    >
                      <span className="font-bold text-sm text-white">{peer.username}</span>
                      <span
                        className={`text-[11px] font-extrabold px-2 py-0.5 rounded ${
                          peer.isHost
                            ? 'bg-amber-500/20 text-amber-300'
                            : 'bg-sky-500/20 text-sky-300'
                        }`}
                      >
                        {peer.isHost ? 'Host' : 'Ortaq'}
                      </span>
                    </div>
                  ))}
                  {peers.length < 2 && (
                    <div className="px-3.5 py-2.5 rounded-lg bg-[#0e141f] border border-dashed border-slate-700 text-xs text-slate-400">
                      2-ci oyunçu gözlənilir... (istəsəniz oyunu indi başladıb ortağı sonradan qəbul edə bilərsiniz)
                    </div>
                  )}
                </div>
              </div>

              <div className="flex gap-3 pt-1">
                <button
                  type="button"
                  onClick={onLeaveRoom}
                  className="px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
                >
                  Otaqdan Çıx
                </button>
                {isHost && (
                  <button
                    type="button"
                    disabled={status !== 'connected'}
                    onClick={onStartCoopGame}
                    className="flex-1 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-extrabold text-sm cursor-pointer disabled:cursor-not-allowed transition-colors"
                  >
                    Oyunu Başlat
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
