import { supabase } from './supabaseClient.js';
import { getAccessToken } from './authClient.js';

const SESSION_STORAGE_KEY = 'la_mesa_online_session_v1';

export function readStoredOnlineSession() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.code || !parsed?.playerId || !parsed?.playerToken) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveStoredOnlineSession(session) {
  if (typeof window === 'undefined') return;
  try {
    if (!session) {
      window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
      return;
    }
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Ignorar errores de almacenamiento
  }
}

export function clearStoredOnlineSession() {
  saveStoredOnlineSession(null);
}

async function callRoomsApi(payload) {
  const token = await getAccessToken();
  const headers = { 'Content-Type': 'application/json' };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch('/api/rooms', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok || !data?.ok) {
    const error = new Error(
      data?.error ||
        (response.status >= 500
          ? 'No se pudo conectar con el servidor de salas. Verificá la configuración de Supabase.'
          : 'No se pudo completar la operación en la sala.')
    );
    error.status = response.status;
    throw error;
  }

  return data;
}

export async function createOnlineRoom({ playerName, gameId }) {
  const res = await callRoomsApi({ op: 'create', playerName, gameId });
  saveStoredOnlineSession({
    code: res.code,
    playerId: res.playerId,
    playerToken: res.playerToken,
  });
  return res;
}

export async function joinOnlineRoom({ code, playerName }) {
  const res = await callRoomsApi({ op: 'join', code, playerName });
  saveStoredOnlineSession({
    code: res.code,
    playerId: res.playerId,
    playerToken: res.playerToken,
  });
  return res;
}

export async function rejoinSavedOnlineRoom({ code, playerName }) {
  const res = await callRoomsApi({ op: 'rejoin_saved', code, playerName });
  saveStoredOnlineSession({
    code: res.code,
    playerId: res.playerId,
    playerToken: res.playerToken,
  });
  return res;
}

export async function listSavedOnlineRooms() {
  try {
    const res = await callRoomsApi({ op: 'list_saved_rooms' });
    return Array.isArray(res.rooms) ? res.rooms : [];
  } catch {
    return [];
  }
}

export async function saveOnlineRoom(session, label = '') {
  return callRoomsApi({
    op: 'save_room',
    code: session.code,
    playerId: session.playerId,
    playerToken: session.playerToken,
    label,
  });
}

export async function fetchOnlineRoomState(session) {
  return callRoomsApi({
    op: 'state',
    code: session.code,
    playerId: session.playerId,
    playerToken: session.playerToken,
  });
}

export async function updateOnlineRoomConfig(session, payload) {
  return callRoomsApi({
    op: 'update_config',
    code: session.code,
    playerId: session.playerId,
    playerToken: session.playerToken,
    ...payload,
  });
}

export async function startOnlineRoomGame(session) {
  return callRoomsApi({
    op: 'start_game',
    code: session.code,
    playerId: session.playerId,
    playerToken: session.playerToken,
  });
}

export async function sendOnlineGameAction(session, action, data) {
  return callRoomsApi({
    op: 'game_action',
    code: session.code,
    playerId: session.playerId,
    playerToken: session.playerToken,
    action,
    data,
  });
}

export async function tickOnlineRoom(session) {
  return callRoomsApi({
    op: 'tick',
    code: session.code,
    playerId: session.playerId,
    playerToken: session.playerToken,
  });
}

export async function returnOnlineRoomToLobby(session) {
  return callRoomsApi({
    op: 'return_lobby',
    code: session.code,
    playerId: session.playerId,
    playerToken: session.playerToken,
  });
}

export async function leaveOnlineRoom(session) {
  try {
    if (session?.code && session?.playerId && session?.playerToken) {
      await callRoomsApi({
        op: 'leave',
        code: session.code,
        playerId: session.playerId,
        playerToken: session.playerToken,
      });
    }
  } finally {
    clearStoredOnlineSession();
  }
}

export function subscribeToOnlineRoom(
  code,
  { playerId, playerName, onSignal, onClosed, onPoll, onPresence, onReaction }
) {
  let channel = null;
  let isSubscribed = false;

  const fallbackTimer = window.setInterval(() => {
    if (!isSubscribed) {
      onPoll?.();
    }
  }, 4000);

  if (supabase && code) {
    channel = supabase
      .channel(`room-signal-${code}`, {
        config: {
          presence: { key: playerId || 'anon' },
          broadcast: { self: true },
        },
      })
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'room_signals',
          filter: `code=eq.${code}`,
        },
        (payload) => {
          if (payload.eventType === 'DELETE') {
            onClosed?.();
            return;
          }
          if (payload.new) {
            onSignal?.(payload.new);
          }
        }
      )
      .on('presence', { event: 'sync' }, () => {
        try {
          const state = channel.presenceState();
          const ids = Object.keys(state || {});
          onPresence?.(ids);
        } catch {
          // Ignorar error de presencia
        }
      })
      .on('broadcast', { event: 'reaction' }, ({ payload }) => {
        if (payload?.emoji) {
          onReaction?.(payload);
        }
      })
      .subscribe((status) => {
        isSubscribed = status === 'SUBSCRIBED';
        if (isSubscribed && playerId) {
          void channel.track({
            playerId,
            playerName: playerName || 'Jugador',
            onlineAt: new Date().toISOString(),
          });
        }
      });
  }

  return {
    sendReaction: (emoji) => {
      if (!channel || !isSubscribed) return;
      void channel.send({
        type: 'broadcast',
        event: 'reaction',
        payload: {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          emoji,
          playerId,
          playerName: playerName || 'Jugador',
        },
      });
    },
    unsubscribe: () => {
      window.clearInterval(fallbackTimer);
      if (channel && supabase) {
        void supabase.removeChannel(channel);
      }
    },
  };
}
