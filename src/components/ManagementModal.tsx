import React, { useState } from 'react';
import {
  CAR_WASH_MAX_PRICE,
  CAR_WASH_MIN_PRICE,
  CAR_WASH_SUPPLY_COST,
  FUEL_MAX_PRICE,
  FUEL_MIN_PRICE,
  FUEL_WHOLESALE_PRICE_PER_LITER,
  PRODUCT_ORDER,
  PRODUCTS,
  STAFF_DEFINITIONS,
  UPGRADE_MAP,
  UPGRADES,
} from '../game/constants';
import {
  calculateDemandMultiplier,
  calculateEffectiveCarWashPrice,
  calculateProfitMargin,
} from '../game/economy';
import {
  GameSettings,
  GraphicsQuality,
  PersistentGameState,
  ProductId,
  StaffRole,
  UpgradeId,
} from '../types/game';

export type ManagementTab = 'inventory' | 'prices' | 'upgrades' | 'staff' | 'settings';

interface ManagementModalProps {
  initialTab: ManagementTab;
  state: PersistentGameState;
  settings: GameSettings;
  onClose: () => void;
  onBuyBox: (productId: ProductId) => void;
  onChangeProductPrice: (productId: ProductId, nextPrice: number) => void;
  onChangeFuelPrice: (nextPrice: number) => void;
  onChangeCarWashPrice: (nextPrice: number) => void;
  onBuyUpgrade: (upgradeId: UpgradeId) => void;
  onHireStaff: (role: StaffRole) => void;
  onFireStaff: (role: StaffRole) => void;
  onChangeSettings: (next: GameSettings) => void;
}

export const ManagementModal: React.FC<ManagementModalProps> = ({
  initialTab,
  state,
  settings,
  onClose,
  onBuyBox,
  onChangeProductPrice,
  onChangeFuelPrice,
  onChangeCarWashPrice,
  onBuyUpgrade,
  onHireStaff,
  onFireStaff,
  onChangeSettings,
}) => {
  const [tab, setTab] = useState<ManagementTab>(initialTab);

  const getShelfStockForProduct = (pid: ProductId): number => {
    let total = 0;
    for (const shelf of Object.values(state.shelves)) {
      if (!shelf.unlocked) continue;
      for (const slot of shelf.slots) {
        if (slot.productId === pid) total += slot.quantity;
      }
    }
    return total;
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/70">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Mağaza və Stansiya İdarəetməsi"
        className="w-full max-w-4xl max-h-[88vh] flex flex-col rounded-xl bg-[#111722] border border-amber-500/40 shadow-2xl text-slate-100 overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800 bg-[#0c1119]">
          <div className="flex items-center gap-4">
            <h2 className="text-lg md:text-xl font-black text-amber-400 tracking-wide">
              İDARƏETMƏ PANELİ
            </h2>
            <span className="px-2.5 py-1 rounded bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 font-bold text-sm tabular-nums">
              Balans: ${state.money.toFixed(2)}
            </span>
            <span className="hidden sm:inline px-2.5 py-1 rounded bg-slate-800 text-slate-200 font-semibold text-xs tabular-nums">
              Səviyyə {state.level}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-bold cursor-pointer"
          >
            Bağla [Esc]
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-1.5 px-5 pt-3 border-b border-slate-800 bg-[#0e141e]">
          {(
            [
              ['inventory', 'Anbar və Sifariş'],
              ['prices', 'Qiymətlər'],
              ['upgrades', 'Təkmilləşdirmələr'],
              ['staff', 'İşçilər'],
              ['settings', 'Ayarlar'],
            ] as Array<[ManagementTab, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-4 py-2.5 rounded-t-lg text-xs md:text-sm font-bold transition-colors cursor-pointer ${
                tab === id
                  ? 'bg-[#17202e] text-amber-400 border-t-2 border-x border-amber-500/60 border-x-slate-700'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {tab === 'inventory' && (
            <div className="space-y-3">
              <p className="text-xs text-slate-400">
                Topdansatış qutuları (hər qutuda 6 ədəd) sifariş edin. Qutular anbar rəfinə düşür; oradan [E] ilə götürüb mağaza rəflərinə düzə bilərsiniz.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {PRODUCT_ORDER.map((pid) => {
                  const def = PRODUCTS[pid];
                  const unlocked = state.unlockedProducts[pid];
                  const storage = state.storageStock[pid] || 0;
                  const shelf = getShelfStockForProduct(pid);
                  const boxCost = def.wholesalePrice * def.boxSize;
                  const canAfford = state.money >= boxCost;

                  return (
                    <div
                      key={pid}
                      className={`p-3.5 rounded-lg border flex items-center justify-between gap-3 ${
                        unlocked
                          ? 'bg-[#161f2d] border-slate-700/80'
                          : 'bg-[#111722] border-slate-800 opacity-60'
                      }`}
                    >
                      <div>
                        <div className="font-bold text-sm text-white flex items-center gap-2">
                          <span>{def.nameAz}</span>
                          {!unlocked && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-amber-400">
                              Kilidli
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-400 mt-1 tabular-nums">
                          Anbar: <strong className="text-slate-200">{storage}</strong> · Rəf:{' '}
                          <strong className="text-slate-200">{shelf}</strong>
                        </div>
                        <div className="text-[11px] text-slate-400 tabular-nums">
                          Topdan: ${def.wholesalePrice.toFixed(2)}/əd · Qutu (6 əd): $
                          {boxCost.toFixed(2)}
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={!unlocked || !canAfford}
                        onClick={() => onBuyBox(pid)}
                        aria-label={`${def.nameAz} qutu sifariş et ($${boxCost.toFixed(2)})`}
                        className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-extrabold text-xs shrink-0 cursor-pointer disabled:cursor-not-allowed tabular-nums"
                      >
                        Sifariş Et (${boxCost.toFixed(2)})
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'prices' && (
            <div className="space-y-4">
              <div className="p-4 rounded-lg bg-[#161f2d] border border-sky-500/35 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="font-bold text-sm text-sky-300">Benzin Qiyməti (1 Litr)</h3>
                  <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
                    Maya dəyəri: ${FUEL_WHOLESALE_PRICE_PER_LITER.toFixed(2)}/L · Təxmini gəlir: +$
                    {(state.fuelRetailPrice - FUEL_WHOLESALE_PRICE_PER_LITER * 0.72).toFixed(2)}/L
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Benzin qiymətini azalt"
                    onClick={() => onChangeFuelPrice(state.fuelRetailPrice - 0.1)}
                    disabled={state.fuelRetailPrice <= FUEL_MIN_PRICE}
                    className="w-8 h-8 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 font-bold cursor-pointer"
                  >
                    -
                  </button>
                  <span className="w-20 text-center font-black text-emerald-400 tabular-nums">
                    ${state.fuelRetailPrice.toFixed(2)}
                  </span>
                  <button
                    type="button"
                    aria-label="Benzin qiymətini artır"
                    onClick={() => onChangeFuelPrice(state.fuelRetailPrice + 0.1)}
                    disabled={state.fuelRetailPrice >= FUEL_MAX_PRICE}
                    className="w-8 h-8 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 font-bold cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              <div
                className={`p-4 rounded-lg border flex flex-wrap items-center justify-between gap-4 ${
                  state.upgrades.car_wash
                    ? 'bg-[#161f2d] border-cyan-500/35'
                    : 'bg-[#111722] border-slate-800 opacity-70'
                }`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-sm text-cyan-300">Avtoyuma Qiyməti (1 Maşın)</h3>
                    {!state.upgrades.car_wash && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-amber-400 font-bold">
                        Kilidli
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
                    {state.upgrades.car_wash ? (
                      <>
                        Su və köpük xərci: ${CAR_WASH_SUPPLY_COST.toFixed(2)} · Xalis gəlir: +$
                        {(calculateEffectiveCarWashPrice(state) - CAR_WASH_SUPPLY_COST).toFixed(2)}
                        {state.upgrades.car_wash_auto ? ' (+25% Avto Bonus)' : ''}
                      </>
                    ) : (
                      'Qiyməti tənzimləmək üçün əvvəl "Avtoyuma Məntəqəsi" təkmilləşdirməsini açın.'
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Avtoyuma qiymətini azalt"
                    onClick={() => onChangeCarWashPrice(state.carWashPrice - 1)}
                    disabled={!state.upgrades.car_wash || state.carWashPrice <= CAR_WASH_MIN_PRICE}
                    className="w-8 h-8 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 font-bold cursor-pointer disabled:cursor-not-allowed"
                  >
                    -
                  </button>
                  <span className="w-20 text-center font-black text-cyan-300 tabular-nums">
                    ${state.carWashPrice.toFixed(2)}
                  </span>
                  <button
                    type="button"
                    aria-label="Avtoyuma qiymətini artır"
                    onClick={() => onChangeCarWashPrice(state.carWashPrice + 1)}
                    disabled={!state.upgrades.car_wash || state.carWashPrice >= CAR_WASH_MAX_PRICE}
                    className="w-8 h-8 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 font-bold cursor-pointer disabled:cursor-not-allowed"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {PRODUCT_ORDER.filter((pid) => state.unlockedProducts[pid]).map((pid) => {
                  const def = PRODUCTS[pid];
                  const retail = state.retailPrices[pid];
                  const margin = calculateProfitMargin(def.wholesalePrice, retail);
                  const demand = calculateDemandMultiplier(
                    retail,
                    def.defaultRetailPrice,
                    state.satisfaction,
                    state.upgrades.store_appearance,
                  );
                  const demandLabel =
                    demand >= 1.15 ? 'Yüksək' : demand >= 0.75 ? 'Normal' : 'Aşağı';
                  const demandColor =
                    demand >= 1.15
                      ? 'text-emerald-400'
                      : demand >= 0.75
                        ? 'text-amber-300'
                        : 'text-rose-400';

                  return (
                    <div
                      key={pid}
                      className="p-3.5 rounded-lg bg-[#161f2d] border border-slate-700/80 flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="font-bold text-sm text-white">{def.nameAz}</div>
                        <div className="text-xs text-slate-400 tabular-nums">
                          Alış: ${def.wholesalePrice.toFixed(2)} · Qazanc:{' '}
                          <span className={margin >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                            {margin >= 0 ? `+$${margin.toFixed(2)}` : `$${margin.toFixed(2)}`}
                          </span>
                        </div>
                        <div className={`text-[11px] font-semibold ${demandColor}`}>
                          Tələbat: {demandLabel}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          aria-label={`${def.nameAz} qiymətini azalt`}
                          onClick={() => onChangeProductPrice(pid, retail - 0.1)}
                          disabled={retail <= def.minRetailPrice}
                          className="w-8 h-8 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 font-bold cursor-pointer"
                        >
                          -
                        </button>
                        <span className="w-16 text-center font-black text-amber-300 tabular-nums">
                          ${retail.toFixed(2)}
                        </span>
                        <button
                          type="button"
                          aria-label={`${def.nameAz} qiymətini artır`}
                          onClick={() => onChangeProductPrice(pid, retail + 0.1)}
                          disabled={retail >= def.maxRetailPrice}
                          className="w-8 h-8 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 font-bold cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'upgrades' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {UPGRADES.map((upg) => {
                const bought = state.upgrades[upg.id];
                const prereqOk = !upg.unlockUpgrade || Boolean(state.upgrades[upg.unlockUpgrade]);
                const prereqName = upg.unlockUpgrade ? UPGRADE_MAP[upg.unlockUpgrade]?.nameAz : null;
                const levelOk = state.level >= upg.requiredLevel;
                const canBuy = !bought && prereqOk && levelOk && state.money >= upg.price;

                return (
                  <div
                    key={upg.id}
                    className={`p-4 rounded-lg border flex flex-col justify-between gap-3 ${
                      bought
                        ? 'bg-emerald-950/25 border-emerald-500/40'
                        : !prereqOk
                          ? 'bg-[#111722] border-slate-800 opacity-75'
                          : 'bg-[#161f2d] border-slate-700/80'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-bold text-sm text-white">{upg.nameAz}</h3>
                        <span className="text-[11px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 tabular-nums">
                          Səv. {upg.requiredLevel}+
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                        {upg.descriptionAz}
                      </p>
                      {!prereqOk && prereqName && (
                        <div className="mt-2 text-[11px] font-semibold text-amber-300/90">
                          Tələb olunur: {prereqName}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                      <span className="font-black text-amber-400 text-sm tabular-nums">
                        ${upg.price}
                      </span>
                      {bought ? (
                        <span className="px-3 py-1.5 rounded bg-emerald-500/20 text-emerald-300 text-xs font-extrabold">
                          Alınıb
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={!canBuy}
                          onClick={() => onBuyUpgrade(upg.id)}
                          aria-label={`${upg.nameAz} al ($${upg.price})`}
                          className="px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-xs font-extrabold cursor-pointer disabled:cursor-not-allowed"
                        >
                          {!prereqOk && prereqName
                            ? `${prereqName} Kilidlidir`
                            : !levelOk
                              ? `Səviyyə ${upg.requiredLevel} lazımdır`
                              : 'Al'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'staff' && (
            <div className="space-y-3">
              <p className="text-xs text-slate-400">
                Müəyyən məbləğ qarşılığında işçi tutun. İşçilər 3D məntəqədə canlı hərəkət edərək yanacaq doldurur, kassada xidmət göstərir və rəfləri doldururlar. 2-ci nasosu açdıqdan sonra onun üçün də ayrıca işçi tuta bilərsiniz.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {STAFF_DEFINITIONS.map((worker) => {
                  const unlocked =
                    !worker.unlockUpgrade || Boolean(state.upgrades[worker.unlockUpgrade]);
                  const hired = unlocked && Boolean(state.staff?.[worker.id]);
                  const canAfford = state.money >= worker.hireCost;
                  const reqUpgradeName = worker.unlockUpgrade
                    ? UPGRADE_MAP[worker.unlockUpgrade]?.nameAz
                    : null;

                  return (
                    <div
                      key={worker.id}
                      className={`p-4 rounded-lg border flex flex-col justify-between gap-4 ${
                        !unlocked
                          ? 'bg-[#111722] border-slate-800 opacity-75'
                          : hired
                            ? 'bg-emerald-950/25 border-emerald-500/45'
                            : 'bg-[#161f2d] border-slate-700/80'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-black text-base text-white">{worker.nameAz}</h3>
                          {!unlocked ? (
                            <span className="px-2 py-0.5 rounded bg-slate-800 text-amber-400 text-[11px] font-bold">
                              Kilidli
                            </span>
                          ) : hired ? (
                            <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[11px] font-bold">
                              İşləyir
                            </span>
                          ) : null}
                        </div>
                        <div className="text-[11px] font-bold text-amber-400 mt-0.5">
                          {worker.roleTitleAz}
                        </div>
                        <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                          {worker.descriptionAz}
                        </p>
                        {!unlocked && reqUpgradeName && (
                          <div className="mt-2 text-[11px] font-semibold text-amber-300/90">
                            Tələb olunur: {reqUpgradeName}
                          </div>
                        )}
                      </div>

                      <div className="space-y-2.5 pt-3 border-t border-slate-800">
                        <div className="flex items-center justify-between text-xs tabular-nums">
                          <span className="text-slate-400">İşə qəbul haqqı:</span>
                          <span className="font-black text-amber-400">${worker.hireCost}</span>
                        </div>
                        <div className="flex items-center justify-between text-xs tabular-nums">
                          <span className="text-slate-400">Gündəlik maaş:</span>
                          <span className="font-bold text-slate-200">${worker.dailyWage}/gün</span>
                        </div>

                        {hired ? (
                          <button
                            type="button"
                            onClick={() => onFireStaff(worker.id)}
                            aria-label={`${worker.nameAz} işdən çıxar`}
                            className="w-full py-2 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-200 text-xs font-extrabold cursor-pointer"
                          >
                            İşdən Çıxar
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={!unlocked || !canAfford}
                            onClick={() => onHireStaff(worker.id)}
                            aria-label={`${worker.nameAz} işə götür ($${worker.hireCost})`}
                            className="w-full py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-xs font-extrabold cursor-pointer disabled:cursor-not-allowed tabular-nums"
                          >
                            {!unlocked
                              ? reqUpgradeName
                                ? `${reqUpgradeName} Kilidlidir`
                                : 'Kilidlidir'
                              : `İşə Götür ($${worker.hireCost})`}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'settings' && (
            <div className="space-y-4 max-w-xl">
              <div className="p-4 rounded-lg bg-[#161f2d] border border-slate-700/80 space-y-4">
                <div className="flex items-center justify-between">
                  <label htmlFor="volume-range" className="text-sm font-bold text-slate-200">
                    Səs Səviyyəsi ({Math.round(settings.masterVolume * 100)}%)
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      onChangeSettings({ ...settings, muted: !settings.muted })
                    }
                    className={`px-3 py-1 rounded text-xs font-bold cursor-pointer ${
                      settings.muted
                        ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                        : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    }`}
                  >
                    {settings.muted ? 'Səssiz' : 'Səs Açıq'}
                  </button>
                </div>
                <input
                  id="volume-range"
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.masterVolume}
                  onChange={(e) =>
                    onChangeSettings({ ...settings, masterVolume: Number(e.target.value) })
                  }
                  className="w-full accent-amber-500"
                />
              </div>

              <div className="p-4 rounded-lg bg-[#161f2d] border border-slate-700/80 space-y-2">
                <label htmlFor="gfx-quality" className="block text-sm font-bold text-slate-200">
                  Qrafika Keyfiyyəti
                </label>
                <select
                  id="gfx-quality"
                  value={settings.graphicsQuality}
                  onChange={(e) =>
                    onChangeSettings({
                      ...settings,
                      graphicsQuality: e.target.value as GraphicsQuality,
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#0d121b] border border-slate-700 text-slate-100 text-sm font-semibold"
                >
                  <option value="low">Aşağı (Maksimum FPS)</option>
                  <option value="medium">Orta (Balanslı)</option>
                  <option value="high">Yüksək (Kölgələr və Detallar)</option>
                </select>
              </div>

              <div className="p-4 rounded-lg bg-[#161f2d] border border-slate-700/80 space-y-2">
                <label htmlFor="sens-range" className="block text-sm font-bold text-slate-200">
                  Siçan Həssaslığı ({settings.mouseSensitivity.toFixed(1)}x)
                </label>
                <input
                  id="sens-range"
                  type="range"
                  min={0.4}
                  max={2.0}
                  step={0.1}
                  value={settings.mouseSensitivity}
                  onChange={(e) =>
                    onChangeSettings({
                      ...settings,
                      mouseSensitivity: Number(e.target.value),
                    })
                  }
                  className="w-full accent-amber-500"
                />
              </div>

              <div className="p-4 rounded-lg bg-[#161f2d] border border-slate-700/80 flex items-center justify-between">
                <div>
                  <div className="text-sm font-bold text-slate-200">Mobil İdarəetmə Rejimi</div>
                  <div className="text-xs text-slate-400">
                    Sensor ekranlar üçün ekranda joystick və E düyməsi göstərir.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onChangeSettings({
                      ...settings,
                      mobileControls: !settings.mobileControls,
                    })
                  }
                  className={`px-4 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${
                    settings.mobileControls
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {settings.mobileControls ? 'Aktiv' : 'Deaktiv'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
