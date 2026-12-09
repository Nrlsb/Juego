import { normalizeCountryData } from '../engine/squadBuilder.js';
import { isSupabaseConfigured, supabase } from '../../../lib/supabaseClient.js';

const LEGACY_LS_KEY = 'la_mesa_dt_liga_saves_v1';
const IDB_NAME = 'la_mesa_dt_liga_db';
const IDB_VERSION = 1;
const IDB_STORE = 'careers';

const API_BASE = (import.meta.env.VITE_SOCKET_URL || '').trim().replace(/\/$/, '');

let indexCache = null;
const countryCache = new Map();

export async function loadFutbolIndex() {
  if (indexCache) return indexCache;
  const res = await fetch('/data/futbol/index.json');
  if (!res.ok) {
    throw new Error('No se pudo cargar el catálogo de ligas.');
  }
  indexCache = await res.json();
  return indexCache;
}

export async function loadCountryData(countryCode) {
  if (countryCache.has(countryCode)) {
    return structuredClone(countryCache.get(countryCode));
  }
  const res = await fetch(`/data/futbol/countries/${countryCode}.json`);
  if (!res.ok) {
    throw new Error(`No se encontraron los clubes de ${countryCode}.`);
  }
  const raw = await res.json();
  const normalized = normalizeCountryData(raw);
  countryCache.set(countryCode, normalized);
  return structuredClone(normalized);
}

export async function loadContinentClubsPool(continent, excludeCountryCode) {
  try {
    const index = await loadFutbolIndex();
    const peers = (index.countries || []).filter(
      (c) => c.continent === continent && c.code !== excludeCountryCode
    );
    const results = await Promise.all(
      peers.map((c) => loadCountryData(c.code).catch(() => null))
    );
    const pool = [];
    for (const data of results) {
      if (!data?.tier1?.clubs) continue;
      for (const club of data.tier1.clubs) {
        pool.push(club);
      }
    }
    return pool;
  } catch {
    return [];
  }
}

export async function loadAllCountriesData() {
  try {
    const index = await loadFutbolIndex();
    const countries = index.countries || [];
    const results = await Promise.all(
      countries.map((c) => loadCountryData(c.code).catch(() => null))
    );
    return results.filter(Boolean);
  } catch {
    return [];
  }
}

export function compactCareerForStorage(career) {
  const compactDiv = (div) => ({
    ...div,
    fixtures: div.fixtures.map((round) =>
      round.map((m) => ({
        id: m.id,
        round: m.round,
        homeId: m.homeId,
        awayId: m.awayId,
        played: m.played,
        homeGoals: m.homeGoals,
        awayGoals: m.awayGoals,
        penalties: m.penalties || null,
        events: m.round >= Math.max(1, career.currentRound - 2) ? m.events || [] : [],
        stats: m.round >= Math.max(1, career.currentRound - 2) ? m.stats || null : null,
      }))
    ),
  });

  return {
    ...career,
    tier1: compactDiv(career.tier1),
    tier2: compactDiv(career.tier2),
    transfers: Array.isArray(career.transfers) ? career.transfers.slice(0, 250) : [],
    news: Array.isArray(career.news) ? career.news.slice(0, 30) : [],
    finances: career.finances
      ? {
          ...career.finances,
          ledger: Array.isArray(career.finances.ledger)
            ? career.finances.ledger.slice(0, 30)
            : [],
        }
      : career.finances,
    updatedAt: Date.now(),
  };
}

export function extractCareerSummary(career, source = 'browser') {
  const div = career.userTier === 1 ? career.tier1 : career.tier2;
  const club = div?.clubs?.find((c) => c.id === career.userClubId);
  return {
    id: career.id,
    managerName: career.managerName || 'DT',
    countryCode: career.countryCode,
    countryName: career.countryName,
    countryFlag: career.countryFlag,
    userTier: career.userTier,
    userClubId: career.userClubId,
    clubName: club?.name || career.userClubId,
    clubShortName: club?.shortName || 'CLB',
    clubLogo: club?.logo || null,
    clubColors: club?.colors || ['#183A30', '#E3A524'],
    divisionName: div?.name || '',
    seasonYear: career.seasonYear || 2026,
    currentRound: career.currentRound || 0,
    totalRounds: div?.fixtures?.length || 0,
    budget: club?.budget ?? 0,
    updatedAt: career.updatedAt || 0,
    source,
  };
}

// --- IndexedDB helpers ---
function openCareersDb() {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB no disponible'));
      return;
    }
    const req = window.indexedDB.open(IDB_NAME, IDB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbGetAllCareers() {
  try {
    const db = await openCareersDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).getAll();
      req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

async function idbGetCareer(id) {
  try {
    const db = await openCareersDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

async function idbPutCareer(career) {
  try {
    const db = await openCareersDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(career);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    });
  } catch {
    return false;
  }
}

async function idbDeleteCareer(id) {
  try {
    const db = await openCareersDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(id);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    });
  } catch {
    return false;
  }
}

function readLegacyLocalStorage() {
  try {
    const raw = window.localStorage.getItem(LEGACY_LS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

// --- API de servidor / Supabase ---
async function resolveCurrentOwnerId() {
  if (!isSupabaseConfigured || !supabase) return 'public';
  try {
    const { data } = await supabase.auth.getUser();
    return data?.user?.id || 'public';
  } catch {
    return 'public';
  }
}

async function fetchServerSavesList() {
  if (isSupabaseConfigured && supabase) {
    try {
      const ownerId = await resolveCurrentOwnerId();
      let query = supabase
        .from('futbol_saves')
        .select('id, owner_id, meta, updated_at')
        .order('updated_at', { ascending: false });

      if (ownerId !== 'public') {
        query = query.or(`owner_id.eq.${ownerId},owner_id.eq.public`);
      } else {
        query = query.eq('owner_id', 'public');
      }

      const { data, error } = await query;

      if (!error && Array.isArray(data)) {
        return data
          .map((row) => {
            if (!row?.meta) return null;
            return {
              ...row.meta,
              id: row.id,
              isPrivate: row.owner_id !== 'public',
              updatedAt:
                Number(row.meta.updatedAt) ||
                Date.parse(row.updated_at) ||
                Date.now(),
              source: 'server',
            };
          })
          .filter(Boolean);
      }
    } catch {
      // Fallback al endpoint local si falla
    }
  }

  try {
    const res = await fetch(`${API_BASE}/api/futbol/saves`);
    if (!res.ok) return null;
    const data = await res.json();
    return Array.isArray(data?.saves) ? data.saves : null;
  } catch {
    return null;
  }
}

async function fetchServerCareer(id) {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('futbol_saves')
        .select('career')
        .eq('id', id)
        .maybeSingle();

      if (!error && data?.career) {
        return data.career;
      }
    } catch {
      // Fallback al endpoint local si falla
    }
  }

  try {
    const res = await fetch(`${API_BASE}/api/futbol/saves/${encodeURIComponent(id)}`);
    if (!res.ok) return null;
    const data = await res.json();
    return data?.career || null;
  } catch {
    return null;
  }
}

async function pushServerCareer(career) {
  if (isSupabaseConfigured && supabase) {
    try {
      const ownerId = await resolveCurrentOwnerId();
      const meta = extractCareerSummary(career, 'server');
      const { error } = await supabase.from('futbol_saves').upsert(
        {
          id: career.id,
          owner_id: ownerId,
          meta,
          career,
          updated_at: new Date(career.updatedAt || Date.now()).toISOString(),
        },
        { onConflict: 'id' }
      );
      if (!error) return true;
    } catch {
      // Fallback al endpoint local si falla
    }
  }

  try {
    const res = await fetch(`${API_BASE}/api/futbol/saves`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ career }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

async function deleteServerCareer(id) {
  if (isSupabaseConfigured && supabase) {
    try {
      const { error } = await supabase
        .from('futbol_saves')
        .delete()
        .eq('id', id);
      if (!error) return true;
    } catch {
      // Fallback al endpoint local si falla
    }
  }

  try {
    const res = await fetch(`${API_BASE}/api/futbol/saves/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    return res.ok;
  } catch {
    return false;
  }
}

// --- Interfaz unificada de guardado (Servidor + IndexedDB + Export/Import) ---
export async function listSavedCareers() {
  const [serverList, idbCareers] = await Promise.all([
    fetchServerSavesList(),
    idbGetAllCareers(),
  ]);
  const legacyList = readLegacyLocalStorage();

  const merged = new Map();

  for (const c of legacyList) {
    if (c?.id) merged.set(c.id, extractCareerSummary(c, 'browser'));
  }

  for (const c of idbCareers) {
    if (!c?.id) continue;
    const prev = merged.get(c.id);
    if (!prev || (c.updatedAt || 0) >= (prev.updatedAt || 0)) {
      merged.set(c.id, extractCareerSummary(c, 'browser'));
    }
  }

  if (serverList) {
    for (const meta of serverList) {
      if (!meta?.id) continue;
      const prev = merged.get(meta.id);
      if (!prev || (meta.updatedAt || 0) >= (prev.updatedAt || 0)) {
        merged.set(meta.id, { ...meta, source: 'server' });
      } else if (prev) {
        merged.set(meta.id, { ...prev, source: 'both' });
      }
    }
  }

  return Array.from(merged.values()).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
}

export async function loadCareerById(id) {
  const [serverCareer, idbCareer] = await Promise.all([
    fetchServerCareer(id),
    idbGetCareer(id),
  ]);
  const legacyCareer = readLegacyLocalStorage().find((c) => c.id === id) || null;

  const candidates = [serverCareer, idbCareer, legacyCareer].filter(Boolean);
  if (candidates.length === 0) return null;
  candidates.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  return candidates[0];
}

export async function saveCareerProgress(career) {
  const compact = compactCareerForStorage(career);
  const [savedToBrowser, savedToServer] = await Promise.all([
    idbPutCareer(compact),
    pushServerCareer(compact),
  ]);

  return {
    ok: savedToBrowser || savedToServer,
    savedToServer,
    savedToBrowser,
    updatedAt: compact.updatedAt,
  };
}

export async function deleteCareerById(id) {
  await Promise.all([idbDeleteCareer(id), deleteServerCareer(id)]);
  try {
    const legacy = readLegacyLocalStorage().filter((c) => c.id !== id);
    window.localStorage.setItem(LEGACY_LS_KEY, JSON.stringify(legacy));
  } catch {
    // Ignorar error de localStorage
  }
}

export function exportCareerToJsonFile(career) {
  const compact = compactCareerForStorage(career);
  const div = compact.userTier === 1 ? compact.tier1 : compact.tier2;
  const club = div?.clubs?.find((c) => c.id === compact.userClubId);
  const slugClub = String(club?.shortName || compact.userClubId || 'club')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-');
  const filename = `dt-liga-${slugClub}-${compact.seasonYear || 2026}.json`;

  const blob = new Blob([JSON.stringify(compact, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function parseImportedCareerJson(rawText) {
  const parsed = JSON.parse(rawText);
  if (
    !parsed ||
    typeof parsed !== 'object' ||
    !parsed.userClubId ||
    !parsed.tier1?.clubs ||
    !parsed.tier2?.clubs
  ) {
    throw new Error('El archivo no es una partida válida de DT de Liga.');
  }
  return {
    ...parsed,
    id: parsed.id || `career-${parsed.countryCode || 'imp'}-${parsed.userClubId}-${Date.now()}`,
    updatedAt: Date.now(),
  };
}
