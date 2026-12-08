import React, { useRef } from 'react';
import { PRODUCTS } from '../game/constants';
import { HudSnapshot } from '../types/game';
import { MultiplayerHudStatus } from '../types/multiplayer';

interface GameHudProps {
  hud: HudSnapshot;
  muted: boolean;
  mobileControls: boolean;
  multiplayer?: MultiplayerHudStatus;
  onOpenManagement: () => void;
  onToggleMute: () => void;
  onPause: () => void;
  onMobileMove: (x: number, y: number) => void;
  onMobileLook: (dx: number, dy: number) => void;
  onInteract: () => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  muted,
  mobileControls,
  multiplayer,
  onOpenManagement,
  onToggleMute,
  onPause,
  onMobileMove,
  onMobileLook,
  onInteract,
}) => {
  const lookTouchRef = useRef<{ x: number; y: number } | null>(null);
  const padRef = useRef<HTMLDivElement | null>(null);

  const handlePadTouch = (e: React.TouchEvent<HTMLDivElement>) => {
    const el = padRef.current;
    if (!el || e.touches.length === 0) return;
    const rect = el.getBoundingClientRect();
    const touch = e.touches[0];
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width / 2;
    const dx = Math.max(-1, Math.min(1, (touch.clientX - cx) / maxR));
    const dy = Math.max(-1, Math.min(1, -(touch.clientY - cy) / maxR));
    onMobileMove(dx, dy);
  };

  return (
    <div className="fixed inset-0 z-10 pointer-events-none select-none flex flex-col justify-between p-3 md:p-5">
      {/* Top Perimeter Row */}
      <div className="flex items-start justify-between gap-3">
        {/* Top-Left Status Cluster */}
        <div
          className="flex flex-wrap items-center gap-2.5 md:gap-4 px-3 py-2 md:px-3.5 md:py-2.5 rounded-lg border border-amber-500/35 bg-[#10161f]/92 shadow-lg max-w-[70vw] sm:max-w-none"
          aria-label="Biznes Göstəriciləri"
        >
          <div className="flex flex-col">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
              Balans
            </span>
            <span className="text-lg md:text-2xl font-black text-emerald-400 tabular-nums leading-none">
              ${hud.money.toFixed(2)}
            </span>
          </div>

          <div className="hidden sm:block h-7 w-px bg-slate-700" />

          <div className="flex flex-col">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Səviyyə
            </span>
            <span className="text-sm md:text-lg font-extrabold text-slate-100 tabular-nums leading-none">
              {hud.level}
            </span>
          </div>

          <div className="hidden sm:block h-7 w-px bg-slate-700" />

          <div className="flex flex-col">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Gün {hud.dayCount}
            </span>
            <span
              className={`text-sm md:text-lg font-bold tabular-nums leading-none ${
                hud.isSleepTime ? 'text-amber-300' : 'text-sky-300'
              }`}
            >
              {hud.timeFormatted}
            </span>
          </div>

          <div className="hidden sm:block h-7 w-px bg-slate-700" />

          <div className="flex flex-col">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Məmnuniyyət
            </span>
            <span
              className={`text-sm md:text-lg font-extrabold tabular-nums leading-none ${
                hud.satisfaction >= 70
                  ? 'text-emerald-400'
                  : hud.satisfaction >= 45
                    ? 'text-amber-400'
                    : 'text-rose-400'
              }`}
            >
              {Math.round(hud.satisfaction)}%
            </span>
          </div>
        </div>

        {/* Top-Center Current Objective / 02:00 Sleep Banner + Optional Co-op Pill */}
        <div className="flex flex-col items-center gap-1.5">
          {hud.isSleepTime ? (
            <div className="px-3.5 py-1.5 rounded-lg border border-amber-400/75 bg-[#1a1308]/95 text-amber-200 text-xs font-bold shadow-lg text-center">
              Saat 02:00 · Zaman dayandı! Külbəyə (evə) gedib yatın (E)
            </div>
          ) : (
            <div className="hidden lg:flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-700/80 bg-[#10161f]/90 shadow-md max-w-md">
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 shrink-0">
                Hədəf:
              </span>
              <span className="text-xs font-semibold text-slate-100 truncate">
                {hud.objectiveAz}
              </span>
            </div>
          )}

          {multiplayer?.active && multiplayer.roomCode && (
            <div className="flex items-center gap-2 px-2.5 sm:px-3 py-1 rounded-md border border-sky-500/40 bg-[#0d1520]/92 text-[10px] sm:text-[11px] font-bold text-slate-200 shadow whitespace-nowrap">
              <span className="text-sky-300 tracking-wider">
                CO-OP · {multiplayer.roomCode}
              </span>
              <span className="text-slate-500 hidden sm:inline">|</span>
              {multiplayer.status === 'reconnecting' ? (
                <span className="text-amber-300">Yenidən qoşulur...</span>
              ) : (
                <span className="text-emerald-300 hidden sm:inline">
                  {multiplayer.peers.length >= 2
                    ? `Ortaq: ${multiplayer.peers.find((p) => p.username !== multiplayer.username)?.username ?? 'Qoşulub'}`
                    : 'Ortaq gözlənilir (1/2)'}
                </span>
              )}
            </div>
          )}

          {hud.sleepReadyCount > 0 && hud.sleepNeededCount > 1 && (
            <div className="px-3 py-1 rounded-md border border-indigo-400/55 bg-[#0f1629]/95 text-indigo-200 text-xs font-bold shadow">
              Yatmaq üçün hazır: {hud.sleepReadyCount}/{hud.sleepNeededCount} — Ortağınız gözlənilir
            </div>
          )}
        </div>

        {/* Top-Right Compact Utility Buttons */}
        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenManagement();
            }}
            title="İdarəetmə Paneli (Tab)"
            aria-label="İdarəetmə Paneli"
            className="h-10 px-3 rounded-lg bg-[#10161f]/92 hover:bg-[#1a2433] border border-amber-500/40 text-amber-300 font-bold text-xs flex items-center gap-1.5 shadow-md cursor-pointer"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4 fill-none stroke-current" strokeWidth="2">
              <path d="M4 6h16M4 12h16M4 18h10" strokeLinecap="round" />
            </svg>
            <span className="hidden sm:inline">İdarəetmə [Tab]</span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            title={muted ? 'Səsi Aç (M)' : 'Səsi Bağla (M)'}
            aria-label={muted ? 'Səsi Aç' : 'Səsi Bağla'}
            className="w-10 h-10 rounded-lg bg-[#10161f]/92 hover:bg-[#1a2433] border border-slate-700 text-slate-200 flex items-center justify-center shadow-md cursor-pointer"
          >
            {muted ? (
              <svg viewBox="0 0 24 24" className="w-4 h-4 fill-none stroke-current" strokeWidth="2">
                <path d="M11 5L6 9H2v6h4l5 4V5zM22 9l-6 6M16 9l6 6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" className="w-4 h-4 fill-none stroke-current" strokeWidth="2">
                <path d="M11 5L6 9H2v6h4l5 4V5zM15.5 8.5a5 5 0 010 7M19 5a9 9 0 010 14" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            title="Fasilə (Esc)"
            aria-label="Fasilə Menyusu"
            className="w-10 h-10 rounded-lg bg-[#10161f]/92 hover:bg-[#1a2433] border border-slate-700 text-slate-200 flex items-center justify-center shadow-md cursor-pointer"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
              <rect x="6" y="5" width="4" height="14" rx="1" />
              <rect x="14" y="5" width="4" height="14" rx="1" />
            </svg>
          </button>
        </div>
      </div>

      {/* Exact Center Crosshair & Interaction Prompt */}
      <div
        className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none flex flex-col items-center"
      >
        <div
          className={`w-2.5 h-2.5 rounded-full border-2 transition-transform ${
            hud.interactionKeyLabel
              ? 'border-amber-400 bg-amber-400/60 scale-125'
              : 'border-white/80 bg-white/25 scale-100'
          }`}
        />
        {hud.interactionPromptAz && (
          <div className="mt-4 px-3.5 py-1.5 rounded-md bg-[#10161f]/95 border border-amber-500/50 text-slate-100 text-xs md:text-sm font-bold flex items-center gap-2 shadow-lg whitespace-nowrap">
            {hud.interactionKeyLabel && (
              <span className="px-1.5 py-0.5 rounded bg-amber-500 text-slate-950 font-black text-xs">
                {hud.interactionKeyLabel}
              </span>
            )}
            <span>{hud.interactionPromptAz}</span>
          </div>
        )}
      </div>

      {/* Bottom Perimeter Status: Carried Item, Active Queue/Pump & Notification */}
      <div className="flex flex-col items-center gap-2">
        {hud.notificationAz && (
          <div className="px-4 py-2 rounded-lg bg-[#10161f]/95 border border-sky-400/45 text-sky-100 text-xs md:text-sm font-semibold shadow-lg">
            {hud.notificationAz}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-3">
          {hud.carriedProductId && hud.carriedUnits > 0 && (
            <div className="px-3.5 py-2 rounded-lg bg-[#10161f]/92 border border-amber-400/60 text-amber-200 text-xs font-bold flex items-center gap-2 shadow">
              <span>Əlinizdə:</span>
              <span className="text-white">
                {PRODUCTS[hud.carriedProductId].nameAz} ({hud.carriedUnits} ədəd)
              </span>
            </div>
          )}

          {hud.checkout.waitingCount > 0 && (
            <div className="px-3.5 py-2 rounded-lg bg-[#10161f]/92 border border-emerald-400/50 text-emerald-200 text-xs font-bold shadow tabular-nums">
              Kassada növbə: {hud.checkout.waitingCount} · Səbət: ${hud.checkout.totalPrice.toFixed(2)}
            </div>
          )}

          {hud.activePump && (
            <div className="px-3.5 py-2 rounded-lg bg-[#10161f]/92 border border-sky-400/50 text-sky-200 text-xs font-bold shadow tabular-nums">
              Nasos: {hud.activePump.liters.toFixed(1)}/{hud.activePump.targetLiters.toFixed(0)} L · $
              {hud.activePump.totalPrice.toFixed(2)}
            </div>
          )}

          {hud.activeCarWash && (
            <div className="px-3.5 py-2 rounded-lg bg-[#10161f]/92 border border-cyan-400/55 text-cyan-200 text-xs font-bold shadow tabular-nums">
              Avtoyuma: {Math.round(hud.activeCarWash.progress)}% · $
              {hud.activeCarWash.price.toFixed(2)}
            </div>
          )}
        </div>

        {!hud.pointerLocked && !mobileControls && (
          <div className="text-[11px] text-slate-300/85 bg-[#10161f]/80 px-3 py-1 rounded">
            Kameranı döndərmək üçün ekrana klikləyin · İdarəetmə: [Tab]
          </div>
        )}
      </div>

      {/* Mobile Touch Overlay Controls (only when enabled) */}
      {mobileControls && (
        <div className="fixed inset-x-0 bottom-4 px-4 flex items-end justify-between pointer-events-none">
          <div
            ref={padRef}
            onTouchStart={handlePadTouch}
            onTouchMove={handlePadTouch}
            onTouchEnd={() => onMobileMove(0, 0)}
            className="w-28 h-28 rounded-full bg-[#10161f]/75 border-2 border-slate-500/60 pointer-events-auto flex items-center justify-center text-[10px] text-slate-300 font-bold"
          >
            HƏRƏKƏT
          </div>

          <div className="flex items-center gap-3 pointer-events-auto">
            <div
              onTouchStart={(e) => {
                const t = e.touches[0];
                lookTouchRef.current = { x: t.clientX, y: t.clientY };
              }}
              onTouchMove={(e) => {
                if (!lookTouchRef.current || e.touches.length === 0) return;
                const t = e.touches[0];
                onMobileLook(t.clientX - lookTouchRef.current.x, t.clientY - lookTouchRef.current.y);
                lookTouchRef.current = { x: t.clientX, y: t.clientY };
              }}
              onTouchEnd={() => {
                lookTouchRef.current = null;
              }}
              className="w-24 h-24 rounded-full bg-[#10161f]/65 border border-slate-500/50 flex items-center justify-center text-[10px] text-slate-300 font-bold"
            >
              BAXIŞ
            </div>

            <button
              type="button"
              onClick={onInteract}
              className="w-16 h-16 rounded-full bg-amber-500 active:bg-amber-600 text-slate-950 font-black text-lg shadow-lg"
            >
              E
            </button>
          </div>
        </div>
      )}

      {/* Sleep to 08:00 Wake-Up Overlay */}
      {hud.isSleepingOverlay && (
        <div className="fixed inset-0 z-40 bg-[#050811]/95 flex flex-col items-center justify-center gap-2 pointer-events-auto">
          <div className="text-xl md:text-2xl font-black tracking-wide text-amber-300">
            Gecəniz xeyrə qalsın...
          </div>
          <div className="text-sm font-semibold text-slate-300">
            Sabah saat 08:00-da oyanacaqsınız
          </div>
        </div>
      )}
    </div>
  );
};
