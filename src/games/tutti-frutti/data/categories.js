export const DEFAULT_CATEGORIES = [
  {
    id: 'nombre',
    label: 'Nombre',
    placeholder: 'Ej: Mateo, Sofía...',
    defaultSelected: true,
  },
  {
    id: 'pais_ciudad',
    label: 'País o Ciudad',
    placeholder: 'Ej: Mendoza, Japón...',
    defaultSelected: true,
  },
  {
    id: 'animal',
    label: 'Animal',
    placeholder: 'Ej: Puma, Jirafa...',
    defaultSelected: true,
  },
  {
    id: 'comida',
    label: 'Comida',
    placeholder: 'Ej: Milanesa, Tacos...',
    defaultSelected: true,
  },
  {
    id: 'objeto',
    label: 'Objeto',
    placeholder: 'Ej: Lámpara, Reloj...',
    defaultSelected: true,
  },
  {
    id: 'pelicula_serie',
    label: 'Película o Serie',
    placeholder: 'Ej: Matrix, Friends...',
    defaultSelected: true,
  },
  {
    id: 'color',
    label: 'Color',
    placeholder: 'Ej: Turquesa, Carmesí...',
    defaultSelected: false,
  },
  {
    id: 'profesion',
    label: 'Profesión',
    placeholder: 'Ej: Arquitecto, Chef...',
    defaultSelected: false,
  },
  {
    id: 'fruta_verdura',
    label: 'Fruta o Verdura',
    placeholder: 'Ej: Mango, Espinaca...',
    defaultSelected: false,
  },
  {
    id: 'marca',
    label: 'Marca',
    placeholder: 'Ej: Nike, Sony...',
    defaultSelected: false,
  },
  {
    id: 'deporte',
    label: 'Deporte',
    placeholder: 'Ej: Tenis, Natación...',
    defaultSelected: false,
  },
  {
    id: 'famoso',
    label: 'Famoso o Artista',
    placeholder: 'Ej: Messi, Shakira...',
    defaultSelected: false,
  },
];

export const STANDARD_LETTERS = [
  'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'L',
  'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V',
];

export const HARD_LETTERS = ['K', 'W', 'X', 'Y', 'Z'];

export const ALL_LETTERS = [...STANDARD_LETTERS, ...HARD_LETTERS].sort();
