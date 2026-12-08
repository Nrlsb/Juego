#!/usr/bin/env node
/**
 * Sincronizador automático de clubes reales, escudos HD y planteles vigentes 2026/27
 * para DT de Liga (La Mesa) usando ESPN (sin mezclar planteles viejos ni cruzar clubes).
 *
 * Uso:
 *   npm run sync:futbol
 */
import fs from 'node:fs';
import path from 'node:path';
import { assignBalancedRolesToPlayers } from '../src/games/dt-liga/engine/squadBuilder.js';

const OUT_DIR = path.resolve(process.cwd(), 'public/data/futbol');
const COUNTRIES_DIR = path.join(OUT_DIR, 'countries');

const COUNTRY_CONFIGS = [
  // América
  {
    code: 'arg',
    name: 'Argentina',
    continent: 'america',
    flag: '🇦🇷',
    tier1: {
      id: 'arg-t1',
      name: 'Liga Profesional',
      espnSlugs: ['arg.1'],
      tsdbLeagues: ['Argentine Primera Division'],
      baseOvr: 72,
      relegationDirect: 2,
      continentalSpots: 4,
    },
    tier2: {
      id: 'arg-t2',
      name: 'Primera Nacional',
      espnSlugs: ['arg.2'],
      tsdbLeagues: ['Argentine Primera B Nacional'],
      baseOvr: 65,
      promotionDirect: 1,
      promotionPlayoff: 4,
    },
  },
  {
    code: 'bra',
    name: 'Brasil',
    continent: 'america',
    flag: '🇧🇷',
    tier1: {
      id: 'bra-t1',
      name: 'Brasileirão Série A',
      espnSlugs: ['bra.1'],
      tsdbLeagues: ['Brazilian Serie A'],
      baseOvr: 74,
      relegationDirect: 2,
      continentalSpots: 4,
    },
    tier2: {
      id: 'bra-t2',
      name: 'Brasileirão Série B',
      espnSlugs: ['bra.2'],
      tsdbLeagues: ['Brazilian Serie B'],
      baseOvr: 67,
      promotionDirect: 2,
      promotionPlayoff: 4,
    },
  },
  {
    code: 'mex',
    name: 'México',
    continent: 'america',
    flag: '🇲🇽',
    tier1: {
      id: 'mex-t1',
      name: 'Liga MX',
      espnSlugs: ['mex.1'],
      tsdbLeagues: ['Mexican Primera League'],
      baseOvr: 73,
      relegationDirect: 2,
      continentalSpots: 4,
    },
    tier2: {
      id: 'mex-t2',
      name: 'Liga de Expansión MX',
      espnSlugs: ['mex.2'],
      tsdbLeagues: ['Mexican Liga de Expansion MX'],
      baseOvr: 65,
      promotionDirect: 1,
      promotionPlayoff: 4,
    },
  },
  {
    code: 'col',
    name: 'Colombia',
    continent: 'america',
    flag: '🇨🇴',
    tier1: {
      id: 'col-t1',
      name: 'Liga BetPlay',
      espnSlugs: ['col.1'],
      tsdbLeagues: ['Colombian Primera A'],
      baseOvr: 70,
      relegationDirect: 2,
      continentalSpots: 4,
    },
    tier2: {
      id: 'col-t2',
      name: 'Torneo BetPlay',
      espnSlugs: ['col.2'],
      tsdbLeagues: ['Colombian Primera B'],
      baseOvr: 64,
      promotionDirect: 1,
      promotionPlayoff: 4,
    },
  },
  {
    code: 'chi',
    name: 'Chile',
    continent: 'america',
    flag: '🇨🇱',
    tier1: {
      id: 'chi-t1',
      name: 'Campeonato Nacional',
      espnSlugs: ['chi.1'],
      tsdbLeagues: ['Chilean Primera Division'],
      baseOvr: 69,
      relegationDirect: 2,
      continentalSpots: 4,
    },
    tier2: {
      id: 'chi-t2',
      name: 'Primera B Chile',
      espnSlugs: ['chi.2'],
      tsdbLeagues: ['Chilean Primera B'],
      baseOvr: 63,
      promotionDirect: 1,
      promotionPlayoff: 4,
    },
  },
  {
    code: 'usa',
    name: 'EE. UU. / Canadá',
    continent: 'america',
    flag: '🇺🇸',
    tier1: {
      id: 'usa-t1',
      name: 'MLS',
      espnSlugs: ['usa.1'],
      tsdbLeagues: ['American Major League Soccer'],
      baseOvr: 73,
      relegationDirect: 2,
      continentalSpots: 4,
    },
    tier2: {
      id: 'usa-t2',
      name: 'USL Championship',
      espnSlugs: ['usa.usl.1'],
      tsdbLeagues: ['USL Championship'],
      baseOvr: 65,
      promotionDirect: 1,
      promotionPlayoff: 4,
    },
  },
  // Europa
  {
    code: 'eng',
    name: 'Inglaterra',
    continent: 'europe',
    flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
    tier1: {
      id: 'eng-t1',
      name: 'Premier League',
      espnSlugs: ['eng.1'],
      tsdbLeagues: ['English Premier League'],
      baseOvr: 79,
      relegationDirect: 2,
      continentalSpots: 4,
    },
    tier2: {
      id: 'eng-t2',
      name: 'EFL Championship',
      espnSlugs: ['eng.2'],
      tsdbLeagues: ['English League Championship'],
      baseOvr: 71,
      promotionDirect: 1,
      promotionPlayoff: 4,
    },
  },
  {
    code: 'esp',
    name: 'España',
    continent: 'europe',
    flag: '🇪🇸',
    tier1: {
      id: 'esp-t1',
      name: 'LaLiga EA Sports',
      espnSlugs: ['esp.1'],
      tsdbLeagues: ['Spanish La Liga'],
      baseOvr: 78,
      relegationDirect: 2,
      continentalSpots: 4,
    },
    tier2: {
      id: 'esp-t2',
      name: 'LaLiga Hypermotion',
      espnSlugs: ['esp.2'],
      tsdbLeagues: ['Spanish Adelante'],
      baseOvr: 70,
      promotionDirect: 1,
      promotionPlayoff: 4,
    },
  },
  {
    code: 'ita',
    name: 'Italia',
    continent: 'europe',
    flag: '🇮🇹',
    tier1: {
      id: 'ita-t1',
      name: 'Serie A',
      espnSlugs: ['ita.1'],
      tsdbLeagues: ['Italian Serie A'],
      baseOvr: 78,
      relegationDirect: 2,
      continentalSpots: 4,
    },
    tier2: {
      id: 'ita-t2',
      name: 'Serie B',
      espnSlugs: ['ita.2'],
      tsdbLeagues: ['Italian Serie B'],
      baseOvr: 69,
      promotionDirect: 1,
      promotionPlayoff: 4,
    },
  },
  {
    code: 'ger',
    name: 'Alemania',
    continent: 'europe',
    flag: '🇩🇪',
    tier1: {
      id: 'ger-t1',
      name: 'Bundesliga',
      espnSlugs: ['ger.1'],
      tsdbLeagues: ['German Bundesliga'],
      baseOvr: 77,
      relegationDirect: 2,
      continentalSpots: 4,
    },
    tier2: {
      id: 'ger-t2',
      name: '2. Bundesliga',
      espnSlugs: ['ger.2'],
      tsdbLeagues: ['German 2. Bundesliga'],
      baseOvr: 70,
      promotionDirect: 1,
      promotionPlayoff: 4,
    },
  },
  {
    code: 'fra',
    name: 'Francia',
    continent: 'europe',
    flag: '🇫🇷',
    tier1: {
      id: 'fra-t1',
      name: 'Ligue 1',
      espnSlugs: ['fra.1'],
      tsdbLeagues: ['French Ligue 1'],
      baseOvr: 77,
      relegationDirect: 2,
      continentalSpots: 4,
    },
    tier2: {
      id: 'fra-t2',
      name: 'Ligue 2',
      espnSlugs: ['fra.2'],
      tsdbLeagues: ['French Ligue 2'],
      baseOvr: 68,
      promotionDirect: 1,
      promotionPlayoff: 4,
    },
  },
  {
    code: 'por',
    name: 'Portugal',
    continent: 'europe',
    flag: '🇵🇹',
    tier1: {
      id: 'por-t1',
      name: 'Primeira Liga',
      espnSlugs: ['por.1'],
      tsdbLeagues: ['Portuguese Primeira Liga'],
      baseOvr: 74,
      relegationDirect: 2,
      continentalSpots: 4,
    },
    tier2: {
      id: 'por-t2',
      name: 'Liga Portugal 2',
      espnSlugs: ['por.2'],
      tsdbLeagues: ['Portuguese Segunda Liga'],
      baseOvr: 66,
      promotionDirect: 1,
      promotionPlayoff: 4,
    },
  },
  {
    code: 'ned',
    name: 'Países Bajos',
    continent: 'europe',
    flag: '🇳🇱',
    tier1: {
      id: 'ned-t1',
      name: 'Eredivisie',
      espnSlugs: ['ned.1'],
      tsdbLeagues: ['Dutch Eredivisie'],
      baseOvr: 74,
      relegationDirect: 2,
      continentalSpots: 4,
    },
    tier2: {
      id: 'ned-t2',
      name: 'Eerste Divisie',
      espnSlugs: ['ned.2'],
      tsdbLeagues: ['Dutch Eerste Divisie'],
      baseOvr: 66,
      promotionDirect: 1,
      promotionPlayoff: 4,
    },
  },
  {
    code: 'sco',
    name: 'Escocia',
    continent: 'europe',
    flag: '🏴󠁧󠁢󠁳󠁣󠁴󠁿',
    tier1: {
      id: 'sco-t1',
      name: 'Scottish Premiership',
      espnSlugs: ['sco.1'],
      tsdbLeagues: ['Scottish Premier League'],
      baseOvr: 71,
      relegationDirect: 2,
      continentalSpots: 4,
    },
    tier2: {
      id: 'sco-t2',
      name: 'Scottish Championship',
      espnSlugs: ['sco.2'],
      tsdbLeagues: ['Scottish Championship'],
      baseOvr: 64,
      promotionDirect: 1,
      promotionPlayoff: 4,
    },
  },
];

// Perfiles curados por clave normalizada exacta (sin cruzar clubes similares)
const CLUB_PROFILES = {
  // Argentina
  'river plate': { baseOvr: 76, budget: 38, stadium: 'Mâs Monumental' },
  'boca juniors': { baseOvr: 76, budget: 36, stadium: 'La Bombonera' },
  'racing club': { baseOvr: 75, budget: 25, stadium: 'Cilindro de Avellaneda' },
  'velez sarsfield': { baseOvr: 74, budget: 20, stadium: 'José Amalfitani' },
  'talleres': { baseOvr: 74, budget: 19, stadium: 'Mario Alberto Kempes' },
  'estudiantes de la plata': { baseOvr: 74, budget: 20, stadium: 'UNO Jorge Luis Hirschi' },
  'independiente': { baseOvr: 73, budget: 18, stadium: 'Libertadores de América' },
  'san lorenzo': { baseOvr: 72, budget: 15, stadium: 'Pedro Bidegain' },
  'huracan': { baseOvr: 72, budget: 14, stadium: 'Tomás Adolfo Ducó' },
  'rosario central': { baseOvr: 72, budget: 15, stadium: 'Gigante de Arroyito' },
  'lanus': { baseOvr: 72, budget: 14, stadium: 'Ciudad de Lanús' },
  'newells old boys': { baseOvr: 71, budget: 13, stadium: 'Coloso Marcelo Bielsa' },
  // Brasil
  'flamengo': { baseOvr: 79, budget: 65, stadium: 'Maracanã' },
  'palmeiras': { baseOvr: 79, budget: 62, stadium: 'Allianz Parque' },
  'botafogo': { baseOvr: 77, budget: 44, stadium: 'Nilton Santos' },
  'atletico mineiro': { baseOvr: 76, budget: 38, stadium: 'Arena MRV' },
  'sao paulo': { baseOvr: 76, budget: 36, stadium: 'Morumbi' },
  'internacional': { baseOvr: 76, budget: 34, stadium: 'Beira-Rio' },
  'corinthians': { baseOvr: 75, budget: 36, stadium: 'Neo Química Arena' },
  'cruzeiro': { baseOvr: 75, budget: 34, stadium: 'Mineirão' },
  'fluminense': { baseOvr: 74, budget: 28, stadium: 'Maracanã' },
  'gremio': { baseOvr: 74, budget: 28, stadium: 'Arena do Grêmio' },
  'santos': { baseOvr: 74, budget: 28, stadium: 'Vila Belmiro' },
  'bahia': { baseOvr: 74, budget: 26, stadium: 'Arena Fonte Nova' },
  // México & EE.UU.
  'america': { baseOvr: 76, budget: 42, stadium: 'Estadio Azteca' },
  'cruz azul': { baseOvr: 76, budget: 36, stadium: 'Ciudad de los Deportes' },
  'monterrey': { baseOvr: 76, budget: 40, stadium: 'Estadio BBVA' },
  'tigres uanl': { baseOvr: 76, budget: 36, stadium: 'Estadio Universitario' },
  'toluca': { baseOvr: 75, budget: 30, stadium: 'Nemesio Diez' },
  'guadalajara': { baseOvr: 73, budget: 28, stadium: 'Estadio Akron' },
  'inter miami': { baseOvr: 76, budget: 48, stadium: 'Chase Stadium' },
  'lafc': { baseOvr: 75, budget: 38, stadium: 'BMO Stadium' },
  'la galaxy': { baseOvr: 75, budget: 36, stadium: 'Dignity Health Sports Park' },
  'columbus crew': { baseOvr: 74, budget: 30, stadium: 'Lower.com Field' },
  // Inglaterra
  'liverpool': { baseOvr: 85, budget: 130, stadium: 'Anfield' },
  'arsenal': { baseOvr: 85, budget: 125, stadium: 'Emirates Stadium' },
  'manchester city': { baseOvr: 85, budget: 145, stadium: 'Etihad Stadium' },
  'chelsea': { baseOvr: 83, budget: 115, stadium: 'Stamford Bridge' },
  'newcastle united': { baseOvr: 81, budget: 88, stadium: "St James' Park" },
  'aston villa': { baseOvr: 81, budget: 82, stadium: 'Villa Park' },
  'manchester united': { baseOvr: 81, budget: 105, stadium: 'Old Trafford' },
  'tottenham hotspur': { baseOvr: 81, budget: 90, stadium: 'Tottenham Hotspur Stadium' },
  // España
  'real madrid': { baseOvr: 86, budget: 150, stadium: 'Santiago Bernabéu' },
  'barcelona': { baseOvr: 85, budget: 125, stadium: 'Spotify Camp Nou' },
  'atletico madrid': { baseOvr: 83, budget: 100, stadium: 'Riyadh Air Metropolitano' },
  'athletic club': { baseOvr: 80, budget: 65, stadium: 'San Mamés' },
  'villarreal': { baseOvr: 80, budget: 60, stadium: 'Estadio de la Cerámica' },
  'real sociedad': { baseOvr: 79, budget: 58, stadium: 'Reale Arena' },
  'real betis': { baseOvr: 79, budget: 54, stadium: 'Benito Villamarín' },
  'sevilla': { baseOvr: 77, budget: 48, stadium: 'Ramón Sánchez-Pizjuán' },
  // Italia
  'internazionale': { baseOvr: 85, budget: 115, stadium: 'Giuseppe Meazza' },
  'napoli': { baseOvr: 83, budget: 95, stadium: 'Diego Armando Maradona' },
  'atalanta': { baseOvr: 82, budget: 80, stadium: 'Gewiss Stadium' },
  'juventus': { baseOvr: 82, budget: 100, stadium: 'Allianz Stadium' },
  'ac milan': { baseOvr: 82, budget: 95, stadium: 'San Siro' },
  'lazio': { baseOvr: 79, budget: 62, stadium: 'Stadio Olimpico' },
  'as roma': { baseOvr: 80, budget: 68, stadium: 'Stadio Olimpico' },
  // Alemania
  'bayern munich': { baseOvr: 85, budget: 140, stadium: 'Allianz Arena' },
  'bayer leverkusen': { baseOvr: 83, budget: 95, stadium: 'BayArena' },
  'borussia dortmund': { baseOvr: 82, budget: 88, stadium: 'Signal Iduna Park' },
  'rb leipzig': { baseOvr: 81, budget: 82, stadium: 'Red Bull Arena' },
  'eintracht frankfurt': { baseOvr: 80, budget: 62, stadium: 'Deutsche Bank Park' },
  'vfb stuttgart': { baseOvr: 79, budget: 58, stadium: 'MHPArena' },
  // Francia & Portugal & Países Bajos
  'paris saint germain': { baseOvr: 86, budget: 150, stadium: 'Parc des Princes' },
  'olympique marseille': { baseOvr: 80, budget: 75, stadium: 'Orange Vélodrome' },
  'as monaco': { baseOvr: 80, budget: 72, stadium: 'Stade Louis-II' },
  'lille': { baseOvr: 79, budget: 60, stadium: 'Stade Pierre-Mauroy' },
  'lyon': { baseOvr: 79, budget: 62, stadium: 'Groupama Stadium' },
  'sporting cp': { baseOvr: 81, budget: 65, stadium: 'José Alvalade' },
  'benfica': { baseOvr: 81, budget: 70, stadium: 'Estádio da Luz' },
  'porto': { baseOvr: 80, budget: 60, stadium: 'Estádio do Dragão' },
  'ajax': { baseOvr: 79, budget: 58, stadium: 'Johan Cruyff ArenA' },
  'psv eindhoven': { baseOvr: 80, budget: 60, stadium: 'Philips Stadion' },
  'feyenoord': { baseOvr: 78, budget: 50, stadium: 'De Kuip' },
  'celtic': { baseOvr: 76, budget: 42, stadium: 'Celtic Park' },
  'rangers': { baseOvr: 75, budget: 38, stadium: 'Ibrox Stadium' },
};

// Medias reales curadas de figuras actuales (para que las estrellas siempre lideren su club)
const STAR_PLAYER_OVRS = {
  // España
  'kylian mbappe': [91, 93],
  'jude bellingham': [90, 94],
  'vinicius junior': [90, 93],
  'federico valverde': [88, 89],
  'thibaut courtois': [89, 89],
  'rodrygo': [86, 89],
  'eduardo camavinga': [84, 89],
  'aurelien tchouameni': [85, 88],
  'antonio rudiger': [86, 86],
  'trent alexander arnold': [86, 87],
  'dean huijsen': [81, 89],
  'arda guler': [82, 89],
  'lamine yamal': [89, 95],
  'pedri': [89, 92],
  'raphinha': [88, 88],
  'robert lewandowski': [87, 87],
  'dani olmo': [85, 87],
  'pau cubarsi': [83, 91],
  'gavi': [84, 90],
  'jules kounde': [85, 87],
  'frenkie de jong': [86, 86],
  'joan garcia': [83, 88],
  'fermin lopez': [82, 87],
  'alejandro balde': [83, 88],
  'marcus rashford': [82, 83],
  'marc andre ter stegen': [85, 85],
  'julian alvarez': [87, 90],
  'antoine griezmann': [85, 85],
  'jan oblak': [87, 87],
  'rodrigo de paul': [83, 83],
  'alexander sorloth': [83, 83],
  'pablo barrios': [82, 88],
  'nico williams': [86, 90],
  'unai simon': [84, 86],
  'oihan sancet': [83, 87],
  'martin zubimendi': [85, 88],
  'takefusa kubo': [82, 86],
  'isco': [83, 83],
  'giovani lo celso': [82, 82],
  'alex baena': [84, 87],
  // Inglaterra
  'mohamed salah': [89, 89],
  'virgil van dijk': [88, 88],
  'alisson': [88, 88],
  'alisson becker': [88, 88],
  'alexis mac allister': [86, 88],
  'florian wirtz': [89, 93],
  'alexander isak': [87, 89],
  'ryan gravenberch': [84, 88],
  'dominik szoboszlai': [84, 87],
  'hugo ekitike': [82, 88],
  'declan rice': [88, 90],
  'bukayo saka': [88, 91],
  'martin odegaard': [88, 89],
  'william saliba': [88, 90],
  'gabriel magalhaes': [86, 87],
  'david raya': [85, 86],
  'viktor gyokeres': [86, 88],
  'erling haaland': [91, 93],
  'rodri': { ovr: 90, pot: 90, club: 'manchester city', minAge: 26 },
  'phil foden': [87, 90],
  'bernardo silva': [86, 86],
  'ruben dias': [87, 87],
  'josko gvardiol': [85, 89],
  'omar marmoush': [84, 87],
  'gianluigi donnarumma': [88, 90],
  'cole palmer': [87, 91],
  'moises caicedo': [85, 88],
  'enzo fernandez': [84, 88],
  'bruno fernandes': [87, 87],
  'lisandro martinez': [84, 86],
  'bruno guimaraes': [85, 86],
  'sandro tonali': [84, 87],
  'emiliano martinez': [87, 87],
  'ollie watkins': [84, 84],
  'cristian romero': [85, 87],
  // Italia
  'lautaro martinez': [89, 90],
  'nicolo barella': [87, 88],
  'alessandro bastoni': [87, 90],
  'hakan calhanoglu': [86, 86],
  'marcus thuram': [85, 86],
  'yann sommer': [85, 85],
  'federico dimarco': [85, 86],
  'scott mctominay': [84, 85],
  'romelu lukaku': [83, 83],
  'kevin de bruyne': [87, 87],
  'rafael leao': [86, 89],
  'christian pulisic': [85, 86],
  'mike maignan': [87, 88],
  'tijjani reijnders': [85, 87],
  'kenan yildiz': [83, 90],
  'gleison bremer': [86, 87],
  'dusan vlahovic': [83, 86],
  'paulo dybala': [85, 85],
  'ademola lookman': [85, 86],
  'nico paz': [81, 89],
  // Alemania & Francia & Portugal
  'harry kane': [90, 90],
  'jamal musiala': [89, 93],
  'joshua kimmich': [87, 87],
  'michael olise': [86, 90],
  'luis diaz': [85, 85],
  'manuel neuer': [85, 85],
  'alphonso davies': [84, 87],
  'serhou guirassy': [84, 84],
  'gregor kobel': [86, 88],
  'ousmane dembele': [88, 88],
  'khvicha kvaratskhelia': [87, 89],
  'vitinha': [88, 90],
  'joao neves': [85, 91],
  'achraf hakimi': [87, 88],
  'marquinhos': [86, 86],
  'bradley barcola': [84, 89],
  'desire doue': [84, 91],
  'diogo costa': [85, 89],
  // América
  'lionel messi': [88, 88],
  'luis suarez': [78, 78],
  'neymar': [82, 82],
  'giorgian de arrascaeta': [81, 81],
  'pedro': { ovr: 81, pot: 81, club: 'flamengo', minAge: 25 },
  'gerson': { ovr: 81, pot: 82, minAge: 25 },
  'estevao': [81, 90],
  'thiago almada': [80, 84],
  'raphael veiga': [80, 80],
  'gustavo gomez': [79, 79],
  'rodrigo garro': [78, 81],
  'memphis depay': [79, 79],
  'franco armani': [78, 78],
  'marcos acuna': [78, 78],
  'german pezzella': [77, 77],
  'paulo diaz': [77, 77],
  'leandro paredes': [79, 79],
  'edinson cavani': [77, 77],
  'miguel merentiel': [77, 78],
  'kevin zenon': [77, 82],
  'adrian martinez': [78, 78],
  'juan nardoni': [77, 83],
  'james rodriguez': [78, 78],
  'sergio ramos': [78, 78],
  'sergio canales': [79, 79],
  'keylor navas': [77, 77],
  'heung min son': [84, 84],
  'thomas muller': [79, 79],
};

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchJson(url, timeoutMs = 12000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'LaMesa-FutbolManager/1.0',
        Accept: 'application/json',
      },
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function normalizeClubKey(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[.'’]/g, '')
    .replace(/\b(fc|cf|cd|ca|cs|sc|ud|sd|afc|sv|tsg|fsv|bsc|fk|sl|de|del|la)\b/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizePersonKey(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function slugify(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function seededHash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mapEspnPos(rawPos) {
  const abbr = String(rawPos?.abbreviation || rawPos?.name || '').toUpperCase();
  if (abbr === 'G' || abbr === 'GK' || abbr.includes('GOAL')) return 'GK';
  if (['D', 'DF', 'DEF', 'CB', 'LB', 'RB', 'WB'].includes(abbr) || abbr.includes('DEF')) return 'DEF';
  if (['F', 'FW', 'FWD', 'ST', 'CF', 'LW', 'RW', 'W'].includes(abbr) || abbr.includes('FORW') || abbr.includes('STRIK')) return 'FWD';
  return 'MID';
}

function ensureHex(c, fallback) {
  if (!c) return fallback;
  const clean = String(c).replace('#', '').trim();
  if (/^[0-9a-fA-F]{6}$/.test(clean)) return `#${clean.toUpperCase()}`;
  return fallback;
}

function extractAthleteStats(athlete) {
  let appearances = 0;
  let subIns = 0;
  let goals = 0;
  let assists = 0;

  const cats = athlete?.statistics?.splits?.categories || [];
  for (const cat of cats) {
    for (const s of cat.stats || []) {
      const v = Number(s.value) || 0;
      if (s.name === 'appearances') appearances = v;
      else if (s.name === 'subIns') subIns = v;
      else if (s.name === 'totalGoals') goals = v;
      else if (s.name === 'goalAssists') assists = v;
    }
  }
  const starts = Math.max(0, appearances - subIns);
  return { appearances, starts, goals, assists };
}

function lookupStarPlayer(name, clubName, age) {
  const key = normalizePersonKey(name);
  const entry = STAR_PLAYER_OVRS[key];
  if (!entry) return null;
  if (Array.isArray(entry)) return entry;
  if (entry.club && normalizeClubKey(clubName) !== entry.club) return null;
  if (entry.minAge && age < entry.minAge) return null;
  return [entry.ovr, entry.pot];
}

function computePlayerRatings({ name, clubName, pos, age, stats, clubBaseOvr }) {
  const star = lookupStarPlayer(name, clubName, age);
  if (star) {
    return { ovr: star[0], pot: Math.max(star[0], star[1]), score: star[0] + 20 };
  }

  const { appearances, starts, goals, assists } = stats;
  const h = seededHash(`${name}-${pos}`);
  const tinyJitter = (h % 3) - 1; // -1, 0, +1

  const playScore = starts * 2.2 + (appearances - starts) * 0.9 + goals * 1.4 + assists * 1.0;

  let ovr;
  if (age <= 20 && starts < 5) {
    ovr = clubBaseOvr - 11 + Math.min(4, Math.floor(appearances / 2)) + tinyJitter;
  } else if (age <= 21 && starts >= 5) {
    ovr = clubBaseOvr - 3 + Math.min(3, Math.floor(starts / 6)) + tinyJitter;
  } else if (starts >= 8 || appearances >= 12) {
    ovr = clubBaseOvr - 1 + Math.min(2, Math.floor((goals + assists) / 4)) + tinyJitter;
  } else if (appearances >= 3) {
    ovr = clubBaseOvr - 4 + tinyJitter;
  } else if (age >= 34) {
    ovr = clubBaseOvr - 5 + tinyJitter;
  } else {
    ovr = clubBaseOvr - 7 + tinyJitter;
  }

  ovr = Math.max(54, Math.min(clubBaseOvr + 1, Math.round(ovr)));

  const pot =
    age <= 20
      ? Math.min(clubBaseOvr + 4, ovr + 8 + (h % 5))
      : age <= 23
      ? Math.min(clubBaseOvr + 3, ovr + 3 + (h % 4))
      : ovr;

  return { ovr, pot, score: ovr + Math.min(10, playScore * 0.35) };
}

function lookupClubProfile(clubName, tierBaseOvr, tierNum) {
  const key = normalizeClubKey(clubName);
  const direct = CLUB_PROFILES[key];
  if (direct) return direct;

  const aliasMap = {
    'inter': 'internazionale',
    'inter milan': 'internazionale',
    'fc bayern munich': 'bayern munich',
    'bayern munchen': 'bayern munich',
    'psg': 'paris saint germain',
    'paris saint-germain': 'paris saint germain',
    'marseille': 'olympique marseille',
    'olympique de marsella': 'olympique marseille',
    'olympique lyonnais': 'lyon',
    'monaco': 'as monaco',
    'atletico de madrid': 'atletico madrid',
    'roma': 'as roma',
    'milan': 'ac milan',
    'fc porto': 'porto',
    'sl benfica': 'benfica',
    'psv': 'psv eindhoven',
    'los angeles fc': 'lafc',
    'inter miami cf': 'inter miami',
    'club america': 'america',
    'chivas guadalajara': 'guadalajara',
  };
  const aliased = aliasMap[key] ? CLUB_PROFILES[aliasMap[key]] : null;
  if (aliased) return aliased;

  const hashOffset = (seededHash(clubName) % 5) - 2;
  const baseOvr = Math.max(58, Math.min(84, tierBaseOvr + hashOffset));
  const budget = Math.max(
    tierNum === 1 ? 8 : 3,
    Math.round(Math.pow(1.135, baseOvr - 58) * (tierNum === 1 ? 1.8 : 1.1) * 10) / 10
  );
  return { baseOvr, budget, stadium: null };
}

async function fetchEspnDivision(slug) {
  const data = await fetchJson(
    `https://site.api.espn.com/apis/site/v2/sports/soccer/${slug}/teams?limit=100`
  );
  const teamsRaw = data?.sports?.[0]?.leagues?.[0]?.teams || [];
  if (!teamsRaw.length) return [];

  const teams = teamsRaw.map((entry) => {
    const t = entry.team || entry;
    return {
      espnId: String(t.id),
      name: t.displayName || t.name,
      shortName: (t.abbreviation || t.shortDisplayName || t.name).slice(0, 4).toUpperCase(),
      logo: t.logos?.[0]?.href || null,
      colors: [
        ensureHex(t.color, '#183A30'),
        ensureHex(t.alternateColor, '#FFFFFF'),
      ],
      stadium: t.venue?.fullName || null,
      rawPlayers: [],
    };
  });

  const batchSize = 8;
  for (let i = 0; i < teams.length; i += batchSize) {
    const batch = teams.slice(i, i + batchSize);
    await Promise.all(
      batch.map(async (team) => {
        const roster = await fetchJson(
          `https://site.api.espn.com/apis/site/v2/sports/soccer/${slug}/teams/${team.espnId}/roster`
        );
        const athletes = Array.isArray(roster?.athletes) ? roster.athletes : [];
        team.rawPlayers = athletes
          .filter((a) => a.fullName || a.displayName)
          .map((a) => ({
            name: a.fullName || a.displayName,
            pos: mapEspnPos(a.position),
            jersey: a.jersey ? Number(a.jersey) : null,
            age: Number(a.age) >= 16 && Number(a.age) <= 44 ? Number(a.age) : 24,
            nat: String(a.citizenship || '').slice(0, 3).toUpperCase() || null,
            stats: extractAthleteStats(a),
          }));
        if (!team.stadium && roster?.team?.venue?.fullName) {
          team.stadium = roster.team.venue.fullName;
        }
      })
    );
  }

  return teams;
}

async function fetchTsdbDivision(leagueName) {
  const data = await fetchJson(
    `https://www.thesportsdb.com/api/v1/json/3/search_all_teams.php?l=${encodeURIComponent(leagueName)}`
  );
  const raw = data?.teams || [];
  if (!Array.isArray(raw) || raw.length === 0) return [];

  return raw.map((t) => ({
    tsdbId: String(t.idTeam),
    name: t.strTeam,
    shortName: (t.strTeamShort || t.strTeam.replace(/[^A-Za-z]/g, '').slice(0, 3)).toUpperCase(),
    logo: t.strBadge || t.strTeamBadge || null,
    colors: [
      ensureHex(t.strColour1, '#183A30'),
      ensureHex(t.strColour2, '#FFFFFF'),
    ],
    stadium: t.strStadium || null,
    rawPlayers: [],
  }));
}

async function enrichMissingLogosWithTsdb(clubs) {
  const missing = clubs.filter((c) => !c.logo);
  for (const club of missing) {
    const data = await fetchJson(
      `https://www.thesportsdb.com/api/v1/json/3/searchteams.php?t=${encodeURIComponent(club.name)}`
    );
    const match = (data?.teams || []).find((t) => t.strSport === 'Soccer') || data?.teams?.[0];
    if (match) {
      club.logo = match.strBadge || match.strTeamBadge || club.logo;
      if (!club.stadium && match.strStadium) club.stadium = match.strStadium;
    }
    await sleep(160);
  }
}

function buildFreshDivisionClubs(countryCode, tierCfg, tierNum, fetchedTeams) {
  const defaultNat = countryCode.toUpperCase();
  const usedIds = new Set();

  const clubs = fetchedTeams.map((ft) => {
    const profile = lookupClubProfile(ft.name, tierCfg.baseOvr, tierNum);
    let clubId = `${countryCode}-${slugify(ft.name)}`;
    if (usedIds.has(clubId)) clubId = `${clubId}-${ft.espnId || ft.tsdbId || usedIds.size}`;
    usedIds.add(clubId);

    const seenPlayers = new Set();
    const ratedPlayers = [];
    for (const rp of ft.rawPlayers || []) {
      const pKey = normalizePersonKey(rp.name);
      if (!pKey || seenPlayers.has(pKey)) continue;
      seenPlayers.add(pKey);

      const { ovr, pot, score } = computePlayerRatings({
        name: rp.name,
        clubName: ft.name,
        pos: rp.pos,
        age: rp.age,
        stats: rp.stats || { appearances: 0, starts: 0, goals: 0, assists: 0 },
        clubBaseOvr: profile.baseOvr,
      });

      ratedPlayers.push({
        id: `${clubId}-p${ratedPlayers.length}`,
        name: rp.name,
        pos: rp.pos || 'MID',
        jersey: rp.jersey || null,
        age: rp.age || 24,
        nat: rp.nat || defaultNat,
        ovr,
        pot,
        _score: score,
      });
    }

    ratedPlayers.sort((a, b) => b.ovr - a.ovr || b._score - a._score);
    const withRoles = assignBalancedRolesToPlayers(ratedPlayers.slice(0, 28), clubId);
    const cleanPlayers = withRoles.map(({ _score, id, ...rest }) => rest);

    return {
      id: clubId,
      name: ft.name,
      shortName: ft.shortName,
      logo: ft.logo || null,
      colors: ft.colors,
      stadium: profile.stadium || ft.stadium || `Estadio ${ft.name}`,
      budget: profile.budget,
      prestige: profile.baseOvr + 4,
      baseOvr: profile.baseOvr,
      players: cleanPlayers,
    };
  });

  clubs.sort((a, b) => b.baseOvr - a.baseOvr || a.name.localeCompare(b.name));
  return clubs;
}

function loadExistingCountry(code) {
  const p = path.join(COUNTRIES_DIR, `${code}.json`);
  if (!fs.existsSync(p)) return null;
  try {
    return JSON.parse(fs.readFileSync(p, 'utf8'));
  } catch {
    return null;
  }
}

async function syncTier(countryCode, tierCfg, tierNum, existingDiv) {
  let fetched = [];
  for (const slug of tierCfg.espnSlugs || []) {
    const res = await fetchEspnDivision(slug);
    if (res.length >= 6) {
      fetched = res;
      break;
    }
  }

  if (fetched.length < 6) {
    for (const tsdbName of tierCfg.tsdbLeagues || []) {
      const res = await fetchTsdbDivision(tsdbName);
      if (res.length >= 6) {
        fetched = res;
        break;
      }
    }
  }

  let clubs;
  if (fetched.length >= 6) {
    clubs = buildFreshDivisionClubs(countryCode, tierCfg, tierNum, fetched);
  } else {
    clubs = (existingDiv?.clubs || []).map((c) => ({ ...c }));
  }

  await enrichMissingLogosWithTsdb(clubs);

  return {
    id: tierCfg.id,
    name: tierCfg.name,
    tier: tierNum,
    ...(tierNum === 1
      ? {
          relegationDirect: tierCfg.relegationDirect,
          continentalSpots: tierCfg.continentalSpots,
        }
      : {
          promotionDirect: tierCfg.promotionDirect,
          promotionPlayoff: tierCfg.promotionPlayoff,
        }),
    clubs,
  };
}

function hydrateRolesLocally() {
  if (!fs.existsSync(COUNTRIES_DIR)) return;
  const files = fs.readdirSync(COUNTRIES_DIR).filter((f) => f.endsWith('.json'));
  let updatedPlayers = 0;

  for (const file of files) {
    const filePath = path.join(COUNTRIES_DIR, file);
    const country = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    for (const divKey of ['tier1', 'tier2']) {
      const div = country[divKey];
      if (!div?.clubs) continue;
      for (const club of div.clubs) {
        const temp = (club.players || []).map((p, idx) => ({
          ...p,
          id: p.id || `${club.id}-p${idx}`,
        }));
        const withRoles = assignBalancedRolesToPlayers(temp, club.id);
        club.players = withRoles.map(({ id, _explicitRole, ...rest }) => rest);
        updatedPlayers += club.players.length;
      }
    }
    fs.writeFileSync(filePath, JSON.stringify(country, null, 2), 'utf8');
  }
  console.log(`Roles hidratados en ${files.length} países (${updatedPlayers} jugadores).`);
}

async function main() {
  if (process.argv.includes('--hydrate-roles')) {
    hydrateRolesLocally();
    return;
  }
  fs.mkdirSync(COUNTRIES_DIR, { recursive: true });
  const indexCountries = [];
  let totalClubs = 0;
  let totalWithLogo = 0;
  let totalPlayers = 0;

  for (const cfg of COUNTRY_CONFIGS) {
    const existing = loadExistingCountry(cfg.code);
    console.log(`Sincronizando ${cfg.flag} ${cfg.name}...`);

    const tier1 = await syncTier(cfg.code, cfg.tier1, 1, existing?.tier1);
    const tier2 = await syncTier(cfg.code, cfg.tier2, 2, existing?.tier2);

    // Evitar clubes duplicados si un equipo de 2ª (respaldo) ya ascendió a 1ª en 2026/27
    const t1Ids = new Set(tier1.clubs.map((c) => c.id));
    const t1Names = new Set(tier1.clubs.map((c) => normalizeClubKey(c.name)));
    tier2.clubs = tier2.clubs.filter(
      (c) => !t1Ids.has(c.id) && !t1Names.has(normalizeClubKey(c.name))
    );

    if (tier1.clubs.length < 6 || tier2.clubs.length < 6) {
      console.log(`  -> Omitido ${cfg.name}`);
      continue;
    }

    const countryPayload = {
      code: cfg.code,
      name: cfg.name,
      continent: cfg.continent,
      flag: cfg.flag,
      tier1,
      tier2,
    };

    fs.writeFileSync(
      path.join(COUNTRIES_DIR, `${cfg.code}.json`),
      JSON.stringify(countryPayload, null, 2),
      'utf8'
    );

    const allClubs = [...tier1.clubs, ...tier2.clubs];
    const logos = allClubs.filter((c) => Boolean(c.logo)).length;
    const players = allClubs.reduce((s, c) => s + (c.players?.length || 0), 0);
    totalClubs += allClubs.length;
    totalWithLogo += logos;
    totalPlayers += players;

    console.log(
      `  -> OK: ${tier1.clubs.length} en 1ª + ${tier2.clubs.length} en 2ª | ${logos}/${allClubs.length} escudos | ${players} jugadores 2026/27`
    );

    indexCountries.push({
      code: cfg.code,
      name: cfg.name,
      continent: cfg.continent,
      flag: cfg.flag,
      tier1: {
        id: tier1.id,
        name: tier1.name,
        clubCount: tier1.clubs.length,
        relegationDirect: tier1.relegationDirect,
        continentalSpots: tier1.continentalSpots,
      },
      tier2: {
        id: tier2.id,
        name: tier2.name,
        clubCount: tier2.clubs.length,
        promotionDirect: tier2.promotionDirect,
        promotionPlayoff: tier2.promotionPlayoff,
      },
    });
  }

  const indexPayload = {
    version: 3,
    source: 'espn-2026-27-clean',
    updatedAt: new Date().toISOString().slice(0, 10),
    countries: indexCountries,
  };
  fs.writeFileSync(path.join(OUT_DIR, 'index.json'), JSON.stringify(indexPayload, null, 2), 'utf8');

  console.log('');
  console.log(
    `RESUMEN FINAL: ${indexCountries.length} países | ${totalClubs} clubes (${totalWithLogo} con escudo) | ${totalPlayers} jugadores 2026/27.`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
