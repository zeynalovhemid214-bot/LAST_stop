import React from 'react';

interface PauseModalProps {
  money: number;
  level: number;
  customersServed: number;
  multiplayerRoomCode?: string | null;
  onResume: () => void;
  onOpenManagement: () => void;
  onOpenSettings: () => void;
  onNewGame: () => void;
  onReturnToTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  money,
  level,
  customersServed,
  multiplayerRoomCode,
  onResume,
  onOpenManagement,
  onOpenSettings,
  onNewGame,
  onReturnToTitle,
}) => {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/70">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Fasilə Menyusu"
        className="w-full max-w-sm rounded-xl bg-[#111722] border border-amber-500/40 p-6 text-slate-100 shadow-2xl space-y-5"
      >
        <div className="text-center">
          <h2 className="text-2xl font-black text-amber-400 tracking-wide">FASİLƏ</h2>
          <p className="text-xs text-slate-400 mt-1">
            {multiplayerRoomCode
              ? `Onlayn Co-op Otağı: ${multiplayerRoomCode}`
              : 'Tərəqqiniz avtomatik olaraq yadda saxlanılır'}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="p-2.5 rounded-lg bg-[#161f2d] border border-slate-800">
            <div className="text-[10px] uppercase text-slate-400 font-bold">Balans</div>
            <div className="text-sm font-black text-emerald-400 tabular-nums">
              ${money.toFixed(0)}
            </div>
          </div>
          <div className="p-2.5 rounded-lg bg-[#161f2d] border border-slate-800">
            <div className="text-[10px] uppercase text-slate-400 font-bold">Səviyyə</div>
            <div className="text-sm font-black text-amber-300 tabular-nums">{level}</div>
          </div>
          <div className="p-2.5 rounded-lg bg-[#161f2d] border border-slate-800">
            <div className="text-[10px] uppercase text-slate-400 font-bold">Müştəri</div>
            <div className="text-sm font-black text-sky-300 tabular-nums">
              {customersServed}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full py-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-sm cursor-pointer"
          >
            Davam Et
          </button>
          <button
            type="button"
            onClick={onOpenManagement}
            className="w-full py-2.5 rounded-lg bg-[#161f2d] hover:bg-[#1e293b] border border-slate-700 text-slate-100 font-bold text-sm cursor-pointer"
          >
            Mağaza və Təkmilləşdirmələr
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="w-full py-2.5 rounded-lg bg-[#161f2d] hover:bg-[#1e293b] border border-slate-700 text-slate-100 font-bold text-sm cursor-pointer"
          >
            Ayarlar
          </button>
          {!multiplayerRoomCode && (
            <button
              type="button"
              onClick={onNewGame}
              className="w-full py-2.5 rounded-lg bg-[#161f2d] hover:bg-[#1e293b] border border-slate-700 text-rose-300 font-bold text-sm cursor-pointer"
            >
              Yeni Oyun Başlat
            </button>
          )}
          <button
            type="button"
            onClick={onReturnToTitle}
            className="w-full py-2 rounded-lg text-slate-400 hover:text-slate-200 text-xs font-semibold cursor-pointer"
          >
            {multiplayerRoomCode ? 'Otaqdan Çıx və Menyuya Qayıt' : 'Əsas Menyuya Qayıt'}
          </button>
        </div>
      </div>
    </div>
  );
};
