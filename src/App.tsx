import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { ManagementModal, ManagementTab } from './components/ManagementModal';
import { MultiplayerModal } from './components/MultiplayerModal';
import { PauseModal } from './components/PauseModal';
import { TitleScreen } from './components/TitleScreen';
import { PRODUCTS, SETTINGS_STORAGE_KEY, STAFF_MAP, UPGRADE_MAP } from './game/constants';
import {
  buyWholesaleBox,
  createDefaultSettings,
  fireStaff,
  formatTimeOfDay,
  hireStaff,
  isTimeStoppedForSleep,
  purchaseUpgrade,
  setCarWashPrice,
  setFuelRetailPrice,
  setProductRetailPrice,
} from './game/economy';
import { GasStationEngine } from './game/GasStationEngine';
import { MultiplayerClient } from './game/MultiplayerClient';
import { generateRoomCode, sanitizeUsername } from './game/multiplayerLogic';
import { getSupabaseConfig } from './game/supabaseClient';
import {
  GamePhase,
  GameSettings,
  HudSnapshot,
  PersistentGameState,
  ProductId,
  StaffRole,
  UpgradeId,
} from './types/game';
import { MultiplayerConnectionStatus, RoomPeer } from './types/multiplayer';

const USERNAME_STORAGE_KEY = 'last_stop_username_v1';

function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return createDefaultSettings();
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return { ...createDefaultSettings(), ...parsed };
  } catch {
    return createDefaultSettings();
  }
}

function loadUsername(): string {
  try {
    const raw = localStorage.getItem(USERNAME_STORAGE_KEY);
    return raw ? sanitizeUsername(raw) : 'Oyunçu';
  } catch {
    return 'Oyunçu';
  }
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GasStationEngine | null>(null);
  const mpClientRef = useRef<MultiplayerClient | null>(null);

  const [savedStatePreview, setSavedStatePreview] = useState<PersistentGameState | null>(() =>
    GasStationEngine.loadSavedState(),
  );
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());

  const [phase, setPhase] = useState<GamePhase>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('autostart') === '1' ? 'playing' : 'title';
  });
  const [managementTab, setManagementTab] = useState<ManagementTab | null>(null);
  const [, setStateRevision] = useState(0);

  // Multiplayer UI & Session State
  const [mpModalOpen, setMpModalOpen] = useState(false);
  const [mpUsername, setMpUsername] = useState<string>(() => loadUsername());
  const [mpRoomCode, setMpRoomCode] = useState<string | null>(null);
  const [mpIsHost, setMpIsHost] = useState(false);
  const [mpStatus, setMpStatus] = useState<MultiplayerConnectionStatus>('disconnected');
  const [mpError, setMpError] = useState<string | null>(null);
  const [mpPeers, setMpPeers] = useState<RoomPeer[]>([]);
  const [mpUseSavedWorld, setMpUseSavedWorld] = useState<boolean>(() =>
    Boolean(GasStationEngine.loadSavedState()),
  );

  const [hud, setHud] = useState<HudSnapshot>(() => {
    const initial = savedStatePreview ?? GasStationEngine.createFreshState();
    return {
      money: initial.money,
      level: initial.level,
      dayCount: initial.dayCount,
      timeFormatted: formatTimeOfDay(initial.timeOfDay),
      isNight: initial.timeOfDay < 6.5 || initial.timeOfDay > 18.5,
      isSleepTime: isTimeStoppedForSleep(initial.timeOfDay),
      isSleepingOverlay: false,
      sleepReadyCount: 0,
      sleepNeededCount: 1,
      satisfaction: initial.satisfaction,
      objectiveAz: 'Anbardan qutu götürün və rəfləri doldurun (E)',
      carriedProductId: null,
      carriedUnits: 0,
      interactionPromptAz: null,
      interactionKeyLabel: null,
      pointerLocked: false,
      activePump: null,
      activeCarWash: null,
      checkout: {
        waitingCount: 0,
        currentCustomerItems: [],
        scannedCount: 0,
        totalPrice: 0,
      },
      notificationAz: null,
    };
  });

  const phaseRef = useRef<GamePhase>(phase);
  phaseRef.current = phase;
  const managementOpenRef = useRef<boolean>(managementTab !== null);
  managementOpenRef.current = managementTab !== null;
  const mpModalOpenRef = useRef<boolean>(mpModalOpen);
  mpModalOpenRef.current = mpModalOpen;
  const mpSaveAllowedRef = useRef<boolean>(true);

  useEffect(() => {
    engineRef.current?.setModalOpen(managementTab !== null || mpModalOpen);
  }, [managementTab, mpModalOpen]);

  // Mirror state to document.body.dataset.state
  useEffect(() => {
    document.body.dataset.state = phase;
  }, [phase]);

  // Initialize Three.js engine once
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const initialState = GasStationEngine.loadSavedState() ?? GasStationEngine.createFreshState();
    const initialSettings = loadSettings();

    const engine = new GasStationEngine(
      mount,
      initialState,
      initialSettings,
      (nextHud) => setHud(nextHud),
      (requestedPhase) => {
        setManagementTab(null);
        setPhase(requestedPhase);
        engine.setPhase(requestedPhase);
      },
    );
    engineRef.current = engine;

    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      engine.setPhase('playing');
    } else {
      engine.setPhase('title');
    }

    return () => {
      mpClientRef.current?.leave();
      mpClientRef.current = null;
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const wireEngineToMultiplayerClient = useCallback(
    (client: MultiplayerClient, role: 'host' | 'guest', saveLocalAllowed: boolean) => {
      const engine = engineRef.current;
      if (!engine) return;
      engine.configureMultiplayer({
        role,
        saveLocalAllowed,
        clientId: client.clientId,
        username: client.username,
        sendPlayerMove: (payload) => client.sendPlayerMove(payload),
        sendWorldTick: (payload) => client.sendWorldTick(payload),
        requestCoopAction: (req) => client.sendActionRequest(req),
        broadcastStateSync: (state) => client.sendStateSync({ state, started: true }),
        broadcastWorldEvent: (ev) => client.sendWorldEvent(ev),
      });
    },
    [],
  );

  const handleLeaveMultiplayer = useCallback(() => {
    mpClientRef.current?.leave();
    mpClientRef.current = null;
    engineRef.current?.configureMultiplayer({ role: 'none', saveLocalAllowed: true });
    setMpRoomCode(null);
    setMpIsHost(false);
    setMpStatus('disconnected');
    setMpPeers([]);
    setMpError(null);
  }, []);

  const connectToRoom = useCallback(
    (code: string, asHost: boolean) => {
      handleLeaveMultiplayer();
      const cleanName = sanitizeUsername(mpUsername);
      try {
        localStorage.setItem(USERNAME_STORAGE_KEY, cleanName);
      } catch {
        // ignore
      }

      setMpError(null);
      setMpRoomCode(code);
      setMpIsHost(asHost);
      mpSaveAllowedRef.current = asHost && mpUseSavedWorld;

      const client = new MultiplayerClient(cleanName, code, asHost, {
        onStatusChange: (status, errorMsg) => {
          setMpStatus(status);
          if (errorMsg) {
            setMpError(errorMsg);
            if (phaseRef.current === 'playing' && status === 'reconnecting') {
              engineRef.current?.notify(errorMsg);
            }
          } else if (status === 'connected') {
            setMpError(null);
          }
        },
        onPeersChange: (peers, isHostNow) => {
          setMpPeers(peers);
          setMpIsHost(isHostNow);
        },
        onPeerJoined: (peer) => {
          const engine = engineRef.current;
          if (!engine) return;
          if (client.isHost && phaseRef.current === 'playing') {
            client.sendStateSync({ state: engine.getState(), started: true });
            client.sendWorldTick(engine.buildWorldTickPayload());
            engine.notify(`${peer.username} otağa qoşuldu!`);
          }
        },
        onPeerLeft: (peer) => {
          const engine = engineRef.current;
          if (!engine) return;
          engine.removeRemotePlayer(peer.clientId);
          if (phaseRef.current === 'playing') {
            engine.notify(`${peer.username} otaqdan ayrıldı.`);
          }
        },
        onHostPromoted: () => {
          setMpIsHost(true);
          wireEngineToMultiplayerClient(client, 'host', false);
          engineRef.current?.resumeSimulationAfterHostPromotion();
          engineRef.current?.notify('Host ayrıldı — siz yeni host təyin olundunuz!');
        },
        onSyncRequested: () => {
          const engine = engineRef.current;
          if (!engine || !client.isHost) return;
          if (phaseRef.current === 'playing') {
            client.sendStateSync({ state: engine.getState(), started: true });
            client.sendWorldTick(engine.buildWorldTickPayload());
          }
        },
        onGameStart: (payload) => {
          const engine = engineRef.current;
          if (!engine || client.isHost) return;
          client.setHasJoinedGame(true);
          wireEngineToMultiplayerClient(client, 'guest', false);
          engine.replaceState(payload.state, true);
          setMpModalOpen(false);
          setManagementTab(null);
          setPhase('playing');
          engine.setPhase('playing');
          engine.requestPointerLock();
          engine.notify('Co-op məntəqəyə qoşuldunuz!');
        },
        onStateSync: (payload) => {
          const engine = engineRef.current;
          if (!engine || client.isHost) return;
          if (payload.started && phaseRef.current !== 'playing') {
            client.setHasJoinedGame(true);
            wireEngineToMultiplayerClient(client, 'guest', false);
            engine.replaceState(payload.state, true);
            setMpModalOpen(false);
            setManagementTab(null);
            setPhase('playing');
            engine.setPhase('playing');
            engine.requestPointerLock();
            engine.notify('Canlı Co-op məntəqəyə qoşuldunuz!');
          } else {
            engine.applyRemoteStateSync(payload.state);
            setStateRevision((r) => r + 1);
          }
        },
        onWorldTick: (tick) => {
          engineRef.current?.applyWorldTick(tick);
        },
        onPlayerMove: (move) => {
          engineRef.current?.upsertRemotePlayerTransform(move);
        },
        onActionRequest: (req) => {
          const engine = engineRef.current;
          if (!engine || !client.isHost) return;
          const res = engine.handleCoopActionRequest(req);
          client.sendActionResult(res);
          setStateRevision((r) => r + 1);
        },
        onActionResult: (res) => {
          engineRef.current?.applyCoopActionResult(res);
          setStateRevision((r) => r + 1);
        },
        onWorldEvent: (ev) => {
          engineRef.current?.applyWorldEvent(ev);
        },
      });

      mpClientRef.current = client;
      const res = client.connect();
      if (!res.ok) {
        setMpError(res.errorAz ?? 'Qoşulmaq mümkün olmadı.');
        setMpStatus('error');
        setMpRoomCode(null);
        mpClientRef.current = null;
      }
    },
    [handleLeaveMultiplayer, mpUsername, mpUseSavedWorld, wireEngineToMultiplayerClient],
  );

  const handleCreateRoom = useCallback(() => {
    const code = generateRoomCode();
    connectToRoom(code, true);
  }, [connectToRoom]);

  const handleJoinRoom = useCallback(
    (code: string) => {
      connectToRoom(code, false);
    },
    [connectToRoom],
  );

  const handleStartCoopGame = useCallback(() => {
    const engine = engineRef.current;
    const client = mpClientRef.current;
    if (!engine || !client || !client.isHost) return;

    const allowLocalSave = Boolean(mpUseSavedWorld && savedStatePreview);
    const startState = allowLocalSave
      ? (GasStationEngine.loadSavedState() ?? GasStationEngine.createFreshState())
      : GasStationEngine.createFreshState();

    client.setHasJoinedGame(true);
    wireEngineToMultiplayerClient(client, 'host', allowLocalSave);
    engine.replaceState(startState, false);
    setMpModalOpen(false);
    setManagementTab(null);
    setPhase('playing');
    engine.setPhase('playing');
    engine.requestPointerLock();
    client.sendGameStart({ state: engine.getState(), started: true });
    engine.notify(`Co-op otaq aktivdir! Kod: ${client.roomCode}`);
  }, [mpUseSavedWorld, savedStatePreview, wireEngineToMultiplayerClient]);

  const handleStartContinue = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    handleLeaveMultiplayer();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setManagementTab(null);
    setPhase('playing');
    engine.setPhase('playing');
    engine.requestPointerLock();
  }, [handleLeaveMultiplayer]);

  const handleStartNewGame = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    handleLeaveMultiplayer();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    GasStationEngine.clearSavedState();
    const fresh = GasStationEngine.createFreshState();
    engine.replaceState(fresh);
    setSavedStatePreview(fresh);
    setManagementTab(null);
    setPhase('playing');
    engine.setPhase('playing');
    engine.requestPointerLock();
  }, [handleLeaveMultiplayer]);

  const handlePause = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    setManagementTab(null);
    setPhase('paused');
    engine.setPhase('paused');
  }, []);

  const handleResume = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    setManagementTab(null);
    setPhase('playing');
    engine.setPhase('playing');
    engine.requestPointerLock();
  }, []);

  const handleReturnToTitle = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.saveToLocalStorage();
    handleLeaveMultiplayer();
    setSavedStatePreview(GasStationEngine.loadSavedState());
    setManagementTab(null);
    setMpModalOpen(false);
    setPhase('title');
    engine.setPhase('title');
  }, [handleLeaveMultiplayer]);

  const handleUpdateSettings = useCallback((next: GameSettings) => {
    setSettings(next);
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    engineRef.current?.updateSettings(next);
  }, []);

  // Global keyboard shortcuts for Title Enter/Space, Tab management, and M mute
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (phaseRef.current === 'title' && !managementOpenRef.current && !mpModalOpenRef.current) {
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          if (GasStationEngine.loadSavedState()) {
            handleStartContinue();
          } else {
            handleStartNewGame();
          }
          return;
        }
      }

      if (phaseRef.current === 'title' && mpModalOpenRef.current && e.code === 'Escape') {
        e.preventDefault();
        handleLeaveMultiplayer();
        setMpModalOpen(false);
        return;
      }

      if (phaseRef.current === 'playing') {
        if (e.code === 'Tab') {
          e.preventDefault();
          if (managementOpenRef.current) {
            setManagementTab(null);
            engineRef.current?.requestPointerLock();
          } else {
            engineRef.current?.exitPointerLock();
            setManagementTab('inventory');
          }
        } else if (e.code === 'KeyM') {
          e.preventDefault();
          setSettings((prev) => {
            const next = { ...prev, muted: !prev.muted };
            try {
              localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
            } catch {
              // ignore
            }
            engineRef.current?.updateSettings(next);
            return next;
          });
        } else if (e.code === 'Escape' && managementOpenRef.current) {
          e.preventDefault();
          setManagementTab(null);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleLeaveMultiplayer, handleStartContinue, handleStartNewGame]);

  const handleBuyBox = (pid: ProductId) => {
    const engine = engineRef.current;
    if (!engine) return;
    if (engine.isGuestMode()) {
      engine.sendCoopAction({ type: 'buy_box', productId: pid });
      return;
    }
    const state = engine.getState();
    const res = buyWholesaleBox(state, pid, 1);
    if (res.ok) {
      engine.syncWorldFromState();
      engine.saveToLocalStorage();
      engine.broadcastHostStateIfNeeded();
      engine.notify(`${PRODUCTS[pid].nameAz} qutusu anbara əlavə olundu.`);
      setStateRevision((r) => r + 1);
    } else if (res.errorAz) {
      engine.notify(res.errorAz);
    }
  };

  const handleChangeProductPrice = (pid: ProductId, nextPrice: number) => {
    const engine = engineRef.current;
    if (!engine) return;
    if (engine.isGuestMode()) {
      engine.sendCoopAction({ type: 'set_product_price', productId: pid, price: nextPrice });
      return;
    }
    setProductRetailPrice(engine.getState(), pid, nextPrice);
    engine.saveToLocalStorage();
    engine.broadcastHostStateIfNeeded();
    setStateRevision((r) => r + 1);
  };

  const handleChangeFuelPrice = (nextPrice: number) => {
    const engine = engineRef.current;
    if (!engine) return;
    if (engine.isGuestMode()) {
      engine.sendCoopAction({ type: 'set_fuel_price', price: nextPrice });
      return;
    }
    setFuelRetailPrice(engine.getState(), nextPrice);
    engine.syncWorldFromState();
    engine.saveToLocalStorage();
    engine.broadcastHostStateIfNeeded();
    setStateRevision((r) => r + 1);
  };

  const handleChangeCarWashPrice = (nextPrice: number) => {
    const engine = engineRef.current;
    if (!engine) return;
    if (engine.isGuestMode()) {
      engine.sendCoopAction({ type: 'set_wash_price', price: nextPrice });
      return;
    }
    setCarWashPrice(engine.getState(), nextPrice);
    engine.syncWorldFromState();
    engine.saveToLocalStorage();
    engine.broadcastHostStateIfNeeded();
    setStateRevision((r) => r + 1);
  };

  const handleBuyUpgrade = (uid: UpgradeId) => {
    const engine = engineRef.current;
    if (!engine) return;
    if (engine.isGuestMode()) {
      engine.sendCoopAction({ type: 'buy_upgrade', upgradeId: uid });
      return;
    }
    const res = purchaseUpgrade(engine.getState(), uid);
    if (res.ok) {
      engine.syncWorldFromState();
      engine.saveToLocalStorage();
      engine.broadcastHostStateIfNeeded();
      engine.notify(`${UPGRADE_MAP[uid].nameAz} quraşdırıldı!`, true);
      setStateRevision((r) => r + 1);
    } else if (res.errorAz) {
      engine.notify(res.errorAz);
    }
  };

  const handleHireStaff = (role: StaffRole) => {
    const engine = engineRef.current;
    if (!engine) return;
    if (engine.isGuestMode()) {
      engine.sendCoopAction({ type: 'hire_staff', role });
      return;
    }
    const res = hireStaff(engine.getState(), role);
    if (res.ok) {
      engine.syncWorldFromState();
      engine.saveToLocalStorage();
      engine.broadcastHostStateIfNeeded();
      engine.notify(`${STAFF_MAP[role].nameAz} işə götürüldü!`, true);
      setStateRevision((r) => r + 1);
    } else if (res.errorAz) {
      engine.notify(res.errorAz);
    }
  };

  const handleFireStaff = (role: StaffRole) => {
    const engine = engineRef.current;
    if (!engine) return;
    if (engine.isGuestMode()) {
      engine.sendCoopAction({ type: 'fire_staff', role });
      return;
    }
    if (fireStaff(engine.getState(), role)) {
      engine.syncWorldFromState();
      engine.saveToLocalStorage();
      engine.broadcastHostStateIfNeeded();
      engine.notify(`${STAFF_MAP[role].nameAz} işdən çıxarıldı.`);
      setStateRevision((r) => r + 1);
    }
  };

  const currentState =
    engineRef.current?.getState() ?? savedStatePreview ?? GasStationEngine.createFreshState();

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0b0f16]">
      {/* Isolated WebGL Canvas Mount */}
      <div
        ref={canvasMountRef}
        data-testid="game-canvas-container"
        className="absolute inset-0 w-full h-full"
      />

      {/* Title Screen */}
      {phase === 'title' && !managementTab && !mpModalOpen && (
        <TitleScreen
          hasSave={Boolean(savedStatePreview)}
          savedMoney={savedStatePreview?.money ?? null}
          savedLevel={savedStatePreview?.level ?? null}
          onContinue={handleStartContinue}
          onNewGame={handleStartNewGame}
          onOpenMultiplayer={() => {
            setMpError(null);
            setMpModalOpen(true);
          }}
          onOpenSettings={() => setManagementTab('settings')}
        />
      )}

      {/* Multiplayer Lobby Modal */}
      {phase === 'title' && mpModalOpen && (() => {
        const sbConfig = getSupabaseConfig();
        return (
          <MultiplayerModal
            supabaseConfigured={sbConfig.configured}
            supabaseReason={sbConfig.reason}
            username={mpUsername}
            onChangeUsername={setMpUsername}
            roomCode={mpRoomCode}
            isHost={mpIsHost}
            status={mpStatus}
            errorMsg={mpError}
            peers={mpPeers}
            hasSave={Boolean(savedStatePreview)}
            useSavedWorld={mpUseSavedWorld}
            onToggleUseSavedWorld={setMpUseSavedWorld}
            onCreateRoom={handleCreateRoom}
            onJoinRoom={handleJoinRoom}
            onStartCoopGame={handleStartCoopGame}
            onLeaveRoom={handleLeaveMultiplayer}
            onClose={() => setMpModalOpen(false)}
          />
        );
      })()}

      {/* Playing HUD */}
      {phase === 'playing' && !managementTab && (
        <GameHud
          hud={hud}
          muted={settings.muted}
          mobileControls={settings.mobileControls}
          multiplayer={
            mpRoomCode
              ? {
                  active: true,
                  roomCode: mpRoomCode,
                  isHost: mpIsHost,
                  status: mpStatus,
                  peers: mpPeers,
                  username: sanitizeUsername(mpUsername),
                }
              : undefined
          }
          onOpenManagement={() => {
            engineRef.current?.exitPointerLock();
            setManagementTab('inventory');
          }}
          onToggleMute={() =>
            handleUpdateSettings({ ...settings, muted: !settings.muted })
          }
          onPause={handlePause}
          onMobileMove={(x, y) => engineRef.current?.setMobileMove(x, y)}
          onMobileLook={(dx, dy) => engineRef.current?.applyLookDelta(dx, dy)}
          onInteract={() => engineRef.current?.triggerInteractAction()}
        />
      )}

      {/* Pause Modal */}
      {phase === 'paused' && !managementTab && (
        <PauseModal
          money={currentState.money}
          level={currentState.level}
          customersServed={currentState.customersServed}
          multiplayerRoomCode={mpRoomCode}
          onResume={handleResume}
          onOpenManagement={() => setManagementTab('inventory')}
          onOpenSettings={() => setManagementTab('settings')}
          onNewGame={handleStartNewGame}
          onReturnToTitle={handleReturnToTitle}
        />
      )}

      {/* Management & Settings Modal */}
      {managementTab && (
        <ManagementModal
          initialTab={managementTab}
          state={currentState}
          settings={settings}
          onClose={() => {
            setManagementTab(null);
            if (phase === 'playing') {
              engineRef.current?.requestPointerLock();
            }
          }}
          onBuyBox={handleBuyBox}
          onChangeProductPrice={handleChangeProductPrice}
          onChangeFuelPrice={handleChangeFuelPrice}
          onChangeCarWashPrice={handleChangeCarWashPrice}
          onBuyUpgrade={handleBuyUpgrade}
          onHireStaff={handleHireStaff}
          onFireStaff={handleFireStaff}
          onChangeSettings={handleUpdateSettings}
        />
      )}
    </div>
  );
}
