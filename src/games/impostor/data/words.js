export const IMPOSTOR_CATEGORIES = [
  {
    id: 'lugares',
    label: 'Lugares',
    words: [
      'Aeropuerto',
      'Hospital',
      'Submarino',
      'Estadio de fútbol',
      'Museo',
      'Supermercado',
      'Estación espacial',
      'Casino',
      'Cine',
      'Parque de diversiones',
      'Biblioteca',
      'Zoológico',
      'Crucero',
      'Gimnasio',
      'Restaurante',
      'Playa',
      'Circo',
      'Peluquería',
    ],
  },
  {
    id: 'comidas',
    label: 'Comidas y Bebidas',
    words: [
      'Asado',
      'Pizza',
      'Sushi',
      'Empanada',
      'Helado',
      'Milanesa',
      'Tacos',
      'Paella',
      'Mate',
      'Hamburguesa',
      'Lasagna',
      'Medialuna',
      'Choripán',
      'Flan con dulce de leche',
      'Ramen',
      'Churros',
      'Locro',
      'Ceviche',
    ],
  },
  {
    id: 'deportes',
    label: 'Deportes y Juegos',
    words: [
      'Fútbol',
      'Tenis',
      'Básquet',
      'Natación',
      'Boxeo',
      'Ajedrez',
      'Pádel',
      'Fórmula 1',
      'Rugby',
      'Vóley',
      'Golf',
      'Skate',
      'Ping pong',
      'Ciclismo',
      'Truco',
      'Maratón',
    ],
  },
  {
    id: 'objetos',
    label: 'Objetos cotidianos',
    words: [
      'Paraguas',
      'Heladera',
      'Auriculares',
      'Bicicleta',
      'Reloj despertador',
      'Espejo',
      'Llave',
      'Microondas',
      'Guitarra',
      'Mochila',
      'Televisor',
      'Lámpara',
      'Cámara de fotos',
      'Sartén',
      'Control remoto',
      'Brújula',
    ],
  },
  {
    id: 'profesiones',
    label: 'Profesiones',
    words: [
      'Bombero',
      'Astronauta',
      'Chef',
      'Detective',
      'Piloto de avión',
      'Mago',
      'Veterinario',
      'Arquitecto',
      'Fotógrafo',
      'Periodista',
      'Árbitro',
      'Dentista',
      'Músico',
      'Carpintero',
      'Buzo',
      'Programador',
    ],
  },
  {
    id: 'cultura',
    label: 'Personajes y Cultura',
    words: [
      'Lionel Messi',
      'Batman',
      'Spider-Man',
      'Harry Potter',
      'Sherlock Holmes',
      'Darth Vader',
      'Shakira',
      'Mario Bros',
      'Homero Simpson',
      'Pikachu',
      'Drácula',
      'Cleopatra',
      'Diego Maradona',
      'Wonder Woman',
      'Pirata',
      'Supermán',
    ],
  },
];

export function pickImpostorWord(categoryIds = []) {
  const validCats = IMPOSTOR_CATEGORIES.filter((c) =>
    Array.isArray(categoryIds) && categoryIds.length > 0
      ? categoryIds.includes(c.id)
      : true
  );
  const pool = validCats.length > 0 ? validCats : IMPOSTOR_CATEGORIES;
  const cat = pool[Math.floor(Math.random() * pool.length)];
  const word = cat.words[Math.floor(Math.random() * cat.words.length)];
  return {
    categoryId: cat.id,
    categoryLabel: cat.label,
    word,
  };
}

export function normalizeImpostorWord(text) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
