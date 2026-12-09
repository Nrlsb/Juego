import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppHeader } from './components/Layout/AppHeader';
import { AuthModal } from './components/Auth/AuthModal';
import { Modal } from './components/ui/Modal';
import { Button } from './components/ui/Button';
import { HubHome } from './hub/HubHome';
import { GAME_REGISTRY } from './hub/gameRegistry';
import { OnlineRoomContainer } from './online/OnlineRoomContainer';
import { isSoundMuted, toggleSoundMuted } from './lib/sound';
import { getCurrentAuthState, subscribeAuth } from './lib/authClient';
import {
  clearStoredOnlineSession,
  createOnlineRoom,
  fetchOnlineRoomState,
  joinOnlineRoom,
  leaveOnlineRoom,
  listSavedOnlineRooms,
  readStoredOnlineSession,
  rejoinSavedOnlineRoom,
  returnOnlineRoomToLobby,
  saveOnlineRoom,
  sendOnlineGameAction,
  startOnlineRoomGame,
  subscribeToOnlineRoom,
  tickOnlineRoom,
  updateOnlineRoomConfig,
} from './lib/onlineClient';
import './App.css';

function readRoomCodeFromUrl() {
  if (typeof window === 'undefined') return '';
  const params = new URLSearchParams(window.location.search);
  return (params.get('sala') || '').trim().toUpperCase().slice(0, 4);
}

export function App() {
  const [activeGameId, setActiveGameId] = useState(null);
  const [isRulesOpen, setIsRulesOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [muted, setMuted] = useState(() => isSoundMuted());

  const [authUser, setAuthUser] = useState(null);
  const [displayName, setDisplayName] = useState('');
  const [savedRooms, setSavedRooms] = useState([]);
  const [deferredPrompt, setDeferredPrompt] = useState(null);

  const [initialRoomCode] = useState(() => readRoomCodeFromUrl());
  const [onlineRoom, setOnlineRoom] = useState(null);
  const [myPlayerId, setMyPlayerId] = useState('');
  const [onlinePlayerIds, setOnlinePlayerIds] = useState([]);
  const [reactions, setReactions] = useState([]);
  const [onlineError, setOnlineError] = useState('');
  const [roomNotice, setRoomNotice] = useState('');
  const [isConnectingOnline, setIsConnectingOnline] = useState(false);

  const sessionRef = useRef(null);
  const lastVersionRef = useRef(0);
  const isFetchingStateRef = useRef(false);
  const sendReactionRef = useRef(null);

  const refreshSavedRooms = useCallback(async () => {
    const list = await listSavedOnlineRooms();
    setSavedRooms(list);
  }, []);

  // Auth de Supabase y salas guardadas
  useEffect(() => {
    getCurrentAuthState().then(({ user, displayName: nick }) => {
      setAuthUser(user);
      setDisplayName(nick || '');
      if (user) void refreshSavedRooms();
    });

    return subscribeAuth(({ user, displayName: nick }) => {
      setAuthUser(user);
      setDisplayName(nick || '');
      if (user) {
        void refreshSavedRooms();
      } else {
        setSavedRooms([]);
      }
    });
  }, [refreshSavedRooms]);

  // Evento PWA de instalación
  useEffect(() => {
    const onBeforeInstall = (event) => {
      event.preventDefault();
      setDeferredPrompt(event);
    };
    const onAppInstalled = () => setDeferredPrompt(null);

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  const handleInstallPwa = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice.catch(() => {});
    setDeferredPrompt(null);
  };

  const applyServerRoom = useCallback((nextRoom, explicitNotice) => {
    if (!nextRoom) return;
    lastVersionRef.current = Math.max(
      lastVersionRef.current,
      Number(nextRoom.version) || 1
    );
    setOnlineRoom(nextRoom);
    setOnlineError('');
    const noticeText =
      explicitNotice !== undefined ? explicitNotice : nextRoom.notice || '';
    if (noticeText) {
      setRoomNotice(noticeText);
    } else if (nextRoom.phase === 'playing') {
      setRoomNotice('');
    }
  }, []);

  const syncLatestRoomState = useCallback(
    async ({ silent = true } = {}) => {
      const session = sessionRef.current;
      if (!session || isFetchingStateRef.current) return;
      isFetchingStateRef.current = true;
      try {
        const res = await fetchOnlineRoomState(session);
        if (res?.room) {
          applyServerRoom(res.room, res.notice);
        }
      } catch (err) {
        if (err?.status === 403 || err?.status === 404) {
          clearStoredOnlineSession();
          sessionRef.current = null;
          lastVersionRef.current = 0;
          setOnlineRoom(null);
          setMyPlayerId('');
          if (!silent) {
            setOnlineError(err.message);
          }
        }
      } finally {
        isFetchingStateRef.current = false;
      }
    },
    [applyServerRoom]
  );

  // Rehidratar sesión si el jugador refresca la pestaña estando en una sala
  useEffect(() => {
    const saved = readStoredOnlineSession();
    if (!saved) return;
    if (initialRoomCode && saved.code !== initialRoomCode) {
      clearStoredOnlineSession();
      return;
    }

    sessionRef.current = saved;
    setMyPlayerId(saved.playerId);
    void syncLatestRoomState({ silent: true });
  }, [initialRoomCode, syncLatestRoomState]);

  const currentRoomCode = onlineRoom?.code || '';
  const myPlayerName = useMemo(
    () =>
      onlineRoom?.players?.find((p) => p.id === myPlayerId)?.name ||
      displayName ||
      'Jugador',
    [onlineRoom, myPlayerId, displayName]
  );

  // Suscripción Realtime (cambios de sala + Presence + Reacciones)
  useEffect(() => {
    if (!currentRoomCode) {
      setOnlinePlayerIds([]);
      sendReactionRef.current = null;
      return undefined;
    }

    const sub = subscribeToOnlineRoom(currentRoomCode, {
      playerId: myPlayerId,
      playerName: myPlayerName,
      onSignal: (signal) => {
        const incomingVersion = Number(signal?.version) || 0;
        if (incomingVersion > lastVersionRef.current) {
          void syncLatestRoomState({ silent: false });
        }
      },
      onClosed: () => {
        clearStoredOnlineSession();
        sessionRef.current = null;
        lastVersionRef.current = 0;
        setOnlineRoom(null);
        setMyPlayerId('');
        setOnlineError('La sala se cerró porque no quedaron jugadores.');
      },
      onPoll: () => {
        void syncLatestRoomState({ silent: true });
      },
      onPresence: (ids) => {
        setOnlinePlayerIds(ids);
      },
      onReaction: (payload) => {
        setReactions((prev) => [...prev.slice(-4), payload]);
        window.setTimeout(() => {
          setReactions((prev) => prev.filter((r) => r.id !== payload.id));
        }, 2400);
      },
    });

    sendReactionRef.current = sub.sendReaction;
    return () => {
      sendReactionRef.current = null;
      sub.unsubscribe();
    };
  }, [currentRoomCode, myPlayerId, myPlayerName, syncLatestRoomState]);

  const activeGame = useMemo(() => {
    const targetId =
      onlineRoom?.phase === 'playing' ? onlineRoom.gameId : activeGameId;
    return GAME_REGISTRY.find((game) => game.id === targetId) || null;
  }, [activeGameId, onlineRoom]);

  const ActiveGameComponent = !onlineRoom ? activeGame?.component || null : null;

  const handleToggleMute = () => {
    setMuted(toggleSoundMuted());
  };

  const handleCreateOnlineRoom = async ({ playerName, gameId }) => {
    setOnlineError('');
    setRoomNotice('');
    setIsConnectingOnline(true);
    try {
      const res = await createOnlineRoom({ playerName, gameId });
      sessionRef.current = {
        code: res.code,
        playerId: res.playerId,
        playerToken: res.playerToken,
      };
      lastVersionRef.current = Number(res.room?.version) || 1;
      setMyPlayerId(res.playerId);
      applyServerRoom(res.room, '');
    } catch (err) {
      setOnlineError(err?.message || 'No se pudo crear la sala.');
    } finally {
      setIsConnectingOnline(false);
    }
  };

  const handleJoinOnlineRoom = async ({ code, playerName }) => {
    setOnlineError('');
    setRoomNotice('');
    setIsConnectingOnline(true);
    try {
      const res = await rejoinSavedOnlineRoom({ code, playerName }).catch(
        (err) => {
          if (err?.status === 409) throw err;
          return joinOnlineRoom({ code, playerName });
        }
      );
      sessionRef.current = {
        code: res.code,
        playerId: res.playerId,
        playerToken: res.playerToken,
      };
      lastVersionRef.current = Number(res.room?.version) || 1;
      setMyPlayerId(res.playerId);
      applyServerRoom(res.room, '');
    } catch (err) {
      setOnlineError(err?.message || 'No se pudo unir a la sala.');
    } finally {
      setIsConnectingOnline(false);
    }
  };

  const handleRejoinSavedRoom = async ({ code, playerName }) => {
    setOnlineError('');
    setRoomNotice('');
    setIsConnectingOnline(true);
    try {
      const res = await rejoinSavedOnlineRoom({ code, playerName });
      sessionRef.current = {
        code: res.code,
        playerId: res.playerId,
        playerToken: res.playerToken,
      };
      lastVersionRef.current = Number(res.room?.version) || 1;
      setMyPlayerId(res.playerId);
      applyServerRoom(res.room, '');
    } catch (err) {
      setOnlineError(err?.message || 'No se pudo retomar la sala guardada.');
    } finally {
      setIsConnectingOnline(false);
    }
  };

  const handleSaveOnlineRoom = async () => {
    const session = sessionRef.current;
    if (!session) return;
    try {
      const res = await saveOnlineRoom(session);
      if (res?.room) applyServerRoom(res.room);
      if (authUser) void refreshSavedRooms();
    } catch (err) {
      setRoomNotice(err?.message || 'No se pudo guardar la sala.');
    }
  };

  const handleLeaveOnlineRoom = async () => {
    const session = sessionRef.current;
    sessionRef.current = null;
    lastVersionRef.current = 0;
    setOnlineRoom(null);
    setMyPlayerId('');
    setRoomNotice('');
    setIsRulesOpen(false);
    await leaveOnlineRoom(session);
    if (authUser) void refreshSavedRooms();
  };

  const handleBackToHub = () => {
    setIsRulesOpen(false);
    if (onlineRoom) {
      void handleLeaveOnlineRoom();
    } else {
      setActiveGameId(null);
    }
  };

  const handleUpdateRoomConfig = async (payload) => {
    const session = sessionRef.current;
    if (!session) return;
    try {
      const res = await updateOnlineRoomConfig(session, payload);
      if (res?.room) applyServerRoom(res.room);
    } catch (err) {
      setRoomNotice(err?.message || 'No se pudo actualizar la configuración.');
    }
  };

  const handleStartOnlineGame = async () => {
    const session = sessionRef.current;
    if (!session) return;
    setRoomNotice('');
    try {
      const res = await startOnlineRoomGame(session);
      if (res?.room) applyServerRoom(res.room, '');
    } catch (err) {
      setRoomNotice(err?.message || 'No se pudo iniciar la partida.');
    }
  };

  const handleOnlineGameAction = async (action, data) => {
    const session = sessionRef.current;
    if (!session) return;
    try {
      if (action === 'tick') {
        const res = await tickOnlineRoom(session);
        if (res?.changed && res?.room) {
          applyServerRoom(res.room);
        }
        return;
      }
      const res = await sendOnlineGameAction(session, action, data);
      if (res?.room) {
        applyServerRoom(res.room);
      }
    } catch (err) {
      if (action !== 'draft' && action !== 'tick') {
        setRoomNotice(err?.message || 'No se pudo procesar la jugada.');
      }
    }
  };

  const handleReturnLobby = async () => {
    const session = sessionRef.current;
    if (!session) return;
    setRoomNotice('');
    try {
      const res = await returnOnlineRoomToLobby(session);
      if (res?.room) applyServerRoom(res.room, '');
    } catch (err) {
      setRoomNotice(err?.message || 'No se pudo volver al lobby.');
    }
  };

  return (
    <div className="app-shell">
      <AppHeader
        activeGame={activeGame}
        onBackToHub={handleBackToHub}
        onOpenRules={() => setIsRulesOpen(true)}
        isMuted={muted}
        onToggleMute={handleToggleMute}
        authUser={authUser}
        displayName={displayName}
        onOpenAuth={() => setIsAuthModalOpen(true)}
        canInstallPwa={Boolean(deferredPrompt)}
        onInstallPwa={handleInstallPwa}
      />

      <main className="app-main">
        {onlineRoom ? (
          <OnlineRoomContainer
            room={onlineRoom}
            myPlayerId={myPlayerId}
            onlinePlayerIds={onlinePlayerIds}
            reactions={reactions}
            notice={roomNotice}
            onUpdateConfig={handleUpdateRoomConfig}
            onStartGame={handleStartOnlineGame}
            onGameAction={handleOnlineGameAction}
            onReturnLobby={handleReturnLobby}
            onLeaveRoom={handleLeaveOnlineRoom}
            onSaveRoom={handleSaveOnlineRoom}
            onSendReaction={(emoji) => sendReactionRef.current?.(emoji)}
          />
        ) : ActiveGameComponent ? (
          <Suspense
            fallback={
              <div className="online-loading-box">Cargando juego...</div>
            }
          >
            <ActiveGameComponent
              onBackToHub={handleBackToHub}
              authUser={authUser}
              defaultPlayerName={displayName}
            />
          </Suspense>
        ) : (
          <HubHome
            games={GAME_REGISTRY}
            onSelectGame={setActiveGameId}
            initialRoomCode={initialRoomCode}
            defaultPlayerName={displayName}
            savedRooms={savedRooms}
            onlineError={onlineError}
            isConnectingOnline={isConnectingOnline}
            onCreateOnlineRoom={handleCreateOnlineRoom}
            onJoinOnlineRoom={handleJoinOnlineRoom}
            onRejoinSavedRoom={handleRejoinSavedRoom}
          />
        )}
      </main>

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        user={authUser}
        displayName={displayName}
        onAuthUpdated={({ user, displayName: nick }) => {
          setAuthUser(user);
          setDisplayName(nick || '');
          if (user) void refreshSavedRooms();
        }}
      />

      <Modal
        isOpen={isRulesOpen && Boolean(activeGame)}
        onClose={() => setIsRulesOpen(false)}
        title={activeGame ? `Cómo jugar: ${activeGame.title}` : 'Reglas'}
      >
        {activeGame && (
          <>
            <ol className="rules-list">
              {activeGame.rules.map((rule, index) => (
                <li key={index}>{rule}</li>
              ))}
            </ol>
            <div className="rules-modal-footer">
              <Button variant="primary" onClick={() => setIsRulesOpen(false)}>
                ¡Entendido!
              </Button>
            </div>
          </>
        )}
      </Modal>
    </div>
  );
}

export default App;
