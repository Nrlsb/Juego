#!/usr/bin/env node
/**
 * Importador de ligas y jugadores reales para DT de Liga (La Mesa).
 * Soporta datasets CSV/JSON de EA FC 25/26 (Kaggle / SoFIFA) y Transfermarkt (dcaribou/player-scores).
 * Sin dependencias externas.
 *
 * Uso:
 *   node scripts/import-futbol-data.mjs --eafc data-raw/players.csv
 *   node scripts/import-futbol-data.mjs --transfermarkt data-raw/tm
 *   node scripts/import-futbol-data.mjs --eafc data-raw/players.csv --transfermarkt data-raw/tm
 */
import fs from 'node:fs';
import path from 'node:path';

const OUT_DIR = path.resolve(process.cwd(), 'public/data/futbol');
const COUNTRIES_DIR = path.join(OUT_DIR, 'countries');

// Mapa de ligas soportadas (1ª y 2ª División de América y Europa)
const LEAGUE_CATALOG = [
  // América
  { code: 'arg', name: 'Argentina', continent: 'america', flag: '🇦🇷', tier: 1, leagueName: 'Liga Profesional', eafcNames: ['liga profesional', 'argentina primera', 'lpf'], tmIds: ['AR1N'] },
  { code: 'arg', name: 'Argentina', continent: 'america', flag: '🇦🇷', tier: 2, leagueName: 'Primera Nacional', eafcNames: ['primera nacional', 'b nacional'], tmIds: ['AR2N'] },
  { code: 'bra', name: 'Brasil', continent: 'america', flag: '🇧🇷', tier: 1, leagueName: 'Brasileirão Série A', eafcNames: ['campeonato brasileiro', 'serie a', 'liga do brasil'], tmIds: ['BRA1'] },
  { code: 'bra', name: 'Brasil', continent: 'america', flag: '🇧🇷', tier: 2, leagueName: 'Brasileirão Série B', eafcNames: ['serie b brasil'], tmIds: ['BRA2'] },
  { code: 'mex', name: 'México', continent: 'america', flag: '🇲🇽', tier: 1, leagueName: 'Liga MX', eafcNames: ['liga mx', 'liga bbva mx'], tmIds: ['MEX1'] },
  { code: 'mex', name: 'México', continent: 'america', flag: '🇲🇽', tier: 2, leagueName: 'Liga de Expansión MX', eafcNames: ['expansion mx'], tmIds: ['MEX2'] },
  { code: 'col', name: 'Colombia', continent: 'america', flag: '🇨🇴', tier: 1, leagueName: 'Liga BetPlay', eafcNames: ['liga dimayor', 'liga betplay'], tmIds: ['COL1'] },
  { code: 'col', name: 'Colombia', continent: 'america', flag: '🇨🇴', tier: 2, leagueName: 'Torneo BetPlay', eafcNames: ['torneo betplay'], tmIds: ['COL2'] },
  { code: 'chi', name: 'Chile', continent: 'america', flag: '🇨🇱', tier: 1, leagueName: 'Campeonato Nacional', eafcNames: ['campeonato planvital', 'primera division chile'], tmIds: ['CLPD'] },
  { code: 'chi', name: 'Chile', continent: 'america', flag: '🇨🇱', tier: 2, leagueName: 'Primera B Chile', eafcNames: ['primera b chile'], tmIds: ['CL2B'] },
  { code: 'usa', name: 'EE. UU. / Canadá', continent: 'america', flag: '🇺🇸', tier: 1, leagueName: 'MLS', eafcNames: ['major league soccer', 'mls'], tmIds: ['MLS1'] },
  { code: 'usa', name: 'EE. UU. / Canadá', continent: 'america', flag: '🇺🇸', tier: 2, leagueName: 'USL Championship', eafcNames: ['usl championship'], tmIds: ['USL'] },
  // Europa
  { code: 'eng', name: 'Inglaterra', continent: 'europe', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', tier: 1, leagueName: 'Premier League', eafcNames: ['premier league', 'english premier league'], tmIds: ['GB1'] },
  { code: 'eng', name: 'Inglaterra', continent: 'europe', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', tier: 2, leagueName: 'EFL Championship', eafcNames: ['efl championship', 'championship'], tmIds: ['GB2'] },
  { code: 'esp', name: 'España', continent: 'europe', flag: '🇪🇸', tier: 1, leagueName: 'LaLiga EA Sports', eafcNames: ['laliga ea sports', 'primera division', 'laliga'], tmIds: ['ES1'] },
  { code: 'esp', name: 'España', continent: 'europe', flag: '🇪🇸', tier: 2, leagueName: 'LaLiga Hypermotion', eafcNames: ['laliga hypermotion', 'segunda division'], tmIds: ['ES2'] },
  { code: 'ita', name: 'Italia', continent: 'europe', flag: '🇮🇹', tier: 1, leagueName: 'Serie A', eafcNames: ['serie a enilive', 'serie a tim', 'italian serie a'], tmIds: ['IT1'] },
  { code: 'ita', name: 'Italia', continent: 'europe', flag: '🇮🇹', tier: 2, leagueName: 'Serie B', eafcNames: ['serie bkt', 'italian serie b'], tmIds: ['IT2'] },
  { code: 'ger', name: 'Alemania', continent: 'europe', flag: '🇩🇪', tier: 1, leagueName: 'Bundesliga', eafcNames: ['bundesliga'], tmIds: ['L1'] },
  { code: 'ger', name: 'Alemania', continent: 'europe', flag: '🇩🇪', tier: 2, leagueName: '2. Bundesliga', eafcNames: ['2. bundesliga', 'bundesliga 2'], tmIds: ['L2'] },
  { code: 'fra', name: 'Francia', continent: 'europe', flag: '🇫🇷', tier: 1, leagueName: 'Ligue 1', eafcNames: ['ligue 1 mcdonald', 'ligue 1 uber eats', 'ligue 1'], tmIds: ['FR1'] },
  { code: 'fra', name: 'Francia', continent: 'europe', flag: '🇫🇷', tier: 2, leagueName: 'Ligue 2', eafcNames: ['ligue 2 bkt', 'ligue 2'], tmIds: ['FR2'] },
  { code: 'por', name: 'Portugal', continent: 'europe', flag: '🇵🇹', tier: 1, leagueName: 'Primeira Liga', eafcNames: ['liga portugal', 'primeira liga'], tmIds: ['PO1'] },
  { code: 'por', name: 'Portugal', continent: 'europe', flag: '🇵🇹', tier: 2, leagueName: 'Liga Portugal 2', eafcNames: ['liga portugal 2'], tmIds: ['PO2'] },
  { code: 'ned', name: 'Países Bajos', continent: 'europe', flag: '🇳🇱', tier: 1, leagueName: 'Eredivisie', eafcNames: ['eredivisie'], tmIds: ['NL1'] },
  { code: 'ned', name: 'Países Bajos', continent: 'europe', flag: '🇳🇱', tier: 2, leagueName: 'Eerste Divisie', eafcNames: ['eerste divisie', 'keuken kampioen'], tmIds: ['NL2'] },
  { code: 'bel', name: 'Bélgica', continent: 'europe', flag: '🇧🇪', tier: 1, leagueName: 'Jupiler Pro League', eafcNames: ['jupiler pro league', 'pro league'], tmIds: ['BE1'] },
  { code: 'bel', name: 'Bélgica', continent: 'europe', flag: '🇧🇪', tier: 2, leagueName: 'Challenger Pro League', eafcNames: ['challenger pro league'], tmIds: ['BE2'] },
  { code: 'tur', name: 'Turquía', continent: 'europe', flag: '🇹🇷', tier: 1, leagueName: 'Süper Lig', eafcNames: ['süper lig', 'super lig', 'trendyol süper lig'], tmIds: ['TR1'] },
  { code: 'tur', name: 'Turquía', continent: 'europe', flag: '🇹🇷', tier: 2, leagueName: '1. Lig', eafcNames: ['1. lig'], tmIds: ['TR2'] },
  { code: 'sco', name: 'Escocia', continent: 'europe', flag: '🏴󠁧󠁢󠁳󠁣󠁴󠁿', tier: 1, leagueName: 'Scottish Premiership', eafcNames: ['scottish premiership'], tmIds: ['SC1'] },
  { code: 'sco', name: 'Escocia', continent: 'europe', flag: '🏴󠁧󠁢󠁳󠁣󠁴󠁿', tier: 2, leagueName: 'Scottish Championship', eafcNames: ['scottish championship'], tmIds: ['SC2'] },
];

function parseArgs(argv) {
  const args = {};
  for (let i = 2; i < argv.length; i += 1) {
    const key = argv[i];
    if (key.startsWith('--')) {
      const name = key.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) {
        args[name] = true;
      } else {
        args[name] = next;
        i += 1;
      }
    }
  }
  return args;
}

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i += 1;
      row.push(field);
      field = '';
      if (row.length > 1 || row[0] !== '') rows.push(row);
      row = [];
    } else {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  if (rows.length === 0) return [];
  const headers = rows[0].map((h) => h.trim().toLowerCase());
  return rows.slice(1).map((r) => {
    const obj = {};
    for (let i = 0; i < headers.length; i += 1) {
      obj[headers[i]] = r[i] ?? '';
    }
    return obj;
  });
}

function mapRoleFromRaw(rawPos) {
  const s = String(rawPos || '').toUpperCase().split(',')[0].trim();
  if (s.includes('GOAL') || s === 'GK' || s === 'POR') return 'POR';
  if (s.includes('LEFT-BACK') || s.includes('LEFT BACK') || s === 'LB' || s === 'LWB') return 'LI';
  if (s.includes('RIGHT-BACK') || s.includes('RIGHT BACK') || s === 'RB' || s === 'RWB') return 'LD';
  if (s.includes('CENTRE-BACK') || s.includes('CENTER BACK') || s === 'CB' || s === 'DFC') return 'DFC';
  if (s.includes('DEFENSIVE MID') || s === 'CDM' || s === 'MCD') return 'MCD';
  if (s.includes('ATTACKING MID') || s === 'CAM' || s === 'MCO') return 'MCO';
  if (s.includes('LEFT MID') || s === 'LM' || s === 'MI') return 'MI';
  if (s.includes('RIGHT MID') || s === 'RM' || s === 'MD') return 'MD';
  if (s.includes('CENTRAL MID') || s === 'CM' || s === 'MC') return 'MC';
  if (s.includes('LEFT WING') || s === 'LW' || s === 'LF' || s === 'EI') return 'EI';
  if (s.includes('RIGHT WING') || s === 'RW' || s === 'RF' || s === 'ED') return 'ED';
  if (s.includes('STRIKER') || s.includes('CENTRE-FORWARD') || s === 'ST' || s === 'CF' || s === 'DC') return 'DC';
  return null;
}

function mapPosition(rawPos) {
  const p = String(rawPos || '').toUpperCase().split(/[,\s/]+/)[0];
  if (['GK', 'POR', 'GOALKEEPER'].includes(p)) return 'GK';
  if (['CB', 'LB', 'RB', 'LWB', 'RWB', 'DEF', 'DEFENDER'].includes(p)) return 'DEF';
  if (['ST', 'CF', 'LW', 'RW', 'LF', 'RF', 'FWD', 'ATTACK', 'FORWARD'].includes(p)) return 'FWD';
  return 'MID';
}

function slugify(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function findLeagueMetaByEafc(leagueNameRaw) {
  const norm = String(leagueNameRaw || '').toLowerCase();
  if (!norm) return null;
  // Evitar confundir "2. bundesliga" con "bundesliga" o "serie b" con "serie a"
  const sorted = [...LEAGUE_CATALOG].sort((a, b) => b.tier - a.tier);
  for (const entry of sorted) {
    if (entry.eafcNames.some((alias) => norm.includes(alias))) {
      return entry;
    }
  }
  return null;
}

function findLeagueMetaByTm(compId) {
  return LEAGUE_CATALOG.find((entry) => entry.tmIds.includes(compId)) || null;
}

function loadExistingCountries() {
  const map = new Map();
  if (!fs.existsSync(COUNTRIES_DIR)) return map;
  for (const file of fs.readdirSync(COUNTRIES_DIR)) {
    if (!file.endsWith('.json')) continue;
    const code = file.replace('.json', '');
    try {
      map.set(code, JSON.parse(fs.readFileSync(path.join(COUNTRIES_DIR, file), 'utf8')));
    } catch {
      // Ignorar JSON corruptos
    }
  }
  return map;
}

function ensureCountryShell(map, meta) {
  if (!map.has(meta.code)) {
    map.set(meta.code, {
      code: meta.code,
      name: meta.name,
      continent: meta.continent,
      flag: meta.flag,
      tier1: {
        id: `${meta.code}-t1`,
        name: LEAGUE_CATALOG.find((l) => l.code === meta.code && l.tier === 1)?.leagueName || `${meta.name} 1ª`,
        tier: 1,
        relegationDirect: 2,
        continentalSpots: 4,
        clubs: [],
      },
      tier2: {
        id: `${meta.code}-t2`,
        name: LEAGUE_CATALOG.find((l) => l.code === meta.code && l.tier === 2)?.leagueName || `${meta.name} 2ª`,
        tier: 2,
        promotionDirect: 1,
        promotionPlayoff: 4,
        clubs: [],
      },
    });
  }
  return map.get(meta.code);
}

function importEafcFile(filePath, countryMap) {
  const rawText = fs.readFileSync(filePath, 'utf8');
  const rows = filePath.endsWith('.json') ? JSON.parse(rawText) : parseCsv(rawText);
  const grouped = new Map(); // `${code}-${tier}` -> Map(clubName -> players[])

  for (const r of rows) {
    const leagueName = r.league_name || r.league || r.competition || '';
    const clubName = (r.club_name || r.club || r.team || '').trim();
    const playerName = (r.short_name || r.long_name || r.name || '').trim();
    if (!leagueName || !clubName || !playerName) continue;

    const meta = findLeagueMetaByEafc(leagueName);
    if (!meta) continue;

    const ovr = Math.max(52, Math.min(95, Number(r.overall || r.ovr || 68)));
    const pot = Math.max(ovr, Math.min(96, Number(r.potential || r.pot || ovr)));
    const age = Math.max(16, Math.min(44, Number(r.age || 24)));
    const rawPosStr = r.player_positions || r.positions || r.position || r.pos;
    const pos = mapPosition(rawPosStr);
    const role = mapRoleFromRaw(rawPosStr);
    const nat = String(r.nationality_name || r.nationality || meta.code).slice(0, 3).toUpperCase();

    const stats =
      r.pace || r.pac
        ? {
            pac: Number(r.pace || r.pac || ovr),
            sho: Number(r.shooting || r.sho || ovr),
            pas: Number(r.passing || r.pas || ovr),
            dri: Number(r.dribbling || r.dri || ovr),
            def: Number(r.defending || r.def || ovr),
            phy: Number(r.physic || r.phy || ovr),
          }
        : undefined;

    const bucketKey = `${meta.code}-${meta.tier}`;
    if (!grouped.has(bucketKey)) grouped.set(bucketKey, { meta, clubs: new Map() });
    const clubsMap = grouped.get(bucketKey).clubs;
    if (!clubsMap.has(clubName)) clubsMap.set(clubName, []);

    clubsMap.get(clubName).push({
      name: playerName,
      pos,
      ...(role ? { role } : {}),
      age,
      nat,
      ovr,
      pot,
      ...(stats ? { stats } : {}),
    });
  }

  let clubsImported = 0;
  for (const { meta, clubs } of grouped.values()) {
    const country = ensureCountryShell(countryMap, meta);
    const divKey = meta.tier === 1 ? 'tier1' : 'tier2';
    const existingById = new Map(country[divKey].clubs.map((c) => [slugify(c.name), c]));
    const nextClubs = [];

    for (const [clubName, players] of clubs.entries()) {
      if (players.length < 8) continue;
      players.sort((a, b) => b.ovr - a.ovr);
      const top11Avg = Math.round(
        players.slice(0, 11).reduce((s, p) => s + p.ovr, 0) / Math.min(11, players.length)
      );
      const prev = existingById.get(slugify(clubName));
      nextClubs.push({
        id: prev?.id || `${meta.code}-${slugify(clubName)}`,
        name: clubName,
        shortName: prev?.shortName || clubName.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase(),
        colors: prev?.colors || ['#183A30', '#E3A524'],
        stadium: prev?.stadium || `Estadio ${clubName}`,
        budget: prev?.budget || Math.max(4, Math.round(Math.pow(1.13, top11Avg - 58) * 1.6)),
        prestige: top11Avg + 4,
        baseOvr: top11Avg,
        players: players.slice(0, 28),
      });
      clubsImported += 1;
    }

    if (nextClubs.length >= 6) {
      country[divKey].clubs = nextClubs;
    }
  }

  return clubsImported;
}

function deriveOvrFromMarketValue(mvEur, age, tier) {
  const millions = Math.max(0.15, Number(mvEur || 300000) / 1_000_000);
  const base = tier === 1 ? 68 : 62;
  const logBoost = Math.log10(millions + 0.5) * 8.2;
  const ageAdjust = age <= 21 ? 1 : age >= 33 ? -1 : 0;
  return Math.max(56, Math.min(91, Math.round(base + logBoost + ageAdjust)));
}

function importTransfermarktFolder(folderPath, countryMap) {
  const clubsPath = path.join(folderPath, 'clubs.csv');
  const playersPath = path.join(folderPath, 'players.csv');
  if (!fs.existsSync(clubsPath) || !fs.existsSync(playersPath)) {
    throw new Error('La carpeta de Transfermarkt debe contener clubs.csv y players.csv');
  }

  const clubsRows = parseCsv(fs.readFileSync(clubsPath, 'utf8'));
  const playersRows = parseCsv(fs.readFileSync(playersPath, 'utf8'));
  const clubsById = new Map();

  for (const c of clubsRows) {
    const meta = findLeagueMetaByTm(c.domestic_competition_id);
    if (!meta) continue;
    clubsById.set(c.club_id, { meta, name: c.name, stadium: c.stadium_name || '', players: [] });
  }

  for (const p of playersRows) {
    const clubEntry = clubsById.get(p.current_club_id);
    if (!clubEntry) continue;
    if (p.last_season && Number(p.last_season) < 2023) continue;

    const birthYear = Number(String(p.date_of_birth || '').slice(0, 4)) || 1998;
    const age = Math.max(16, Math.min(43, 2026 - birthYear));
    const ovr = deriveOvrFromMarketValue(p.market_value_in_eur, age, clubEntry.meta.tier);
    const pot = age <= 22 ? Math.min(92, ovr + 6) : ovr;

    const rawTmPos = p.sub_position || p.position;
    const role = mapRoleFromRaw(rawTmPos);
    clubEntry.players.push({
      name: p.name,
      pos: mapPosition(p.position || p.sub_position),
      ...(role ? { role } : {}),
      age,
      nat: String(p.country_of_citizenship || clubEntry.meta.code).slice(0, 3).toUpperCase(),
      ovr,
      pot,
    });
  }

  const byDivision = new Map();
  for (const c of clubsById.values()) {
    if (c.players.length < 8) continue;
    const key = `${c.meta.code}-${c.meta.tier}`;
    if (!byDivision.has(key)) byDivision.set(key, { meta: c.meta, list: [] });
    byDivision.get(key).list.push(c);
  }

  let clubsImported = 0;
  for (const { meta, list } of byDivision.values()) {
    const country = ensureCountryShell(countryMap, meta);
    const divKey = meta.tier === 1 ? 'tier1' : 'tier2';
    const existingById = new Map(country[divKey].clubs.map((c) => [slugify(c.name), c]));

    const nextClubs = list.map((c) => {
      c.players.sort((a, b) => b.ovr - a.ovr);
      const avg = Math.round(
        c.players.slice(0, 11).reduce((s, p) => s + p.ovr, 0) / Math.min(11, c.players.length)
      );
      const prev = existingById.get(slugify(c.name));
      clubsImported += 1;
      return {
        id: prev?.id || `${meta.code}-${slugify(c.name)}`,
        name: c.name,
        shortName: prev?.shortName || c.name.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase(),
        colors: prev?.colors || ['#183A30', '#E3A524'],
        stadium: c.stadium || prev?.stadium || `Estadio ${c.name}`,
        budget: prev?.budget || Math.max(4, Math.round(Math.pow(1.13, avg - 58) * 1.5)),
        prestige: avg + 4,
        baseOvr: avg,
        players: c.players.slice(0, 28),
      };
    });

    if (nextClubs.length >= 6) {
      country[divKey].clubs = nextClubs;
    }
  }

  return clubsImported;
}

function writeOutput(countryMap) {
  fs.mkdirSync(COUNTRIES_DIR, { recursive: true });
  const indexCountries = [];

  for (const country of countryMap.values()) {
    if (!country.tier1?.clubs?.length || !country.tier2?.clubs?.length) continue;
    const outPath = path.join(COUNTRIES_DIR, `${country.code}.json`);
    fs.writeFileSync(outPath, JSON.stringify(country, null, 2), 'utf8');
    indexCountries.push({
      code: country.code,
      name: country.name,
      continent: country.continent,
      flag: country.flag,
      tier1: {
        id: country.tier1.id,
        name: country.tier1.name,
        clubCount: country.tier1.clubs.length,
        relegationDirect: country.tier1.relegationDirect ?? 2,
        continentalSpots: country.tier1.continentalSpots ?? 4,
      },
      tier2: {
        id: country.tier2.id,
        name: country.tier2.name,
        clubCount: country.tier2.clubs.length,
        promotionDirect: country.tier2.promotionDirect ?? 1,
        promotionPlayoff: country.tier2.promotionPlayoff ?? 4,
      },
    });
  }

  const indexPayload = {
    version: 1,
    source: 'imported-dataset',
    updatedAt: new Date().toISOString().slice(0, 10),
    countries: indexCountries,
  };
  fs.writeFileSync(path.join(OUT_DIR, 'index.json'), JSON.stringify(indexPayload, null, 2), 'utf8');
  return indexCountries.length;
}

function main() {
  const args = parseArgs(process.argv);
  if (!args.eafc && !args.transfermarkt) {
    console.log('Uso: npm run import:futbol -- --eafc <archivo.csv|json> [--transfermarkt <carpeta>]');
    process.exit(1);
  }

  const countryMap = loadExistingCountries();
  let totalClubs = 0;

  if (args.transfermarkt) {
    totalClubs += importTransfermarktFolder(path.resolve(process.cwd(), args.transfermarkt), countryMap);
  }
  if (args.eafc) {
    totalClubs += importEafcFile(path.resolve(process.cwd(), args.eafc), countryMap);
  }

  const totalCountries = writeOutput(countryMap);
  console.log(`Listo: ${totalClubs} clubes actualizados en ${totalCountries} países.`);
}

main();
