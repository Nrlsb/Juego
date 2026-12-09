import { isSupabaseConfigured, supabase } from './supabaseClient.js';

const DAILY_LS_PREFIX = 'la_mesa_daily_v1_';

export function getTodayDateKey() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function readLocalDailyState(gameId, dateKey) {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`${DAILY_LS_PREFIX}${gameId}_${dateKey}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveLocalDailyState(gameId, dateKey, state) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      `${DAILY_LS_PREFIX}${gameId}_${dateKey}`,
      JSON.stringify(state)
    );
  } catch {
    // Ignorar error de cuota
  }
}

export async function submitDailyResult({
  challengeDate,
  gameId,
  playerName,
  userId = null,
  won,
  attempts,
  score,
}) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase no está disponible para guardar en el ranking.');
  }

  const cleanName = String(playerName || '').trim().slice(0, 24);
  if (!cleanName) {
    throw new Error('Escribí tu nombre para publicar en el ranking.');
  }

  const { error } = await supabase.from('daily_results').insert({
    challenge_date: challengeDate,
    game_id: gameId,
    player_name: cleanName,
    user_id: userId || null,
    won: Boolean(won),
    attempts: Math.max(1, Math.min(10, Number(attempts) || 1)),
    score: Math.max(0, Math.min(1000, Number(score) || 0)),
  });

  if (error) {
    throw new Error(error.message || 'No se pudo publicar tu resultado.');
  }
}

export async function fetchDailyLeaderboard(challengeDate, gameId, limit = 15) {
  if (!isSupabaseConfigured || !supabase) return [];
  try {
    const { data, error } = await supabase
      .from('daily_results')
      .select('id, player_name, won, attempts, score, created_at')
      .eq('challenge_date', challengeDate)
      .eq('game_id', gameId)
      .order('score', { ascending: false })
      .order('attempts', { ascending: true })
      .order('created_at', { ascending: true })
      .limit(limit);

    if (error || !Array.isArray(data)) return [];
    return data;
  } catch {
    return [];
  }
}
