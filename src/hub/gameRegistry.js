import { lazy } from 'react';

const TuttiFruttiGame = lazy(() =>
  import('../games/tutti-frutti/TuttiFruttiGame').then((m) => ({
    default: m.TuttiFruttiGame,
  }))
);
const QuienSoyGame = lazy(() =>
  import('../games/quien-soy/QuienSoyGame').then((m) => ({
    default: m.QuienSoyGame,
  }))
);
const MonopolyGame = lazy(() =>
  import('../games/monopoly/MonopolyGame').then((m) => ({
    default: m.MonopolyGame,
  }))
);
const AdivinaPeliculaGame = lazy(() =>
  import('../games/adivina-pelicula/AdivinaPeliculaGame').then((m) => ({
    default: m.AdivinaPeliculaGame,
  }))
);
const DtLigaGame = lazy(() =>
  import('../games/dt-liga/DtLigaGame').then((m) => ({
    default: m.DtLigaGame,
  }))
);
const ImpostorGame = lazy(() =>
  import('../games/impostor/ImpostorGame').then((m) => ({
    default: m.ImpostorGame,
  }))
);
const AdivinaFutbolistaGame = lazy(() =>
  import('../games/adivina-futbolista/AdivinaFutbolistaGame').then((m) => ({
    default: m.AdivinaFutbolistaGame,
  }))
);

export const GAME_REGISTRY = [
  {
    id: 'tutti-frutti',
    title: 'Tutti Frutti (Basta)',
    subtitle:
      'Ruleta de letras, categorías personalizables, modo pasa y juega entre amigos y Bots con vocabulario en español.',
    players: '2 a 6 jugadores',
    duration: '10–15 min',
    supportsBots: true,
    status: 'playable',
    accent: 'bermellon',
    tag: 'Listo para jugar',
    component: TuttiFruttiGame,
    rules: [
      'Cada ronda comienza sorteando una letra en la ruleta.',
      'Cada jugador completa las categorías elegidas con palabras que empiecen con esa letra antes de que se acabe el tiempo.',
      'Si terminás antes, tocá "¡BASTA!" para cerrar tu turno.',
      'Palabra válida única: +10 puntos. Palabra válida repetida por dos o más jugadores: +5 puntos. Vacía o incorrecta: 0 puntos.',
      'En la pantalla de revisión grupal pueden aprobar o rechazar respuestas dudosas y los puntajes se recalculan solos.',
    ],
  },
  {
    id: 'quien-soy',
    title: '¿Quién Soy?',
    subtitle:
      'Mazo ampliado a 162 personajes en 6 categorías. Jugá en grupo (Clásico o Ráfaga) o de a 1 en Modo Adivinador.',
    players: '1 a 8 jugadores',
    duration: '10–15 min',
    supportsBots: false,
    status: 'playable',
    accent: 'gold',
    tag: 'Listo para jugar · 3 modos',
    component: QuienSoyGame,
    rules: [
      'Modo Clásico en grupo: el resto ve la tarjeta secreta y responde con Sí o No. Podés pedir hasta 3 pistas (-20 pts cada una) y sumás hasta 100 puntos al adivinar.',
      'Modo Ráfaga contrarreloj: el grupo te da pistas rápidas durante 45s, 60s o 90s mientras pasás o acertás tarjetas (+10 pts por acierto).',
      'Modo Adivinador (1 jugador): hacé 18 preguntas automáticas de Sí o No gratis, destrabá hasta 4 pistas progresivas (incluidas las letras ocultas) y respondé escribiendo o con 4 opciones múltiples. Podés activar el Modo Misterio (+20 pts) y sumar +10 pts por racha.',
      'En el modo Clásico también podés activar la asignación manual para inventar los personajes entre amigos.',
    ],
  },
  {
    id: 'el-impostor',
    title: 'El Impostor',
    subtitle:
      'Todos reciben la misma palabra secreta excepto uno o dos impostores. Rondas de pistas, debate y votación grupal.',
    players: '3 a 10 jugadores',
    duration: '10 min',
    supportsBots: false,
    status: 'playable',
    accent: 'felt',
    tag: 'Nuevo · Party Game',
    component: ImpostorGame,
    rules: [
      'Al empezar la ronda todos ven su rol en secreto: los inocentes conocen la palabra secreta y el impostor solo ve la categoría (si está activada).',
      'Por turnos (en vivo o enviando pista en sala online), cada jugador da 1 pista relacionada sin regalar la respuesta.',
      'El grupo debate y vota quién cree que está mintiendo.',
      'Si expulsan a un inocente o hay empate, gana el Impostor. Si atrapan al último impostor, tiene 1 último intento de adivinar la palabra secreta para robar la partida.',
    ],
  },
  {
    id: 'monopoly',
    title: 'Monopoly — La Gran Ciudad',
    subtitle:
      'Tablero completo de 28 casillas con calles, estaciones, servicios, Suerte y Destino, casas, hoteles, hipotecas y Bots IA.',
    players: '2 a 4 jugadores',
    duration: '15–30 min',
    supportsBots: true,
    status: 'playable',
    accent: 'felt',
    tag: 'Listo para jugar · Tablero',
    component: MonopolyGame,
    rules: [
      'Cada jugador arranca con $1.500 (o $1.200 en modo rápido) y avanza lanzando 2 dados.',
      'Si pasás por la Salida cobrás $200. Si sacás dobles volvés a tirar (3 dobles seguidos te mandan a la Cárcel).',
      'Al caer en una calle, estación o servicio libre podés comprarlo; si pertenece a otro jugador pagás el alquiler.',
      'Cuando juntás todas las calles de un mismo color, duplicás el alquiler base y podés construir hasta 4 casas y 1 Hotel tocando tus propiedades.',
      'Si te quedás con saldo negativo podés vender casas o hipotecar propiedades; si no alcanzás a cubrirlo caés en bancarrota.',
    ],
  },
  {
    id: 'adivina-pelicula',
    title: 'Adiviná la Película o Serie',
    subtitle:
      'Descifrá 100 películas y 40 series (clásicos y estrenos actuales) por sus emojis y pistas progresivas en Cine Pistas, Ráfaga o Mímica.',
    players: '1 a 8 jugadores',
    duration: '10–15 min',
    supportsBots: false,
    status: 'playable',
    accent: 'bermellon',
    tag: 'Listo para jugar · 3 modos',
    component: AdivinaPeliculaGame,
    rules: [
      'Cine Pistas (1 a 8 jugadores): arrancás viendo los emojis y podés destrabar hasta 5 pistas progresivas (sinopsis, año/género, director/personajes y letras). Cada pista extra resta 20 puntos de los 100 iniciales.',
      'Podés elegir entre escribir el título (acepta español e inglés, con hasta 3 intentos) o responder con 4 opciones múltiples.',
      'Ráfaga de Emojis: acertá la mayor cantidad posible antes de que se acabe el reloj (+10 pts por acierto y +5 pts bonus desde racha de 3).',
      'Mímica en Grupo: pantalla de privacidad para actuar o describir la película secreta sin nombrar el título (+10 pts por acierto del grupo).',
      'En salas Online todos compiten a la vez por descubrir la misma película: quien acierta primero suma hasta +20 puntos extra por rapidez.',
    ],
  },
  {
    id: 'adivina-futbolista',
    title: 'Adiviná el Futbolista',
    subtitle:
      'Reto Diario estilo Wordle, Modo Infinito y salas Online con jugadores reales de 13 ligas de América y Europa.',
    players: '1 a 8 jugadores',
    duration: '5–10 min',
    supportsBots: false,
    status: 'playable',
    accent: 'gold',
    tag: 'Reto Diario · 13 Ligas',
    component: AdivinaFutbolistaGame,
    rules: [
      'Tenés 6 intentos para descubrir al futbolista secreto entre las 13 ligas reales de América y Europa.',
      'Cada intento compara nacionalidad, liga, club, posición, edad y valoración (verde = exacto, amarillo = cerca con flechas ↑/↓).',
      'En el Reto Diario todos juegan por el mismo futbolista del día y pueden publicar su puntaje en el Ranking Global o copiar el resumen en emojis.',
      'En salas Online de 2 a 8 jugadores compiten por rondas contra el mismo jugador secreto.',
    ],
  },
  {
    id: 'dt-liga',
    title: 'DT de Liga — Fútbol Manager',
    subtitle:
      'Simulador estilo PC Fútbol con clubes y jugadores reales de América y Europa en 1ª y 2ª División, ascensos, mercado global y partidos en vivo.',
    players: '1 a 8 jugadores',
    duration: '15–40 min',
    supportsBots: true,
    status: 'playable',
    accent: 'felt',
    tag: '1ª y 2ª División',
    component: DtLigaGame,
    rules: [
      'Elegí un club real de 13 países de América y Europa en Primera o Segunda División.',
      'Armá tu 11 titular en la pizarra táctica (formación, mentalidad y presión) cuidando energía, sanciones y lesiones.',
      'Dirigí cada partido minuto a minuto en vivo con cambios en caliente o simulá la fecha rápida.',
      'Comprá y vendé jugadores en el Mercado Global de América y Europa. Al final de la temporada hay ascensos directos, Reducido en 2ª y descensos.',
      'En salas Online de 2 a 8 amigos cada uno dirige un club distinto de la misma división y todos simulan la fecha juntos.',
    ],
  },
  {
    id: 'uno-ocho-loco',
    title: 'UNO / Ocho Loco',
    subtitle:
      'Cartas especiales (+2, Reversa, Salta, Comodín), partidas contra Bots y grito de ¡UNO! con penalización.',
    players: '2 a 4 jugadores',
    duration: '10–20 min',
    supportsBots: true,
    status: 'coming_soon',
    accent: 'gold',
    tag: 'Próximamente en el Salón',
    rules: [],
  },
  {
    id: 'codigo-secreto',
    title: 'Código Secreto',
    subtitle:
      'Dos equipos compiten en un tablero de 25 palabras usando pistas de una sola palabra de su capitán.',
    players: '4 a 8 jugadores',
    duration: '15–25 min',
    supportsBots: false,
    status: 'coming_soon',
    accent: 'felt',
    tag: 'Próximamente en el Salón',
    rules: [],
  },
];
