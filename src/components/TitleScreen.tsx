import React from 'react';

interface TitleScreenProps {
  hasSave: boolean;
  savedMoney: number | null;
  savedLevel: number | null;
  onContinue: () => void;
  onNewGame: () => void;
  onOpenMultiplayer: () => void;
  onOpenSettings: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  hasSave,
  savedMoney,
  savedLevel,
  onContinue,
  onNewGame,
  onOpenMultiplayer,
  onOpenSettings,
}) => {
  return (
    <div
      className="fixed inset-0 z-20 flex flex-col justify-between p-6 md:p-12 pointer-events-none select-none"
      style={{
        background:
          'linear-gradient(90deg, rgba(11, 15, 22, 0.86) 0%, rgba(11, 15, 22, 0.54) 42%, rgba(11, 15, 22, 0.08) 100%)',
      }}
    >
      {/* Top-Left Brand Lockup over 35% negative space */}
      <div className="my-auto max-w-md pointer-events-auto">
        <div className="mb-4">
          <svg
            viewBox="0 0 400 118"
            className="w-80 md:w-96 h-auto drop-shadow-[0_6px_18px_rgba(0,0,0,0.6)]"
            aria-label="LAST STOP loqosu"
          >
            <rect
              x="4"
              y="4"
              width="392"
              height="110"
              rx="12"
              fill="#111827"
              stroke="#f59e0b"
              strokeWidth="4"
            />
            <rect
              x="12"
              y="12"
              width="376"
              height="94"
              rx="8"
              fill="none"
              stroke="#38bdf8"
              strokeOpacity="0.45"
              strokeWidth="1.5"
            />
            {/* Fuel nozzle emblem */}
            <g transform="translate(26, 26)">
              <rect x="4" y="10" width="28" height="44" rx="4" fill="#dc2626" stroke="#fde68a" strokeWidth="2" />
              <rect x="9" y="16" width="18" height="14" rx="2" fill="#0f172a" />
              <rect x="11" y="19" width="14" height="8" rx="1" fill="#4ade80" />
              <path d="M32 22 C42 22, 42 46, 36 52" fill="none" stroke="#fbbf24" strokeWidth="3.5" strokeLinecap="round" />
            </g>
            <text
              x="88"
              y="60"
              fill="#fbbf24"
              fontFamily="system-ui, -apple-system, sans-serif"
              fontWeight="900"
              fontSize="44"
              letterSpacing="3"
            >
              LAST STOP
            </text>
            <text
              x="90"
              y="88"
              fill="#e2e8f0"
              fontFamily="system-ui, -apple-system, sans-serif"
              fontWeight="600"
              fontSize="12.5"
              letterSpacing="1"
            >
              YANACAQDOLDURMA MƏNTƏQƏSİ
            </text>
          </svg>
        </div>

        <p className="text-slate-200 text-base md:text-lg font-medium mb-7 leading-snug max-w-sm">
          Birinci Şəxs Yanacaqdoldurma Məntəqəsi Maqnatı
        </p>

        <div className="flex flex-col gap-3 max-w-xs">
          {hasSave ? (
            <>
              <button
                type="button"
                data-start="true"
                onClick={onContinue}
                className="w-full px-6 py-3.5 rounded-lg bg-amber-500 hover:bg-amber-400 active:bg-amber-600 text-slate-950 font-extrabold text-base tracking-wide shadow-lg transition-colors flex items-center justify-between cursor-pointer"
              >
                <span>Davam Et</span>
                <span className="text-xs font-bold bg-slate-950/15 px-2 py-0.5 rounded tabular-nums">
                  Səv. {savedLevel ?? 1} · ${(savedMoney ?? 500).toFixed(0)}
                </span>
              </button>
              <button
                type="button"
                onClick={onNewGame}
                className="w-full px-6 py-3 rounded-lg bg-[#161e29] hover:bg-[#1f2937] text-slate-100 border border-slate-700 font-bold text-sm tracking-wide transition-colors cursor-pointer"
              >
                Yeni Oyun ($500 ilə başla)
              </button>
            </>
          ) : (
            <button
              type="button"
              data-start="true"
              onClick={onNewGame}
              className="w-full px-6 py-3.5 rounded-lg bg-amber-500 hover:bg-amber-400 active:bg-amber-600 text-slate-950 font-extrabold text-base tracking-wide shadow-lg transition-colors cursor-pointer"
            >
              Oyuna Başla
            </button>
          )}

          <button
            type="button"
            onClick={onOpenMultiplayer}
            className="w-full px-6 py-3 rounded-lg bg-sky-500/90 hover:bg-sky-400 text-slate-950 font-extrabold text-sm tracking-wide shadow-md transition-colors flex items-center justify-between cursor-pointer"
          >
            <span>Onlayn Co-op (Multiplayer)</span>
            <span className="text-[11px] font-black bg-slate-950/15 px-2 py-0.5 rounded">
              2 Oyunçu
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="w-full px-6 py-2.5 rounded-lg bg-[#121821]/90 hover:bg-[#1c2430] text-slate-300 border border-slate-700/70 font-semibold text-sm transition-colors cursor-pointer"
          >
            Ayarlar
          </button>
        </div>
      </div>

      {/* Bottom single flat borderless control-hint line */}
      <div className="text-xs md:text-sm text-slate-300/90 font-medium tracking-wide">
        WASD Hərəkət · Shift Qaçış · E Qarşılıqlı Əlaqə · Tab İdarəetmə · Esc Fasilə
      </div>
    </div>
  );
};
