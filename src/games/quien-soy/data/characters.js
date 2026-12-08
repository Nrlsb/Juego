import { FAMOSOS_CHARACTERS } from './categories/famosos.js';
import { CINE_SERIES_CHARACTERS } from './categories/cineSeries.js';
import { DEPORTES_CHARACTERS } from './categories/deportes.js';
import { ANIMALES_CHARACTERS } from './categories/animales.js';
import { FICCION_CHARACTERS } from './categories/ficcion.js';
import { OBJETOS_PROFESIONES_CHARACTERS } from './categories/objetosProfesiones.js';

export const CHARACTER_CATEGORIES = [
  { id: 'famosos', label: 'Famosos y Música' },
  { id: 'cine_series', label: 'Cine y Series' },
  { id: 'deportes', label: 'Deportes' },
  { id: 'animales', label: 'Animales' },
  { id: 'ficcion', label: 'Ficción y Animación' },
  { id: 'objetos_profesiones', label: 'Objetos y Profesiones' },
];

export const SOLO_QUESTION_GROUPS = [
  { id: 'identidad', label: 'Identidad' },
  { id: 'origen', label: 'Origen y época' },
  { id: 'mundo', label: 'Rubro y rasgos' },
  { id: 'nombre', label: 'Nombre' },
];

export const SOLO_QUESTIONS = [
  // Identidad (5)
  {
    id: 'q_real',
    group: 'identidad',
    label: '¿Existo en la vida real (no soy de ficción)?',
    shortLabel: 'Real',
    trait: 'isReal',
  },
  {
    id: 'q_person',
    group: 'identidad',
    label: '¿Soy una persona o personaje humano?',
    shortLabel: 'Persona',
    trait: 'isPerson',
  },
  {
    id: 'q_animal',
    group: 'identidad',
    label: '¿Soy un animal o criatura?',
    shortLabel: 'Animal/Criatura',
    trait: 'isAnimal',
  },
  {
    id: 'q_object',
    group: 'identidad',
    label: '¿Soy un objeto o una profesión?',
    shortLabel: 'Objeto o profesión',
    trait: 'isObject',
  },
  {
    id: 'q_woman',
    group: 'identidad',
    label: '¿Soy mujer o personaje femenino?',
    shortLabel: 'Femenino',
    trait: 'isWoman',
  },

  // Origen y época (6)
  {
    id: 'q_arg',
    group: 'origen',
    label: '¿Soy argentino/a o muy propio de Argentina?',
    shortLabel: 'Argentina',
    trait: 'fromArgentina',
  },
  {
    id: 'q_latam',
    group: 'origen',
    label: '¿Tengo origen o fuerte vínculo con Latinoamérica?',
    shortLabel: 'Latinoamérica',
    trait: 'fromLatam',
  },
  {
    id: 'q_europe',
    group: 'origen',
    label: '¿Tengo origen o fuerte vínculo con Europa?',
    shortLabel: 'Europa',
    trait: 'fromEurope',
  },
  {
    id: 'q_na',
    group: 'origen',
    label: '¿Tengo origen o fuerte vínculo con EE.UU. o Canadá?',
    shortLabel: 'EE.UU. / Canadá',
    trait: 'fromNorthAmerica',
  },
  {
    id: 'q_hist',
    group: 'origen',
    label: '¿Mi fama principal u origen es anterior al año 2000?',
    shortLabel: 'Clásico (pre-2000)',
    trait: 'isHistorical',
  },
  {
    id: 'q_everyday',
    group: 'origen',
    label: '¿Me ves o usás en la vida cotidiana?',
    shortLabel: 'Cotidiano',
    trait: 'isEveryday',
  },

  // Rubro y rasgos (5)
  {
    id: 'q_ent',
    group: 'mundo',
    label: '¿Tengo relación con cine, series, TV o videojuegos?',
    shortLabel: 'Cine/TV/Juegos',
    trait: 'fromEntertainment',
  },
  {
    id: 'q_sports',
    group: 'mundo',
    label: '¿Tengo relación con el deporte?',
    shortLabel: 'Deportes',
    trait: 'fromSports',
  },
  {
    id: 'q_music',
    group: 'mundo',
    label: '¿Tengo relación con la música?',
    shortLabel: 'Música',
    trait: 'fromMusic',
  },
  {
    id: 'q_animated',
    group: 'mundo',
    label: '¿Pertenezco a dibujos animados, cómics, animé o videojuegos?',
    shortLabel: 'Animación/Cómic',
    trait: 'isAnimated',
  },
  {
    id: 'q_powers',
    group: 'mundo',
    label: '¿Tengo poderes, magia o habilidades sobrenaturales?',
    shortLabel: 'Con poderes',
    trait: 'hasSuperpowers',
  },

  // Nombre (2)
  {
    id: 'q_multiword',
    group: 'nombre',
    label: '¿Mi nombre tiene más de una palabra?',
    shortLabel: '+1 palabra',
    dynamic: 'multiword',
  },
  {
    id: 'q_first_half',
    group: 'nombre',
    label: '¿Mi nombre empieza entre la A y la M?',
    shortLabel: 'Empieza A–M',
    dynamic: 'firstHalfAZ',
  },
];

export const CHARACTERS = [
  ...FAMOSOS_CHARACTERS,
  ...CINE_SERIES_CHARACTERS,
  ...DEPORTES_CHARACTERS,
  ...ANIMALES_CHARACTERS,
  ...FICCION_CHARACTERS,
  ...OBJETOS_PROFESIONES_CHARACTERS,
];
