export const MOVIE_CATEGORIES = [
  { id: 'accion_aventura', label: 'Acción y Aventura' },
  { id: 'ciencia_ficcion', label: 'Ciencia Ficción y Fantasía' },
  { id: 'animacion', label: 'Animación y Familia' },
  { id: 'drama_clasicos', label: 'Drama y Clásicos' },
  { id: 'comedia_suspenso', label: 'Comedia y Suspenso' },
  { id: 'cine_hispano', label: 'Argentino y en Español' },
];

export const MOVIES = [
  // 1. Acción y Aventura (10)
  {
    id: 'jurassic-park',
    title: 'Parque Jurásico',
    aliases: ['Jurassic Park'],
    category: 'accion_aventura',
    year: 1993,
    genre: 'Aventura · Ciencia ficción',
    emojis: '🦖 🦕 🚁 🧬 🌴',
    synopsis:
      'Un parque temático en una isla remota sale terriblemente mal cuando fallan las cercas de seguridad.',
    director: 'Steven Spielberg',
    castOrCharacters: 'Alan Grant, Ellie Sattler e Ian Malcolm',
    trivia:
      'El rugido del T-Rex se creó mezclando sonidos de elefante bebé, tigre y caimán.',
  },
  {
    id: 'indiana-jones',
    title: 'Indiana Jones: Los Cazadores del Arca Perdida',
    aliases: [
      'Indiana Jones',
      'Los Cazadores del Arca Perdida',
      'En Busca del Arca Perdida',
      'Raiders of the Lost Ark',
    ],
    category: 'accion_aventura',
    year: 1981,
    genre: 'Aventura · Acción',
    emojis: '🤠 🐍 🪨 📜 🏺',
    synopsis:
      'Un arqueólogo con látigo recorre el mundo buscando una reliquia sagrada antes de que caiga en manos enemigas.',
    director: 'Steven Spielberg',
    castOrCharacters: 'Harrison Ford como el Dr. Henry Jones Jr.',
    trivia:
      'La escena en la que dispara con cansancio a un espadachín fue improvisada por una indisposición física de Harrison Ford.',
  },
  {
    id: 'duro-de-matar',
    title: 'Duro de Matar',
    aliases: ['Die Hard', 'La Jungla de Cristal'],
    category: 'accion_aventura',
    year: 1988,
    genre: 'Acción · Suspenso',
    emojis: '🏢 💥 🎄 🔫 🦶',
    synopsis:
      'Un policía de Nueva York visita a su familia en Nochebuena y queda atrapado en un rascacielos tomado por asaltantes.',
    director: 'John McTiernan',
    castOrCharacters: 'Bruce Willis como John McClane y Alan Rickman',
    trivia:
      'Muchos cinéfilos la consideran un clásico navideño por su ambientación en una fiesta de fin de año.',
  },
  {
    id: 'gladiador',
    title: 'Gladiador',
    aliases: ['Gladiator', 'El Gladiador'],
    category: 'accion_aventura',
    year: 2000,
    genre: 'Acción · Épica histórica',
    emojis: '⚔️ 🛡️ 🏛️ 🦁 🌾',
    synopsis:
      'Un general romano traicionado sobrevive como esclavo y lucha en la arena para vengar a su familia.',
    director: 'Ridley Scott',
    castOrCharacters: 'Russell Crowe como Máximo Décimo Meridio y Joaquin Phoenix',
    trivia:
      'Ganó 5 premios Óscar, incluyendo Mejor Película y Mejor Actor para Russell Crowe.',
  },
  {
    id: 'piratas-del-caribe',
    title: 'Piratas del Caribe: La Maldición del Perla Negra',
    aliases: [
      'Piratas del Caribe',
      'Pirates of the Caribbean',
      'La Maldición del Perla Negra',
    ],
    category: 'accion_aventura',
    year: 2003,
    genre: 'Aventura · Fantasía',
    emojis: '🏴‍☠️ ⛵ 🧭 💀 🪙',
    synopsis:
      'Un excéntrico capitán sin barco se alía con un herrero para rescatar a la hija del gobernador y romper una maldición lunar.',
    director: 'Gore Verbinski',
    castOrCharacters: 'Johnny Depp como Jack Sparrow, Orlando Bloom y Keira Knightley',
    trivia:
      'El proyecto nació inspirado en una atracción clásica de los parques de Disney.',
  },
  {
    id: 'mad-max-furia',
    title: 'Mad Max: Furia en el Camino',
    aliases: ['Mad Max', 'Mad Max Fury Road', 'Furia en el Camino'],
    category: 'accion_aventura',
    year: 2015,
    genre: 'Acción · Postapocalíptico',
    emojis: '🔥 🚚 🎸 🏜️ ⛽',
    synopsis:
      'En un desierto sin agua, una emperatriz rebelde escapa en un camión blindado junto a un solitario errante.',
    director: 'George Miller',
    castOrCharacters: 'Charlize Theron como Furiosa y Tom Hardy como Max',
    trivia:
      'Más del 80% de las explosiones y acrobacias se filmaron de forma práctica en el desierto de Namibia.',
  },
  {
    id: 'mision-imposible',
    title: 'Misión Imposible',
    aliases: ['Mission Impossible', 'Mission: Impossible'],
    category: 'accion_aventura',
    year: 1996,
    genre: 'Acción · Espionaje',
    emojis: '🕶️ 💣 🪢 💻 🎭',
    synopsis:
      'Un agente secreto es acusado de traición tras una misión fallida y debe infiltrarse en una bóveda suspendido de un cable.',
    director: 'Brian De Palma',
    castOrCharacters: 'Tom Cruise como Ethan Hunt y Jean Reno',
    trivia:
      'Tom Cruise golpeó el suelo varias veces filmando la escena del cable hasta equilibrar su peso con monedas en los zapatos.',
  },
  {
    id: 'top-gun',
    title: 'Top Gun',
    aliases: ['Top Gun: Pasión y Gloria'],
    category: 'accion_aventura',
    year: 1986,
    genre: 'Acción · Drama',
    emojis: '✈️ 🕶️ 🏍️ 🏐 🔥',
    synopsis:
      'Un piloto naval temerario ingresa a una academia de élite donde compite por ser el mejor de su promoción.',
    director: 'Tony Scott',
    castOrCharacters: 'Tom Cruise como Maverick y Val Kilmer como Iceman',
    trivia:
      'Su canción principal, "Take My Breath Away", ganó el Óscar a Mejor Canción Original.',
  },
  {
    id: 'john-wick',
    title: 'John Wick',
    aliases: ['Otro Día para Matar'],
    category: 'accion_aventura',
    year: 2014,
    genre: 'Acción · Neo-noir',
    emojis: '🐶 🚗 🤵 🔫 🪙',
    synopsis:
      'Un exasesino a sueldo sale de su retiro luego de que unos delincuentes le roben el auto y le arrebaten el último recuerdo de su esposa.',
    director: 'Chad Stahelski',
    castOrCharacters: 'Keanu Reeves y Willem Dafoe',
    trivia:
      'Keanu Reeves realizó personalmente alrededor del 90% de sus escenas de combate y conducción.',
  },
  {
    id: 'batman-caballero-noche',
    title: 'Batman: El Caballero de la Noche',
    aliases: ['El Caballero de la Noche', 'The Dark Knight', 'El Caballero Oscuro', 'Batman'],
    category: 'accion_aventura',
    year: 2008,
    genre: 'Acción · Superhéroes',
    emojis: '🦇 🃏 🌃 💣 🪙',
    synopsis:
      'Un vigilante enmascarado y un fiscal idealista enfrentan a un criminal caótico que quiere demostrar que cualquiera puede corromperse.',
    director: 'Christopher Nolan',
    castOrCharacters: 'Christian Bale como Bruce Wayne y Heath Ledger como el Guasón',
    trivia:
      'La escena de la explosión del hospital requirió una sola toma real con demolición controlada.',
  },

  // 2. Ciencia Ficción y Fantasía (10)
  {
    id: 'volver-al-futuro',
    title: 'Volver al Futuro',
    aliases: ['Back to the Future', 'Regreso al Futuro'],
    category: 'ciencia_ficcion',
    year: 1985,
    genre: 'Ciencia ficción · Aventura',
    emojis: '⚡ 🚗 🕰️ 🎸 🛹',
    synopsis:
      'Un adolescente viaja treinta años atrás en un auto modificado y debe lograr que sus padres se enamoren para no desaparecer.',
    director: 'Robert Zemeckis',
    castOrCharacters: 'Michael J. Fox como Marty McFly y Christopher Lloyd como el Doc',
    trivia:
      'Originalmente la máquina del tiempo iba a ser una heladera, pero se cambió por un DeLorean para hacerla móvil.',
  },
  {
    id: 'matrix',
    title: 'Matrix',
    aliases: ['The Matrix'],
    category: 'ciencia_ficcion',
    year: 1999,
    genre: 'Ciencia ficción · Acción',
    emojis: '🕶️ 💊 💻 🥋 ☎️',
    synopsis:
      'Un programador descubre que la realidad cotidiana es una simulación creada por máquinas y debe elegir entre dos pastillas.',
    director: 'Lana y Lilly Wachowski',
    castOrCharacters: 'Keanu Reeves como Neo, Laurence Fishburne y Carrie-Anne Moss',
    trivia:
      'El icónico código verde que cae por la pantalla proviene de caracteres escaneados de libros de cocina japonesa.',
  },
  {
    id: 'star-wars',
    title: 'Star Wars: Una Nueva Esperanza',
    aliases: ['Star Wars', 'La Guerra de las Galaxias', 'Una Nueva Esperanza'],
    category: 'ciencia_ficcion',
    year: 1977,
    genre: 'Ciencia ficción · Ópera espacial',
    emojis: '🚀 ⚔️ 🤖 🌑 👑',
    synopsis:
      'Un joven granjero de un planeta desértico se une a un viejo maestro y a un contrabandista para rescatar a una princesa y destruir una estación espacial.',
    director: 'George Lucas',
    castOrCharacters: 'Luke Skywalker, Leia Organa, Han Solo y Darth Vader',
    trivia:
      'El sonido de los sables de luz se logró mezclando el zumbido de un proyector viejo y la interferencia de un televisor.',
  },
  {
    id: 'el-senor-de-los-anillos',
    title: 'El Señor de los Anillos: La Comunidad del Anillo',
    aliases: [
      'El Señor de los Anillos',
      'La Comunidad del Anillo',
      'The Lord of the Rings',
    ],
    category: 'ciencia_ficcion',
    year: 2001,
    genre: 'Fantasía épica · Aventura',
    emojis: '💍 🧙‍♂️ 🧝 🌋 🗡️',
    synopsis:
      'Un pequeño hobbit hereda una joya corruptora y parte junto a ocho compañeros para destruirla en el fuego donde fue forjada.',
    director: 'Peter Jackson',
    castOrCharacters: 'Elijah Wood como Frodo, Ian McKellen como Gandalf y Viggo Mortensen',
    trivia:
      'Toda la trilogía se filmó de manera simultánea en Nueva Zelanda durante más de un año.',
  },
  {
    id: 'harry-potter-1',
    title: 'Harry Potter y la Piedra Filosofal',
    aliases: [
      'Harry Potter',
      'La Piedra Filosofal',
      'Harry Potter and the Sorcerer\'s Stone',
    ],
    category: 'ciencia_ficcion',
    year: 2001,
    genre: 'Fantasía · Aventura',
    emojis: '⚡ 🦉 🪄 🚂 🏰',
    synopsis:
      'Un niño huérfano descubre al cumplir once años que es mago y aborda un tren secreto rumbo a un castillo escuela.',
    director: 'Chris Columbus',
    castOrCharacters: 'Daniel Radcliffe, Emma Watson y Rupert Grint',
    trivia:
      'Las velas flotantes del Gran Comedor eran reales sostenidas por hilos invisibles antes de pasarse a efectos digitales.',
  },
  {
    id: 'et-extraterrestre',
    title: 'E.T., el Extraterrestre',
    aliases: ['ET', 'E.T.', 'E.T. el Extraterrestre', 'El Extraterrestre'],
    category: 'ciencia_ficcion',
    year: 1982,
    genre: 'Ciencia ficción · Familiar',
    emojis: '👽 🚲 🌕 👆 📞',
    synopsis:
      'Un niño esconde en su habitación a un visitante botánico perdido de otro planeta y lo ayuda a construir un comunicador casero.',
    director: 'Steven Spielberg',
    castOrCharacters: 'Henry Thomas como Elliott y Drew Barrymore como Gertie',
    trivia:
      'La mayor parte de la película se filmó a la altura de los ojos de un niño para reforzar la perspectiva infantil.',
  },
  {
    id: 'interestelar',
    title: 'Interestelar',
    aliases: ['Interstellar'],
    category: 'ciencia_ficcion',
    year: 2014,
    genre: 'Ciencia ficción · Drama',
    emojis: '🚀 🕳️ ⏳ 🌽 📚',
    synopsis:
      'Con la Tierra volviéndose inhabitable, un expiloto atraviesa un agujero de gusano buscando un nuevo hogar mientras el tiempo pasa distinto.',
    director: 'Christopher Nolan',
    castOrCharacters: 'Matthew McConaughey como Cooper, Anne Hathaway y Jessica Chastain',
    trivia:
      'El físico Kip Thorne asesoró el diseño del agujero negro Gargantúa, generando cálculos reales de óptica relativista.',
  },
  {
    id: 'el-origen',
    title: 'El Origen',
    aliases: ['Inception', 'Origen'],
    category: 'ciencia_ficcion',
    year: 2010,
    genre: 'Ciencia ficción · Suspenso',
    emojis: '🌀 🛌 🏙️ 🚂 ⏳',
    synopsis:
      'Un ladrón especializado en robar secretos del subconsciente acepta el encargo inverso: implantar una idea en la mente de un heredero.',
    director: 'Christopher Nolan',
    castOrCharacters: 'Leonardo DiCaprio como Dom Cobb, Joseph Gordon-Levitt y Elliot Page',
    trivia:
      'La famosa escena del pasillo giratorio se filmó dentro de una gigantesca centrifugadora real.',
  },
  {
    id: 'avatar',
    title: 'Avatar',
    aliases: [],
    category: 'ciencia_ficcion',
    year: 2009,
    genre: 'Ciencia ficción · Aventura',
    emojis: '🔵 🌿 🐉 🛸 🏹',
    synopsis:
      'Un exmarine paralítico controla un cuerpo híbrido en una luna exuberante, pero termina defendiendo a sus habitantes nativos.',
    director: 'James Cameron',
    castOrCharacters: 'Sam Worthington como Jake Sully y Zoe Saldaña como Neytiri',
    trivia:
      'Un lingüista creó desde cero un idioma completo para los Na’vi con más de mil palabras iniciales.',
  },
  {
    id: 'terminator-2',
    title: 'Terminator 2: El Juicio Final',
    aliases: ['Terminator 2', 'Terminator', 'El Juicio Final'],
    category: 'ciencia_ficcion',
    year: 1991,
    genre: 'Ciencia ficción · Acción',
    emojis: '🤖 🕶️ 🏍️ 🔥 👍',
    synopsis:
      'Un androide enviado desde el futuro ahora tiene la misión de proteger a un chico de un perseguidor casi indestructible hecho de metal líquido.',
    director: 'James Cameron',
    castOrCharacters: 'Arnold Schwarzenegger, Linda Hamilton y Edward Furlong',
    trivia:
      'Fue la primera película en la historia con un personaje principal generado por computadora en secuencias extendidas.',
  },

  // 3. Animación y Familia (10)
  {
    id: 'el-rey-leon',
    title: 'El Rey León',
    aliases: ['The Lion King', 'Rey León'],
    category: 'animacion',
    year: 1994,
    genre: 'Animación · Musical',
    emojis: '🦁 👑 🐗 🐒 🌅',
    synopsis:
      'Un joven heredero de la sabana huye tras una tragedia familiar y crece con dos amigos despreocupados antes de reclamar su trono.',
    director: 'Roger Allers y Rob Minkoff',
    castOrCharacters: 'Simba, Mufasa, Scar, Timón y Pumba',
    trivia:
      'Los animadores estudiaron leones reales en el estudio y viajaron a Kenia para retratar los paisajes africanos.',
  },
  {
    id: 'toy-story',
    title: 'Toy Story',
    aliases: ['Historia de Juguetes'],
    category: 'animacion',
    year: 1995,
    genre: 'Animación · Comedia',
    emojis: '🤠 🚀 🦖 🧸 🛏️',
    synopsis:
      'El muñeco favorito de un niño siente amenazado su liderazgo cuando llega por cumpleaños un moderno guardián espacial que cree poder volar.',
    director: 'John Lasseter',
    castOrCharacters: 'Woody, Buzz Lightyear y Andy',
    trivia:
      'Fue el primer largometraje de la historia realizado íntegramente con animación por computadora.',
  },
  {
    id: 'shrek',
    title: 'Shrek',
    aliases: [],
    category: 'animacion',
    year: 2001,
    genre: 'Animación · Comedia',
    emojis: '👹 🫏 🏰 🧅 🐉',
    synopsis:
      'Un ogro gruñón que solo quiere paz en su pantano acepta rescatar a una princesa con un secreto para recuperar su hogar.',
    director: 'Andrew Adamson y Vicky Jenson',
    castOrCharacters: 'Shrek, Burro, Fiona y Lord Farquaad',
    trivia:
      'Fue la primera ganadora del premio Óscar a Mejor Película Animada cuando se creó la categoría.',
  },
  {
    id: 'buscando-a-nemo',
    title: 'Buscando a Nemo',
    aliases: ['Finding Nemo'],
    category: 'animacion',
    year: 2003,
    genre: 'Animación · Aventura',
    emojis: '🐠 🦈 🐢 🤿 🌊',
    synopsis:
      'Un pez payaso sobreprotector cruza el océano junto a una compañera olvidadiza para rescatar a su hijo de una pecera en Sídney.',
    director: 'Andrew Stanton',
    castOrCharacters: 'Marlin, Dory y Nemo',
    trivia:
      'El equipo de Pixar tomó clases de buceo y biología marina para recrear con realismo la Gran Barrera de Coral.',
  },
  {
    id: 'coco',
    title: 'Coco',
    aliases: [],
    category: 'animacion',
    year: 2017,
    genre: 'Animación · Musical',
    emojis: '🎸 💀 🌼 🐕 🕯️',
    synopsis:
      'Un chico que sueña con ser músico, pese a la prohibición de su familia, cruza accidentalmente al colorido mundo de los ancestros.',
    director: 'Lee Unkrich',
    castOrCharacters: 'Miguel Rivera, Héctor y Mamá Coco',
    trivia:
      'El movimiento de los dedos de Miguel en la guitarra coincide exactamente con los acordes reales de las canciones.',
  },
  {
    id: 'ratatouille',
    title: 'Ratatouille',
    aliases: [],
    category: 'animacion',
    year: 2007,
    genre: 'Animación · Comedia',
    emojis: '🐀 👨‍🍳 🍲 🗼 ⭐',
    synopsis:
      'Un roedor con olfato prodigioso sueña con la alta cocina parisina y dirige secretamente desde el gorro a un joven lavaplatos torpe.',
    director: 'Brad Bird',
    castOrCharacters: 'Remy, Alfredo Linguini y el crítico Anton Ego',
    trivia:
      'El chef Thomas Keller asesoró a los animadores e ideó la receta del plato final de la película.',
  },
  {
    id: 'intensamente',
    title: 'Intensamente',
    aliases: ['Inside Out', 'Del Revés'],
    category: 'animacion',
    year: 2015,
    genre: 'Animación · Comedia dramática',
    emojis: '🧠 😊 😢 😡 🟣',
    synopsis:
      'Dentro de la mente de una niña de once años que se muda de ciudad, cinco personificaciones intentan mantener el equilibrio en su cuartel central.',
    director: 'Pete Docter',
    castOrCharacters: 'Alegría, Tristeza, Furia, Temor, Desagrado y Riley',
    trivia:
      'Psicólogos y neurocientíficos colaboraron en el guion para representar cómo se forman los recuerdos.',
  },
  {
    id: 'up',
    title: 'Up: Una Aventura de Altura',
    aliases: ['Up', 'Una Aventura de Altura'],
    category: 'animacion',
    year: 2009,
    genre: 'Animación · Aventura',
    emojis: '🎈 🏠 👴 👦 🐕',
    synopsis:
      'Un vendedor de globos viudo ata miles de globos a su casa para volar rumbo a Sudamérica, sin notar que lleva un joven explorador en el porche.',
    director: 'Pete Docter',
    castOrCharacters: 'Carl Fredricksen, Russell y el perro Dug',
    trivia:
      'Los primeros diez minutos sin diálogos son considerados una de las secuencias más emotivas del cine animado.',
  },
  {
    id: 'frozen',
    title: 'Frozen: Una Aventura Congelada',
    aliases: ['Frozen', 'Una Aventura Congelada', 'El Reino del Hielo'],
    category: 'animacion',
    year: 2013,
    genre: 'Animación · Musical',
    emojis: '❄️ ⛄ 👑 🦌 🧤',
    synopsis:
      'Cuando una reina desata sin querer un invierno eterno sobre su reino, su optimista hermana parte a la montaña para traerla de vuelta.',
    director: 'Chris Buck y Jennifer Lee',
    castOrCharacters: 'Elsa, Anna, Olaf y Kristoff',
    trivia:
      'La canción "Libre Soy" ("Let It Go") fue compuesta en un solo día y cambió el rumbo completo del personaje de Elsa.',
  },
  {
    id: 'el-viaje-de-chihiro',
    title: 'El Viaje de Chihiro',
    aliases: ['Spirited Away', 'Chihiro'],
    category: 'animacion',
    year: 2001,
    genre: 'Animación · Fantasía',
    emojis: '🏮 🐷 🐉 🛁 🚂',
    synopsis:
      'Una niña queda atrapada en un misterioso mundo de espíritus tras la transformación de sus padres y debe trabajar en una casa de baños.',
    director: 'Hayao Miyazaki',
    castOrCharacters: 'Chihiro, Haku, Sin Cara y Yubaba',
    trivia:
      'Es la única película animada dibujada a mano de habla no inglesa que ganó el Óscar a Mejor Película Animada.',
  },

  // 4. Drama y Clásicos (10)
  {
    id: 'titanic',
    title: 'Titanic',
    aliases: [],
    category: 'drama_clasicos',
    year: 1997,
    genre: 'Drama · Romance',
    emojis: '🚢 🧊 💎 🎨 🎻',
    synopsis:
      'Dos jóvenes de mundos sociales opuestos se enamoran a bordo del transatlántico más famoso en su trágico viaje inaugural.',
    director: 'James Cameron',
    castOrCharacters: 'Leonardo DiCaprio como Jack y Kate Winslet como Rose',
    trivia:
      'Igualó el récord histórico de 11 premios Óscar en una sola noche.',
  },
  {
    id: 'el-padrino',
    title: 'El Padrino',
    aliases: ['The Godfather', 'Padrino'],
    category: 'drama_clasicos',
    year: 1972,
    genre: 'Drama · Crimen',
    emojis: '🌹 🤵 🐎 🍊 🔫',
    synopsis:
      'El patriarca de una poderosa familia mafiosa de Nueva York intenta transferir el control de su imperio a su hijo menor, quien al principio lo rechaza.',
    director: 'Francis Ford Coppola',
    castOrCharacters: 'Marlon Brando como Vito Corleone y Al Pacino como Michael',
    trivia:
      'El gato que Marlon Brando acaricia en la primera escena era un animal callejero que apareció en el estudio.',
  },
  {
    id: 'forrest-gump',
    title: 'Forrest Gump',
    aliases: [],
    category: 'drama_clasicos',
    year: 1994,
    genre: 'Drama · Comedia',
    emojis: '🍫 🏃 🏓 🦐 🪶',
    synopsis:
      'Un hombre ingenuo y de buen corazón de Alabama relata desde un banco de plaza cómo estuvo presente en momentos clave del siglo XX.',
    director: 'Robert Zemeckis',
    castOrCharacters: 'Tom Hanks, Robin Wright como Jenny y Gary Sinise',
    trivia:
      'En varias tomas de carrera larga de Forrest, el hermano menor de Tom Hanks corrió como su doble.',
  },
  {
    id: 'suenos-de-libertad',
    title: 'Sueños de Libertad',
    aliases: [
      'Cadena Perpetua',
      'The Shawshank Redemption',
      'Shawshank Redemption',
      'Sueño de Fuga',
    ],
    category: 'drama_clasicos',
    year: 1994,
    genre: 'Drama · Prisión',
    emojis: '⛏️ 🧱 🌧️ 🖼️ ✉️',
    synopsis:
      'Un banquero condenado injustamente a cadena perpetua forja una amistad duradera en prisión mientras planea pacientemente durante años.',
    director: 'Frank Darabont',
    castOrCharacters: 'Tim Robbins como Andy Dufresne y Morgan Freeman como Red',
    trivia:
      'Aunque fue modesta en taquilla al estrenarse, lleva décadas en el primer puesto de películas mejor valoradas del público.',
  },
  {
    id: 'rocky',
    title: 'Rocky',
    aliases: [],
    category: 'drama_clasicos',
    year: 1976,
    genre: 'Drama · Deporte',
    emojis: '🥊 🏃‍♂️ 🥩 🔔 🏆',
    synopsis:
      'Un boxeador desconocido de Filadelfia recibe la oportunidad única de pelear por el título mundial contra el campeón invicto.',
    director: 'John G. Avildsen',
    castOrCharacters: 'Sylvester Stallone como Rocky Balboa y Talia Shire',
    trivia:
      'Sylvester Stallone escribió el primer borrador del guion en apenas tres días y medio.',
  },
  {
    id: 'la-lista-de-schindler',
    title: 'La Lista de Schindler',
    aliases: ['Schindler\'s List', 'Lista de Schindler'],
    category: 'drama_clasicos',
    year: 1993,
    genre: 'Drama histórico · Biografía',
    emojis: '📜 🏭 🧥 🔴 🕯️',
    synopsis:
      'Un empresario alemán oportunista cambia de rumbo durante la Segunda Guerra Mundial y gasta su fortuna para salvar a más de mil trabajadores.',
    director: 'Steven Spielberg',
    castOrCharacters: 'Liam Neeson, Ben Kingsley y Ralph Fiennes',
    trivia:
      'Se filmó casi íntegramente en blanco y negro salvo detalles puntuales como el abrigo rojo de una niña.',
  },
  {
    id: 'el-club-de-la-pelea',
    title: 'El Club de la Pelea',
    aliases: ['Fight Club', 'El Club de la Lucha'],
    category: 'drama_clasicos',
    year: 1999,
    genre: 'Drama · Suspenso psicológico',
    emojis: '🧼 🥊 🏢 💥 🧠',
    synopsis:
      'Un empleado corporativo con insomnio crónico conoce a un vendedor de jabón carismático y juntos crean una organización clandestina.',
    director: 'David Fincher',
    castOrCharacters: 'Edward Norton, Brad Pitt como Tyler Durden y Helena Bonham Carter',
    trivia:
      'Un vaso de café descartable aparece escondido en casi todas las escenas de la película.',
  },
  {
    id: 'tiempos-violentos',
    title: 'Tiempos Violentos',
    aliases: ['Pulp Fiction'],
    category: 'drama_clasicos',
    year: 1994,
    genre: 'Crimen · Comedia negra',
    emojis: '💼 🍔 💃 💉 🔫',
    synopsis:
      'Las historias desordenadas en el tiempo de dos sicarios filosofales, un boxeador en fuga y la esposa de un jefe criminal se cruzan en Los Ángeles.',
    director: 'Quentin Tarantino',
    castOrCharacters: 'John Travolta, Samuel L. Jackson y Uma Thurman',
    trivia:
      'El contenido exacto del maletín brillante nunca se explica y queda abierto a la imaginación.',
  },
  {
    id: 'cinema-paradiso',
    title: 'Cinema Paradiso',
    aliases: ['Nuevo Cinema Paradiso'],
    category: 'drama_clasicos',
    year: 1988,
    genre: 'Drama · Clásico italiano',
    emojis: '🎞️ 🚲 🎬 ❤️ 🇮🇹',
    synopsis:
      'Un famoso director regresa a su pueblo siciliano tras treinta años y recuerda su infancia junto al viejo proyeccionista del cine local.',
    director: 'Giuseppe Tornatore',
    castOrCharacters: 'Philippe Noiret como Alfredo y Salvatore Cascio como Totó',
    trivia:
      'La inolvidable banda sonora fue compuesta por Ennio Morricone junto a su hijo Andrea.',
  },
  {
    id: 'la-vida-es-bella',
    title: 'La Vida es Bella',
    aliases: ['Life Is Beautiful', 'La Vita è Bella'],
    category: 'drama_clasicos',
    year: 1997,
    genre: 'Drama · Comedia dramática',
    emojis: '🚲 🎩 🌻 🛡️ ❤️',
    synopsis:
      'Un padre ingenioso y alegre convierte la brutalidad de un campo de prisioneros en un elaboradísimo juego de puntos para proteger la inocencia de su hijo.',
    director: 'Roberto Benigni',
    castOrCharacters: 'Roberto Benigni como Guido, Nicoletta Braschi y Giorgio Cantarini',
    trivia:
      'Roberto Benigni caminó sobre las butacas del teatro Dolby antes de subir a recibir su Óscar.',
  },

  // 5. Comedia y Suspenso (10)
  {
    id: 'mi-pobre-angelito',
    title: 'Mi Pobre Angelito',
    aliases: ['Home Alone', 'Solo en Casa'],
    category: 'comedia_suspenso',
    year: 1990,
    genre: 'Comedia · Familiar',
    emojis: '🏠 🎄 😱 🪣 🍕',
    synopsis:
      'Un niño de ocho años queda olvidado por error cuando su numerosa familia viaja a París y defiende su casa de dos ladrones torpes con trampas caseras.',
    director: 'Chris Columbus',
    castOrCharacters: 'Macaulay Culkin como Kevin McCallister y Joe Pesci',
    trivia:
      'La famosa pose de Kevin con las manos en la cara fue una improvisación frente al espejo que quedó en el póster oficial.',
  },
  {
    id: 'que-paso-ayer',
    title: '¿Qué Pasó Ayer?',
    aliases: ['The Hangover', 'Resacón en Las Vegas', 'Que Paso Ayer'],
    category: 'comedia_suspenso',
    year: 2009,
    genre: 'Comedia',
    emojis: '🐯 👶 🦷 🎰 📸',
    synopsis:
      'Tres amigos despiertan en una suite destrozada de Las Vegas sin memoria de la noche anterior y deben reconstruir sus pasos para encontrar al novio.',
    director: 'Todd Phillips',
    castOrCharacters: 'Bradley Cooper, Ed Helms y Zach Galifianakis',
    trivia:
      'Ed Helms no usó prótesis para su diente faltante: simplemente le retiraron una corona dental real que tenía desde joven.',
  },
  {
    id: 'the-truman-show',
    title: 'The Truman Show: Historia de una Vida',
    aliases: ['The Truman Show', 'El Show de Truman', 'Truman Show'],
    category: 'comedia_suspenso',
    year: 1998,
    genre: 'Comedia dramática · Sátira',
    emojis: '📺 ⛵ 🎥 ☀️ 🚪',
    synopsis:
      'Un vendedor de seguros de vida tranquila ignora que su ciudad es un estudio gigante y que millones ven su vida en vivo las 24 horas.',
    director: 'Peter Weir',
    castOrCharacters: 'Jim Carrey como Truman Burbank y Ed Harris como Christof',
    trivia:
      'El primer rol dramático consagratorio de Jim Carrey le valió un Globo de Oro al Mejor Actor.',
  },
  {
    id: 'parasitos',
    title: 'Parásitos',
    aliases: ['Parasite', 'Gisaengchung'],
    category: 'comedia_suspenso',
    year: 2019,
    genre: 'Suspenso · Comedia negra',
    emojis: '🏠 🍑 🌧️ 🪨 🪜',
    synopsis:
      'Todos los integrantes de una familia desempleada se infiltran uno a uno como empleados domésticos de confianza en la mansión de una familia adinerada.',
    director: 'Bong Joon-ho',
    castOrCharacters: 'Song Kang-ho como Kim Ki-taek',
    trivia:
      'Fue la primera película de habla no inglesa en ganar el Óscar a Mejor Película.',
  },
  {
    id: 'el-resplandor',
    title: 'El Resplandor',
    aliases: ['The Shining'],
    category: 'comedia_suspenso',
    year: 1980,
    genre: 'Terror psicológico · Suspenso',
    emojis: '🏨 🪓 ❄️ 👯 🚲',
    synopsis:
      'Un escritor acepta cuidar en invierno un hotel aislado en las montañas junto a su esposa y su hijo con habilidades psíquicas.',
    director: 'Stanley Kubrick',
    castOrCharacters: 'Jack Nicholson como Jack Torrance y Shelley Duvall',
    trivia:
      'La famosa frase "Here\'s Johnny!" al romper la puerta fue improvisada por Jack Nicholson.',
  },
  {
    id: 'sexto-sentido',
    title: 'Sexto Sentido',
    aliases: ['El Sexto Sentido', 'The Sixth Sense'],
    category: 'comedia_suspenso',
    year: 1999,
    genre: 'Suspenso · Sobrenatural',
    emojis: '👻 👦 🔴 🧥 🧠',
    synopsis:
      'Un psicólogo infantil intenta ayudar a un niño asustado que asegura poder ver a personas fallecidas que aún no saben que murieron.',
    director: 'M. Night Shyamalan',
    castOrCharacters: 'Bruce Willis como Malcolm Crowe y Haley Joel Osment',
    trivia:
      'El color rojo aparece deliberadamente en pantalla cada vez que hay presencia del más allá.',
  },
  {
    id: 'hombres-de-negro',
    title: 'Hombres de Negro',
    aliases: ['Men in Black', 'MIB'],
    category: 'comedia_suspenso',
    year: 1997,
    genre: 'Comedia · Ciencia ficción',
    emojis: '🕶️ 👽 ✨ 🪳 🔫',
    synopsis:
      'Un policía rápido de pies es reclutado por una agencia secreta sin registros que regula y vigila a los extraterrestres ocultos en la Tierra.',
    director: 'Barry Sonnenfeld',
    castOrCharacters: 'Will Smith como Agente J y Tommy Lee Jones como Agente K',
    trivia:
      'El traje negro clásico y los anteojos oscuros se diseñaron para eliminar cualquier rastro de identidad personal.',
  },
  {
    id: 'cazafantasmas',
    title: 'Los Cazafantasmas',
    aliases: ['Cazafantasmas', 'Ghostbusters'],
    category: 'comedia_suspenso',
    year: 1984,
    genre: 'Comedia · Fantasía',
    emojis: '👻 🚫 🚗 🎒 ☁️',
    synopsis:
      'Tres científicos excéntricos expulsados de la universidad montan una pyme de control de plagas paranormales en Nueva York.',
    director: 'Ivan Reitman',
    castOrCharacters: 'Bill Murray, Dan Aykroyd, Harold Ramis y Sigourney Weaver',
    trivia:
      'El icónico logotipo del fantasma atrapado fue diseñado por el productor asociado Michael C. Gross.',
  },
  {
    id: 'entre-navajas-y-secretos',
    title: 'Entre Navajas y Secretos',
    aliases: ['Puñales por la Espalda', 'Knives Out'],
    category: 'comedia_suspenso',
    year: 2019,
    genre: 'Misterio · Comedia',
    emojis: '🔪 🕵️ 🍩 🏠 📜',
    synopsis:
      'Un detective sureño muy peculiar investiga la muerte de un famoso escritor de misterio rodeado de su codiciosa familia en una mansión.',
    director: 'Rian Johnson',
    castOrCharacters: 'Daniel Craig como Benoit Blanc, Ana de Armas y Chris Evans',
    trivia:
      'El suéter tejido color crema de Chris Evans se volvió viral tras el estreno de la película.',
  },
  {
    id: 'tiburon',
    title: 'Tiburón',
    aliases: ['Jaws'],
    category: 'comedia_suspenso',
    year: 1975,
    genre: 'Suspenso · Aventura',
    emojis: '🦈 🏖️ 🚤 🛢️ 🎶',
    synopsis:
      'Un jefe de policía, un oceanógrafo y un cazador veterano salen en bote para detener a un enorme depredador marino que aterroriza un balneario.',
    director: 'Steven Spielberg',
    castOrCharacters: 'Roy Scheider como Brody, Richard Dreyfuss y Robert Shaw',
    trivia:
      'Como el tiburón mecánico fallaba todo el tiempo, Spielberg mostró mucho menos al animal y aumentó la tensión.',
  },

  // 6. Cine Argentino y en Español (10)
  {
    id: 'relatos-salvajes',
    title: 'Relatos Salvajes',
    aliases: ['Wild Tales'],
    category: 'cine_hispano',
    year: 2014,
    genre: 'Comedia negra · Antología',
    emojis: '✈️ 🚗 💣 🎂 😤',
    synopsis:
      'Seis historias independientes muestran a personas comunes que pierden el control frente a injusticias cotidianas y estallan sin freno.',
    director: 'Damián Szifron',
    castOrCharacters: 'Ricardo Darín ("Bombita"), Érica Rivas, Leonardo Sbaraglia y Oscar Martínez',
    trivia:
      'Es la película argentina más vista en cines de la historia moderna y fue nominada al Óscar.',
  },
  {
    id: 'el-secreto-de-sus-ojos',
    title: 'El Secreto de sus Ojos',
    aliases: ['The Secret in Their Eyes'],
    category: 'cine_hispano',
    year: 2009,
    genre: 'Suspenso · Drama',
    emojis: '👀 ⚽ ⌨️ ⚖️ 🚂',
    synopsis:
      'Un oficial de juzgado retirado decide escribir una novela sobre un crimen sin resolver de 1974 que marcó su vida y su amor imposible.',
    director: 'Juan José Campanella',
    castOrCharacters: 'Ricardo Darín, Soledad Villamil, Guillermo Francella y Pablo Rago',
    trivia:
      'Ganó el premio Óscar a Mejor Película Extranjera en 2010, el segundo para Argentina.',
  },
  {
    id: 'nueve-reinas',
    title: 'Nueve Reinas',
    aliases: ['9 Reinas', 'Nine Queens'],
    category: 'cine_hispano',
    year: 2000,
    genre: 'Suspenso · Crimen',
    emojis: '🃏 📮 💵 🤝 🥐',
    synopsis:
      'Dos estafadores porteños se conocen por casualidad en una estación de servicio y tienen un solo día para vender unas estampillas falsificadas.',
    director: 'Fabián Bielinsky',
    castOrCharacters: 'Ricardo Darín como Marcos y Gastón Pauls como Juan',
    trivia:
      'Tuvo tanta repercusión internacional que Hollywood produjo una adaptación llamada Criminal.',
  },
  {
    id: 'esperando-la-carroza',
    title: 'Esperando la Carroza',
    aliases: ['La Carroza'],
    category: 'cine_hispano',
    year: 1985,
    genre: 'Comedia grotesca · Clásico argentino',
    emojis: '👵 🥟 🌺 ☎️ 🪦',
    synopsis:
      'Una anciana desaparece una tarde de domingo y sus hijos discuten entre sí mientras preparan un velorio por una terrible confusión.',
    director: 'Alejandro Doria',
    castOrCharacters: 'Antonio Gasalla como Mamá Cora, China Zorrilla, Luis Brandoni y Betiana Blum',
    trivia:
      'Frases como "Tres empanadas" y "Ahí lo tenés al pelotudo" pasaron al habla popular cotidiana.',
  },
  {
    id: 'argentina-1985',
    title: 'Argentina, 1985',
    aliases: ['Argentina 1985'],
    category: 'cine_hispano',
    year: 2022,
    genre: 'Drama histórico · Judicial',
    emojis: '⚖️ 📜 🎙️ 🇦🇷 🏛️',
    synopsis:
      'Un fiscal veterano y su joven equipo sin experiencia reúnen pruebas contrarreloj para enjuiciar a los máximos responsables de la dictadura militar.',
    director: 'Santiago Mitre',
    castOrCharacters: 'Ricardo Darín como Julio Strassera y Peter Lanzani como Moreno Ocampo',
    trivia:
      'Ganó el Globo de Oro a Mejor Película en Lengua No Inglesa y fue nominada al Óscar.',
  },
  {
    id: 'el-hijo-de-la-novia',
    title: 'El Hijo de la Novia',
    aliases: [],
    category: 'cine_hispano',
    year: 2001,
    genre: 'Comedia dramática',
    emojis: '🍝 💒 💍 🎭 ❤️',
    synopsis:
      'Un dueño de restaurante estresado y sin tiempo para su familia intenta cumplir el sueño de su padre: casarse por iglesia con su madre con Alzheimer.',
    director: 'Juan José Campanella',
    castOrCharacters: 'Ricardo Darín, Norma Aleandro, Héctor Alterio y Eduardo Blanco',
    trivia:
      'También obtuvo una nominación al premio Óscar como Mejor Película Extranjera.',
  },
  {
    id: 'tiempo-de-valientes',
    title: 'Tiempo de Valientes',
    aliases: [],
    category: 'cine_hispano',
    year: 2005,
    genre: 'Comedia · Policial',
    emojis: '🚓 🧠 🛋️ 🔫 ☕',
    synopsis:
      'Un psicoanalista condenado a tareas comunitarias acompaña en el patrullero a un inspector de policía deprimido que investiga un crimen complejo.',
    director: 'Damián Szifron',
    castOrCharacters: 'Diego Peretti como Mariano Silverstein y Luis Luque como Alfredo Díaz',
    trivia:
      'La química entre ambos protagonistas la convirtió en una de las buddy movies más queridas del cine argentino.',
  },
  {
    id: 'el-laberinto-del-fauno',
    title: 'El Laberinto del Fauno',
    aliases: ['Pan\'s Labyrinth', 'Laberinto del Fauno'],
    category: 'cine_hispano',
    year: 2006,
    genre: 'Fantasía oscura · Drama',
    emojis: '🧚 🐐 🗝️ 🍇 🌿',
    synopsis:
      'En la posguerra española, una niña amante de los cuentos descubre un viejo laberinto donde una criatura le encomienda tres pruebas para volver a su reino.',
    director: 'Guillermo del Toro',
    castOrCharacters: 'Ivana Baquero como Ofelia, Sergi López y Maribel Verdú',
    trivia:
      'Ganó 3 premios Óscar en dirección de arte, fotografía y maquillaje.',
  },
  {
    id: 'amores-perros',
    title: 'Amores Perros',
    aliases: [],
    category: 'cine_hispano',
    year: 2000,
    genre: 'Drama · Antología',
    emojis: '🐕 💥 🚗 📸 🇲🇽',
    synopsis:
      'Un grave choque automovilístico en la Ciudad de México entrelaza para siempre las vidas de un joven en apuros, una modelo y un exguerrillero.',
    director: 'Alejandro González Iñárritu',
    castOrCharacters: 'Gael García Bernal como Octavio y Emilio Echevarría como El Chivo',
    trivia:
      'Fue la ópera prima de Iñárritu y lanzó internacionalmente la carrera de Gael García Bernal.',
  },
  {
    id: 'el-angel',
    title: 'El Ángel',
    aliases: ['El Angel'],
    category: 'cine_hispano',
    year: 2018,
    genre: 'Crimen · Biografía',
    emojis: '😇 🏍️ 💎 🔫 📻',
    synopsis:
      'En el Buenos Aires de los años setenta, un adolescente de rostro inocente y rizos dorados comienza una carrera delictiva junto a un nuevo amigo.',
    director: 'Luis Ortega',
    castOrCharacters: 'Lorenzo Ferro como Carlitos Robledo Puch, Chino Darín y Mercedes Morán',
    trivia:
      'Se estrenó mundialmente en la sección Un Certain Regard del Festival de Cannes.',
  },

  // === ESTRENOS ACTUALES (2020–2024) ===

  // Acción y Aventura (+7)
  {
    id: 'top-gun-maverick',
    title: 'Top Gun: Maverick',
    aliases: ['Top Gun 2', 'Maverick'],
    category: 'accion_aventura',
    year: 2022,
    genre: 'Acción · Aviación',
    emojis: '✈️ 🕶️ 🎯 💥 🏍️',
    synopsis:
      'Tras más de treinta años de servicio, un legendario aviador regresa para entrenar a un grupo de graduados de élite para una misión casi imposible.',
    director: 'Joseph Kosinski',
    castOrCharacters: 'Tom Cruise, Miles Teller como Rooster y Jennifer Connelly',
    trivia:
      'Los actores volaron realmente en aviones F/A-18 y operaron cámaras dentro de las cabinas durante las maniobras.',
  },
  {
    id: 'spider-man-sin-camino-a-casa',
    title: 'Spider-Man: Sin Camino a Casa',
    aliases: ['Spider-Man: No Way Home', 'Sin Camino a Casa', 'No Way Home'],
    category: 'accion_aventura',
    year: 2021,
    genre: 'Acción · Superhéroes',
    emojis: '🕷️ 🕸️ 🧙‍♂️ 🌀 🗽',
    synopsis:
      'Cuando su identidad secreta queda expuesta, un joven héroe pide ayuda a un hechicero, pero el conjuro sale mal y abre el multiverso.',
    director: 'Jon Watts',
    castOrCharacters: 'Tom Holland, Zendaya, Benedict Cumberbatch y Willem Dafoe',
    trivia:
      'Reunió por primera vez en la pantalla grande a las tres versiones cinematográficas modernas del trepamuros.',
  },
  {
    id: 'deadpool-y-wolverine',
    title: 'Deadpool & Wolverine',
    aliases: ['Deadpool y Wolverine', 'Deadpool 3', 'Deadpool y Lobezno'],
    category: 'accion_aventura',
    year: 2024,
    genre: 'Acción · Comedia de superhéroes',
    emojis: '⚔️ 🐺 ❤️ 💛 🕶️',
    synopsis:
      'Un mercenario parlanchín busca a una variante derrotada de un mutante con garras de adamantium para salvar su universo de desaparecer.',
    director: 'Shawn Levy',
    castOrCharacters: 'Ryan Reynolds como Wade Wilson y Hugh Jackman como Logan',
    trivia:
      'Marcó la primera vez que Hugh Jackman vistió el clásico traje amarillo y azul de los cómics en cine.',
  },
  {
    id: 'gladiador-2',
    title: 'Gladiador II',
    aliases: ['Gladiator II', 'Gladiator 2', 'Gladiador 2'],
    category: 'accion_aventura',
    year: 2024,
    genre: 'Acción · Épica histórica',
    emojis: '⚔️ 🏛️ 🦏 ⛵ 🛡️',
    synopsis:
      'Años después de la muerte de Máximo, un joven capturado por el ejército romano ingresa al Coliseo dispuesto a desafiar a los emperadores.',
    director: 'Ridley Scott',
    castOrCharacters: 'Paul Mescal como Lucio, Pedro Pascal y Denzel Washington',
    trivia:
      'Para la escena de la batalla naval en el Coliseo se construyó un decorado monumental en Malta.',
  },
  {
    id: 'the-batman',
    title: 'The Batman',
    aliases: ['Batman 2022', 'El Batman'],
    category: 'accion_aventura',
    year: 2022,
    genre: 'Acción · Policial oscuro',
    emojis: '🦇 ❓ 🌧️ 🚗 🔦',
    synopsis:
      'En su segundo año combatiendo el crimen, un detective enmascarado persigue a un asesino serial que deja acertijos dirigidos a la élite de Ciudad Gótica.',
    director: 'Matt Reeves',
    castOrCharacters: 'Robert Pattinson como Bruce Wayne, Zoë Kravitz y Paul Dano',
    trivia:
      'La música del Acertijo y el estilo visual tomaron fuerte inspiración del cine noir y policiales como Zodíaco.',
  },
  {
    id: 'tren-bala',
    title: 'Tren Bala',
    aliases: ['Bullet Train', 'Bullet Train: Tren Bala'],
    category: 'accion_aventura',
    year: 2022,
    genre: 'Acción · Comedia',
    emojis: '🚅 💼 🐍 🍋 🔫',
    synopsis:
      'Un sicario con mala suerte intenta completar un encargo sencillo en un tren de alta velocidad japonés repleto de otros asesinos conectados.',
    director: 'David Leitch',
    castOrCharacters: 'Brad Pitt como Mariquita, Aaron Taylor-Johnson y Joey King',
    trivia:
      'Está basada en la novela japonesa Maria Beetle, escrita por Kōtarō Isaka.',
  },
  {
    id: 'furiosa',
    title: 'Furiosa: De la Saga Mad Max',
    aliases: ['Furiosa', 'Furiosa: A Mad Max Saga'],
    category: 'accion_aventura',
    year: 2024,
    genre: 'Acción · Postapocalíptico',
    emojis: '🏜️ 🏍️ 🦾 🔥 🚚',
    synopsis:
      'Secuestrada de su hogar verde en la infancia, una joven guerrera sobrevive entre señores de la guerra del páramo buscando el camino de regreso.',
    director: 'George Miller',
    castOrCharacters: 'Anya Taylor-Joy como Furiosa y Chris Hemsworth como Dementus',
    trivia:
      'Incluye una secuencia de persecución de quince minutos que llevó más de setenta días de rodaje.',
  },

  // Ciencia Ficción y Fantasía (+7)
  {
    id: 'duna',
    title: 'Duna',
    aliases: ['Dune', 'Duna Parte 1', 'Dune Part One'],
    category: 'ciencia_ficcion',
    year: 2021,
    genre: 'Ciencia ficción · Épica',
    emojis: '🏜️ 🐛 👁️ ⚔️ 🚀',
    synopsis:
      'El joven heredero de una casa noble viaja a un planeta desértico peligroso donde se extrae la sustancia más valiosa del universo.',
    director: 'Denis Villeneuve',
    castOrCharacters: 'Timothée Chalamet como Paul Atreides, Rebecca Ferguson y Zendaya',
    trivia:
      'Ganó 6 premios Óscar técnicos, incluyendo fotografía, banda sonora de Hans Zimmer y efectos visuales.',
  },
  {
    id: 'duna-parte-dos',
    title: 'Duna: Parte Dos',
    aliases: ['Dune: Part Two', 'Duna 2', 'Dune 2'],
    category: 'ciencia_ficcion',
    year: 2024,
    genre: 'Ciencia ficción · Épica',
    emojis: '🏜️ 🪱 ⚔️ 👑 🔥',
    synopsis:
      'Refugiado entre los habitantes nativos del desierto, un líder profetizado aprende a montar criaturas gigantes para vengar la caída de su familia.',
    director: 'Denis Villeneuve',
    castOrCharacters: 'Timothée Chalamet, Zendaya como Chani, Javier Bardem y Austin Butler',
    trivia:
      'Las escenas del planeta Giedi Prime se filmaron con cámaras modificadas para capturar luz infrarroja en blanco y negro.',
  },
  {
    id: 'todo-en-todas-partes',
    title: 'Todo en Todas Partes al Mismo Tiempo',
    aliases: ['Everything Everywhere All at Once', 'Todo a la Vez en Todas Partes'],
    category: 'ciencia_ficcion',
    year: 2022,
    genre: 'Ciencia ficción · Comedia absurda',
    emojis: '🥯 👀 🥢 🪨 🌀',
    synopsis:
      'Mientras enfrenta una auditoría fiscal, la dueña de una lavandería descubre que debe conectar con versiones paralelas de sí misma para salvar el multiverso.',
    director: 'Daniel Kwan y Daniel Scheinert',
    castOrCharacters: 'Michelle Yeoh como Evelyn, Ke Huy Quan y Jamie Lee Curtis',
    trivia:
      'Arrasó con 7 premios Óscar, incluyendo Mejor Película, Dirección y Actriz Principal.',
  },
  {
    id: 'avatar-camino-del-agua',
    title: 'Avatar: El Camino del Agua',
    aliases: ['Avatar 2', 'El Camino del Agua', 'Avatar: The Way of Water'],
    category: 'ciencia_ficcion',
    year: 2022,
    genre: 'Ciencia ficción · Aventura',
    emojis: '🔵 🌊 🐋 🏹 🛸',
    synopsis:
      'Una familia azul huye del bosque hacia los arrecifes oceánicos de Pandora para proteger a sus hijos del regreso de los invasores humanos.',
    director: 'James Cameron',
    castOrCharacters: 'Sam Worthington, Zoe Saldaña y Kate Winslet',
    trivia:
      'Los actores grabaron captura de movimiento bajo el agua conteniendo la respiración durante varios minutos.',
  },
  {
    id: 'wicked',
    title: 'Wicked',
    aliases: ['Wicked Parte 1'],
    category: 'ciencia_ficcion',
    year: 2024,
    genre: 'Fantasía · Musical',
    emojis: '💚 💖 🧹 🏰 🫧',
    synopsis:
      'En una tierra mágica de colores vibrantes, una joven de piel verde incomprendida forja una amistad inesperada con una compañera popular en la universidad.',
    director: 'Jon M. Chu',
    castOrCharacters: 'Cynthia Erivo como Elphaba y Ariana Grande como Glinda',
    trivia:
      'La producción plantó nueve millones de tulipanes reales para crear los campos de Munchkinland.',
  },
  {
    id: 'pobres-criaturas',
    title: 'Pobres Criaturas',
    aliases: ['Poor Things'],
    category: 'ciencia_ficcion',
    year: 2023,
    genre: 'Fantasía · Comedia surrealista',
    emojis: '🧠 ⚡ 💃 🚢 🎩',
    synopsis:
      'Devuelta a la vida por un excéntrico científico en una Londres retrofuturista, una mujer con mente curiosa escapa para descubrir el mundo sin prejuicios.',
    director: 'Yorgos Lanthimos',
    castOrCharacters: 'Emma Stone como Bella Baxter, Mark Ruffalo y Willem Dafoe',
    trivia:
      'Emma Stone ganó su segundo premio Óscar a Mejor Actriz por su interpretación.',
  },
  {
    id: 'guardianes-galaxia-3',
    title: 'Guardianes de la Galaxia Vol. 3',
    aliases: ['Guardianes de la Galaxia 3', 'Guardians of the Galaxy Vol. 3'],
    category: 'ciencia_ficcion',
    year: 2023,
    genre: 'Ciencia ficción · Aventura',
    emojis: '🦝 🚀 🌳 🎧 🌌',
    synopsis:
      'Una tripulación espacial disfuncional arriesga todo en una misión de rescate contrarreloj para salvar la vida de su ingenioso mapache.',
    director: 'James Gunn',
    castOrCharacters: 'Chris Pratt, Zoe Saldaña, Bradley Cooper como Rocket y Dave Bautista',
    trivia:
      'La escena del pasillo en plano secuencia fue coreografiada en una sola toma continua llena de acrobacias.',
  },

  // Animación y Familia (+8)
  {
    id: 'intensamente-2',
    title: 'Intensamente 2',
    aliases: ['Inside Out 2', 'Del Revés 2'],
    category: 'animacion',
    year: 2024,
    genre: 'Animación · Comedia dramática',
    emojis: '🧠 🧡 🏒 😰 🟣',
    synopsis:
      'Con la llegada de la pubertad y un campamento de hockey, el cuartel mental recibe una remodelación sorpresa y cuatro nuevas emociones toman el mando.',
    director: 'Kelsey Mann',
    castOrCharacters: 'Riley, Alegría, Ansiedad, Envidia, Ennui y Vergüenza',
    trivia:
      'Se convirtió en la película animada de Pixar más taquillera de la historia a nivel mundial.',
  },
  {
    id: 'super-mario-bros',
    title: 'Super Mario Bros.: La Película',
    aliases: ['Super Mario Bros', 'The Super Mario Bros. Movie', 'Mario Bros'],
    category: 'animacion',
    year: 2023,
    genre: 'Animación · Aventura',
    emojis: '🍄 👷‍♂️ 🐢 👑 ⭐',
    synopsis:
      'Dos hermanos plomeros de Brooklyn caen por una tubería misteriosa a un reino de hongos y deben detener a un rey reptil que escupe fuego.',
    director: 'Aaron Horvath y Michael Jelenic',
    castOrCharacters: 'Mario, Luigi, Princesa Peach, Bowser y Donkey Kong',
    trivia:
      'La canción "Peaches" interpretada por Jack Black ingresó en el ranking Billboard Hot 100.',
  },
  {
    id: 'spider-man-spider-verso',
    title: 'Spider-Man: A Través del Spider-Verso',
    aliases: [
      'A Través del Spider-Verso',
      'Across the Spider-Verse',
      'Spider-Man Across the Spider-Verse',
      'Spider-Man Cruzando el Multiverso',
    ],
    category: 'animacion',
    year: 2023,
    genre: 'Animación · Acción',
    emojis: '🕷️ 🎨 🌀 🚆 🎧',
    synopsis:
      'Un adolescente de Brooklyn viaja por dimensiones de estilos artísticos distintos y enfrenta a una sociedad de variantes arácnidas para cambiar su destino.',
    director: 'Joaquim Dos Santos, Kemp Powers y Justin K. Thompson',
    castOrCharacters: 'Miles Morales, Gwen Stacy y Miguel O\'Hara',
    trivia:
      'Cada dimensión visitada posee su propia técnica de animación, desde acuarela hasta estética punk de collage.',
  },
  {
    id: 'encanto',
    title: 'Encanto',
    aliases: [],
    category: 'animacion',
    year: 2021,
    genre: 'Animación · Musical',
    emojis: '🕯️ 🦋 🏠 🌺 🎹',
    synopsis:
      'En las montañas de Colombia, cada miembro de una familia mágica recibe un don especial excepto una joven que descubre que la magia corre peligro.',
    director: 'Jared Bush y Byron Howard',
    castOrCharacters: 'Mirabel Madrigal, Abuela Alma, Luisa, Isabela y Bruno',
    trivia:
      'El tema "No se habla de Bruno" superó en popularidad mundial a clásicos históricos de Disney en listas musicales.',
  },
  {
    id: 'robot-salvaje',
    title: 'Robot Salvaje',
    aliases: ['The Wild Robot'],
    category: 'animacion',
    year: 2024,
    genre: 'Animación · Ciencia ficción',
    emojis: '🤖 🪿 🦊 🌲 🌊',
    synopsis:
      'Una unidad robótica naufraga en una isla deshabitada, aprende a comunicarse con la fauna local y termina criando a un ganso huérfano.',
    director: 'Chris Sanders',
    castOrCharacters: 'Roz, el zorro Fink y el ganso Brightbill',
    trivia:
      'Su estilo visual mezcla animación 3D con texturas pintadas a mano inspiradas en ilustraciones de libros infantiles.',
  },
  {
    id: 'gato-con-botas-ultimo-deseo',
    title: 'El Gato con Botas: El Último Deseo',
    aliases: ['El Gato con Botas 2', 'Puss in Boots: The Last Wish', 'El Último Deseo'],
    category: 'animacion',
    year: 2022,
    genre: 'Animación · Aventura',
    emojis: '🐱 🥾 🗡️ ⭐ 🐺',
    synopsis:
      'Al descubrir que gastó ocho de sus nueve vidas, un felino espadachín sale en busca de una estrella mágica mientras huye de un implacable lobo.',
    director: 'Joel Crawford',
    castOrCharacters: 'Gato con Botas, Kitty Patitas Suaves, Perrito y la Muerte',
    trivia:
      'Sus secuencias de pelea cambiaron de tasa de cuadros por segundo para dar un aire de cómic pintado en movimiento.',
  },
  {
    id: 'soul',
    title: 'Soul',
    aliases: [],
    category: 'animacion',
    year: 2020,
    genre: 'Animación · Comedia dramática',
    emojis: '🎹 🎷 👻 🗽 ✨',
    synopsis:
      'Un profesor de música apasionado por el jazz sufre un accidente justo antes de su gran oportunidad y su alma intenta volver a su cuerpo desde el más allá.',
    director: 'Pete Docter',
    castOrCharacters: 'Joe Gardner y el alma 22',
    trivia:
      'Ganó el Óscar a Mejor Película Animada y Mejor Banda Sonora con composiciones de Jon Batiste, Trent Reznor y Atticus Ross.',
  },
  {
    id: 'flow',
    title: 'Flow',
    aliases: ['Flow, un Mundo que Salvar'],
    category: 'animacion',
    year: 2024,
    genre: 'Animación · Aventura',
    emojis: '🐈‍⬛ ⛵ 🌊 🐶 🦜',
    synopsis:
      'Sin una sola palabra de diálogo, un gato negro solitario sobrevive a una inundación gigante compartiendo un velero con otros animales muy distintos.',
    director: 'Gints Zilbalodis',
    castOrCharacters: 'Un gato negro, un carpincho, un lémur, un perro y un ave',
    trivia:
      'Fue creada con el software gratuito Blender y ganó el Óscar a Mejor Película Animada representando a Letonia.',
  },

  // Drama y Clásicos (+6)
  {
    id: 'oppenheimer',
    title: 'Oppenheimer',
    aliases: [],
    category: 'drama_clasicos',
    year: 2023,
    genre: 'Drama · Biografía histórica',
    emojis: '⚛️ 💥 🎩 🏜️ 📜',
    synopsis:
      'El físico teórico que dirigió el Proyecto Manhattan en Nuevo México enfrenta las consecuencias morales y políticas de su invento tras la guerra.',
    director: 'Christopher Nolan',
    castOrCharacters: 'Cillian Murphy, Robert Downey Jr., Emily Blunt y Matt Damon',
    trivia:
      'La explosión de la prueba Trinity se recreó sin gráficos generados por computadora usando explosivos y efectos físicos.',
  },
  {
    id: 'anora',
    title: 'Anora',
    aliases: [],
    category: 'drama_clasicos',
    year: 2024,
    genre: 'Drama · Comedia negra',
    emojis: '💍 🗽 🍾 💸 ❄️',
    synopsis:
      'Una joven bailarina de Brooklyn se casa impulsivamente con el hijo de un oligarca ruso, desatando una caótica cacería en Nueva York para anular la boda.',
    director: 'Sean Baker',
    castOrCharacters: 'Mikey Madison como Ani, Mark Eydelshteyn y Yura Borisov',
    trivia:
      'Ganó la Palma de Oro en Cannes y luego 5 premios Óscar, incluyendo Mejor Película.',
  },
  {
    id: 'los-asesinos-de-la-luna',
    title: 'Los Asesinos de la Luna',
    aliases: ['Killers of the Flower Moon', 'Asesinos de la Luna'],
    category: 'drama_clasicos',
    year: 2023,
    genre: 'Drama · Crimen histórico',
    emojis: '🛢️ 💰 🌕 🤠 ⚖️',
    synopsis:
      'En la década de 1920, una serie de misteriosas muertes sacude a la nación indígena Osage luego de que hallaran petróleo bajo sus tierras.',
    director: 'Martin Scorsese',
    castOrCharacters: 'Leonardo DiCaprio, Lily Gladstone y Robert De Niro',
    trivia:
      'Lily Gladstone fue la primera mujer indígena estadounidense nominada al Óscar a Mejor Actriz.',
  },
  {
    id: 'conclave',
    title: 'Cónclave',
    aliases: ['Conclave'],
    category: 'drama_clasicos',
    year: 2024,
    genre: 'Drama · Suspenso',
    emojis: '⛪ 🗳️ 💨 🕯️ ✉️',
    synopsis:
      'Tras la muerte repentina del Papa, el decano del colegio cardenalicio organiza la votación secreta a puertas cerradas mientras descubre oscuros secretos.',
    director: 'Edward Berger',
    castOrCharacters: 'Ralph Fiennes, Stanley Tucci, John Lithgow e Isabella Rossellini',
    trivia:
      'Como no se permite filmar en el Vaticano real, la Capilla Sixtina fue reconstruida a escala en los estudios Cinecittà de Roma.',
  },
  {
    id: 'la-ballena',
    title: 'La Ballena',
    aliases: ['The Whale'],
    category: 'drama_clasicos',
    year: 2022,
    genre: 'Drama',
    emojis: '🐋 🛋️ 📖 🍕 ☔',
    synopsis:
      'Un profesor de literatura recluido en su departamento dicta clases virtuales con la cámara apagada mientras intenta reconectar con su hija adolescente.',
    director: 'Darren Aronofsky',
    castOrCharacters: 'Brendan Fraser como Charlie, Sadie Sink y Hong Chau',
    trivia:
      'Brendan Fraser recibió una ovación de pie en Venecia y ganó el Óscar a Mejor Actor por este regreso al cine.',
  },
  {
    id: 'vidas-pasadas',
    title: 'Vidas Pasadas',
    aliases: ['Past Lives'],
    category: 'drama_clasicos',
    year: 2023,
    genre: 'Drama · Romance',
    emojis: '✈️ 🗽 🇰🇷 ☕ 🌉',
    synopsis:
      'Dos amigos de la infancia separados cuando ella emigra desde Seúl se reencuentran en Nueva York veinte años después para reflexionar sobre el destino.',
    director: 'Celine Song',
    castOrCharacters: 'Greta Lee como Nora, Teo Yoo y John Magaro',
    trivia:
      'Está inspirada en una experiencia real de la directora sentada en un bar entre su pareja y su amigo de infancia.',
  },

  // Comedia y Suspenso (+7)
  {
    id: 'barbie',
    title: 'Barbie',
    aliases: [],
    category: 'comedia_suspenso',
    year: 2023,
    genre: 'Comedia · Sátira',
    emojis: '💖 👠 🚗 🏖️ 🐴',
    synopsis:
      'Tras sufrir una crisis existencial en un mundo perfecto de plástico rosa, una muñeca viaja al mundo real acompañada por su devoto compañero.',
    director: 'Greta Gerwig',
    castOrCharacters: 'Margot Robbie, Ryan Gosling como Ken y America Ferrera',
    trivia:
      'El uso masivo de pintura rosa fluorescente en sus decorados generó escasez temporal de ese tono en la industria.',
  },
  {
    id: 'la-sustancia',
    title: 'La Sustancia',
    aliases: ['The Substance'],
    category: 'comedia_suspenso',
    year: 2024,
    genre: 'Terror corporal · Sátira',
    emojis: '💉 🟢 🪞 📺 ⭐',
    synopsis:
      'Una estrella televisiva despedida al cumplir cincuenta años compra un suero clandestino del mercado negro que promete crear una versión más joven de sí misma.',
    director: 'Coralie Fargeat',
    castOrCharacters: 'Demi Moore como Elisabeth Sparkle y Margaret Qualley como Sue',
    trivia:
      'Ganó el premio a Mejor Guion en el Festival de Cannes y el Óscar a Mejor Maquillaje y Peluquería.',
  },
  {
    id: 'saltburn',
    title: 'Saltburn',
    aliases: [],
    category: 'comedia_suspenso',
    year: 2023,
    genre: 'Suspenso · Comedia negra',
    emojis: '🏰 🛁 🦌 🍸 💃',
    synopsis:
      'Un estudiante becado en Oxford es invitado por un compañero aristocrático a pasar un verano inolvidable en la extravagante mansión familiar.',
    director: 'Emerald Fennell',
    castOrCharacters: 'Barry Keoghan como Oliver, Jacob Elordi como Felix y Rosamund Pike',
    trivia:
      'La canción "Murder on the Dancefloor" volvió a los rankings mundiales diecisiete años después gracias a su escena final.',
  },
  {
    id: 'wonka',
    title: 'Wonka',
    aliases: [],
    category: 'comedia_suspenso',
    year: 2023,
    genre: 'Comedia · Musical fantasía',
    emojis: '🍫 🎩 🦒 🎈 🏭',
    synopsis:
      'Un joven chocolatero lleno de inventos sueña con abrir su propia tienda en una ciudad europea controlada por un cartel codicioso de dulces.',
    director: 'Paul King',
    castOrCharacters: 'Timothée Chalamet como Willy Wonka y Hugh Grant como un Oompa Loompa',
    trivia:
      'Todos los chocolates que aparecen en cámara fueron elaborados por una chocolatier artesanal real durante el rodaje.',
  },
  {
    id: 'm3gan',
    title: 'M3GAN',
    aliases: ['Megan'],
    category: 'comedia_suspenso',
    year: 2022,
    genre: 'Terror · Ciencia ficción',
    emojis: '🤖 🎀 💃 🔪 📱',
    synopsis:
      'Una ingeniera diseña una muñeca con inteligencia artificial para acompañar a su sobrina huérfana, pero el prototipo toma demasiado en serio su deber de protegerla.',
    director: 'Gerard Johnstone',
    castOrCharacters: 'Allison Williams, Violet McGraw y Amie Donald',
    trivia:
      'Su baile viral antes de atacar en el pasillo se convirtió en fenómeno mundial en redes antes del estreno.',
  },
  {
    id: 'sonrie',
    title: 'Sonríe',
    aliases: ['Smile'],
    category: 'comedia_suspenso',
    year: 2022,
    genre: 'Terror psicológico · Suspenso',
    emojis: '😁 🏥 🧠 🕰️ 🔥',
    synopsis:
      'Luego de presenciar el traumático incidente de una paciente, una psiquiatra empieza a ver a personas desconocidas mirándola con una sonrisa inquietante.',
    director: 'Parker Finn',
    castOrCharacters: 'Sosie Bacon como la Dra. Rose Cotter y Kyle Gallner',
    trivia:
      'Nació a partir de un cortometraje previo del mismo director llamado Laura Hasn\'t Slept.',
  },
  {
    id: 'beetlejuice-beetlejuice',
    title: 'Beetlejuice Beetlejuice',
    aliases: ['Bitelchús Bitelchús', 'Beetlejuice 2'],
    category: 'comedia_suspenso',
    year: 2024,
    genre: 'Comedia · Fantasía oscura',
    emojis: '👻 🦓 💍 🪦 🪲',
    synopsis:
      'Tres generaciones de la familia Deetz regresan a su antigua casa tras una tragedia y su hija adolescente abre por accidente el portal al Más Allá.',
    director: 'Tim Burton',
    castOrCharacters: 'Michael Keaton, Winona Ryder, Jenna Ortega y Catherine O\'Hara',
    trivia:
      'Tim Burton insistió en usar maquetas, stop-motion y efectos prácticos para conservar el espíritu artesanal de 1988.',
  },

  // Cine Argentino y en Español (+5)
  {
    id: 'la-sociedad-de-la-nieve',
    title: 'La Sociedad de la Nieve',
    aliases: ['Society of the Snow'],
    category: 'cine_hispano',
    year: 2023,
    genre: 'Drama · Supervivencia',
    emojis: '✈️ 🏔️ ❄️ 🏉 🤝',
    synopsis:
      'En 1972, un avión que transportaba a un equipo de rugby uruguayo se estrella en un glaciar de los Andes y los sobrevivientes deben resistir en condiciones extremas.',
    director: 'J. A. Bayona',
    castOrCharacters: 'Enzo Vogrincic como Numa Turcatti, Agustín Pardella y Matías Recalt',
    trivia:
      'El rodaje se realizó en orden cronológico para que los actores experimentaran el desgaste físico real de los meses en la montaña.',
  },
  {
    id: 'cuando-acecha-la-maldad',
    title: 'Cuando Acecha la Maldad',
    aliases: ['When Evil Lurks'],
    category: 'cine_hispano',
    year: 2023,
    genre: 'Terror rural · Cine argentino',
    emojis: '🐐 🪓 🌾 😈 🚗',
    synopsis:
      'Dos hermanos de un pueblo rural argentino descubren a un hombre infectado por una presencia demoníaca y al intentar deshacerse de él desatan una plaga.',
    director: 'Demián Rugna',
    castOrCharacters: 'Ezequiel Rodríguez como Pedro y Demián Salomón como Jimi',
    trivia:
      'Fue la primera película latinoamericana en ganar el premio principal del prestigioso Festival de Sitges.',
  },
  {
    id: 'puan',
    title: 'Puan',
    aliases: [],
    category: 'cine_hispano',
    year: 2023,
    genre: 'Comedia dramática · Cine argentino',
    emojis: '📚 🏛️ 🎓 ☕ 🇦🇷',
    synopsis:
      'Un profesor de filosofía modesto y torpe intenta ganar la cátedra tras la muerte de su mentor, pero llega desde Europa un carismático colega rival.',
    director: 'María Alché y Benjamín Naishtat',
    castOrCharacters: 'Marcelo Subiotto como Marcelo Pena y Leonardo Sbaraglia',
    trivia:
      'Se filmó en las aulas reales de la Facultad de Filosofía y Letras de la UBA en Buenos Aires.',
  },
  {
    id: 'la-extorsion',
    title: 'La Extorsión',
    aliases: ['La Extorsion'],
    category: 'cine_hispano',
    year: 2023,
    genre: 'Suspenso · Cine argentino',
    emojis: '✈️ 🧳 🕵️ 📞 🇦🇷',
    synopsis:
      'Un piloto comercial experimentado oculta una falla médica para no perder su trabajo y los servicios de inteligencia lo obligan a llevar valijas sospechosas a Madrid.',
    director: 'Martino Zaidelis',
    castOrCharacters: 'Guillermo Francella como Alejandro Petrossián, Pablo Rago y Andrea Frigerio',
    trivia:
      'Fue uno de los thrillers argentinos más taquilleros de 2023 antes de llegar al streaming.',
  },
  {
    id: 'el-jockey',
    title: 'El Jockey',
    aliases: ['Kill the Jockey'],
    category: 'cine_hispano',
    year: 2024,
    genre: 'Comedia absurda · Drama argentino',
    emojis: '🏇 🏍️ 🎩 🏥 🇦🇷',
    synopsis:
      'Un jinete talentoso pero autodestructivo sufre un grave accidente el día de una carrera clave y despierta vagando irreconocible por las calles de Buenos Aires.',
    director: 'Luis Ortega',
    castOrCharacters: 'Nahuel Pérez Biscayart como Remo Manfredini y Úrsula Corberó',
    trivia:
      'Compitió por el León de Oro en Venecia y fue elegida para representar a Argentina en los premios Óscar y Goya.',
  },

  // === SERIES ICÓNICAS Y ACTUALES (40) ===

  // Acción y Aventura (+6)
  {
    id: 'the-last-of-us',
    mediaType: 'series',
    title: 'The Last of Us',
    aliases: ['TLOU'],
    category: 'accion_aventura',
    year: 2023,
    genre: 'Acción · Drama postapocalíptico',
    emojis: '🍄 🎸 🎒 🔫 🦒',
    synopsis:
      'Veinte años después de una pandemia provocada por un hongo, un contrabandista endurecido escolta a una adolescente inmune por un Estados Unidos en ruinas.',
    director: 'Craig Mazin y Neil Druckmann',
    castOrCharacters: 'Pedro Pascal como Joel y Bella Ramsey como Ellie',
    trivia:
      'Está basada en el aclamado videojuego homónimo y la primera temporada adaptó fielmente su historia principal.',
  },
  {
    id: 'the-mandalorian',
    mediaType: 'series',
    title: 'The Mandalorian',
    aliases: ['El Mandaloriano'],
    category: 'accion_aventura',
    year: 2019,
    genre: 'Ciencia ficción · Wéstern espacial',
    emojis: '🪖 🐸 🚀 ⚔️ 👶',
    synopsis:
      'Un cazarrecompensas solitario de la galaxia exterior acepta proteger a una pequeña criatura verde sensible a la Fuerza en lugar de entregarla.',
    director: 'Jon Favreau',
    castOrCharacters: 'Pedro Pascal como Din Djarin y Grogu ("Baby Yoda")',
    trivia:
      'Popularizó el uso de pantallas LED gigantes envolventes (StageCraft) para filmar escenarios virtuales en tiempo real.',
  },
  {
    id: 'the-boys',
    mediaType: 'series',
    title: 'The Boys',
    aliases: [],
    category: 'accion_aventura',
    year: 2019,
    genre: 'Acción · Sátira de superhéroes',
    emojis: '🦸‍♂️ 🥛 💥 🩸 🇺🇸',
    synopsis:
      'Un grupo de vigilantes sin poderes intenta desenmascarar y derribar a celebridades con superpoderes controladas por una mega corporación corrupta.',
    director: 'Eric Kripke',
    castOrCharacters: 'Karl Urban como Billy Butcher, Antony Starr como Homelander y Jack Quaid',
    trivia:
      'El personaje de Hughie fue diseñado originalmente con el rostro del actor Simon Pegg, quien luego interpretó a su padre en la serie.',
  },
  {
    id: 'cobra-kai',
    mediaType: 'series',
    title: 'Cobra Kai',
    aliases: ['Karate Kid'],
    category: 'accion_aventura',
    year: 2018,
    genre: 'Acción · Artes marciales',
    emojis: '🐍 🥋 🚗 🦅 🏆',
    synopsis:
      'Décadas después del torneo de 1984, un antiguo rival sin rumbo reabre un dojo de karate y reaviva su vieja rivalidad con su competidor exitoso.',
    director: 'Josh Heald, Jon Hurwitz y Hayden Schlossberg',
    castOrCharacters: 'Ralph Macchio como Daniel LaRusso y William Zabka como Johnny Lawrence',
    trivia:
      'Comenzó como serie original de YouTube Red antes de convertirse en fenómeno mundial en Netflix.',
  },
  {
    id: 'one-piece-serie',
    mediaType: 'series',
    title: 'One Piece',
    aliases: ['One Piece Live Action'],
    category: 'accion_aventura',
    year: 2023,
    genre: 'Aventura · Fantasía pirata',
    emojis: '🏴‍☠️ 👒 🍖 ⚔️ 🗺️',
    synopsis:
      'Un joven optimista con cuerpo elástico recluta a una tripulación variopinta para surcar mares peligrosos en busca del gran tesoro legendario.',
    director: 'Matt Owens y Steven Maeda',
    castOrCharacters: 'Iñaki Godoy como Monkey D. Luffy, Mackenyu y Emily Rudd',
    trivia:
      'Eiichiro Oda, creador del manga original, supervisó personalmente el casting y las grabaciones.',
  },
  {
    id: 'fallout-serie',
    mediaType: 'series',
    title: 'Fallout',
    aliases: [],
    category: 'accion_aventura',
    year: 2024,
    genre: 'Acción · Ciencia ficción',
    emojis: '☢️ 👍 🚪 🤖 🏜️',
    synopsis:
      'Doscientos años después del apocalipsis nuclear, una joven optimista sale de su refugio subterráneo y se topa con un yermo violento y un necrófago cazarrecompensas.',
    director: 'Graham Wagner y Geneva Robertson-Dworet',
    castOrCharacters: 'Ella Purnell como Lucy, Aaron Moten y Walton Goggins',
    trivia:
      'En lugar de adaptar la historia de un juego puntual, cuenta un relato original dentro del mismo universo retrofuturista.',
  },

  // Ciencia Ficción y Fantasía (+7)
  {
    id: 'stranger-things',
    mediaType: 'series',
    title: 'Stranger Things',
    aliases: ['Cosas Extrañas'],
    category: 'ciencia_ficcion',
    year: 2016,
    genre: 'Ciencia ficción · Suspenso ochentoso',
    emojis: '🚲 💡 🧇 👾 🎲',
    synopsis:
      'Tras la desaparición de un niño en un pueblo de Indiana en los años ochenta, sus amigos encuentran a una chica con poderes telequinéticos y un portal oscuro.',
    director: 'Matt y Ross Duffer',
    castOrCharacters: 'Millie Bobby Brown como Eleven, Finn Wolfhard y Winona Ryder',
    trivia:
      'Los hermanos Duffer presentaron el proyecto a más de quince cadenas que lo rechazaron antes de que Netflix lo aprobara.',
  },
  {
    id: 'dark',
    mediaType: 'series',
    title: 'Dark',
    aliases: [],
    category: 'ciencia_ficcion',
    year: 2017,
    genre: 'Ciencia ficción · Misterio alemán',
    emojis: '⏳ 🧥 ☢️ 🕳️ 🧬',
    synopsis:
      'La desaparición de dos chicos en un pequeño pueblo alemán rodeado de bosques destapa secretos familiares y ciclos temporales cada treinta y tres años.',
    director: 'Baran bo Odar y Jantje Friese',
    castOrCharacters: 'Louis Hofmann como Jonas Kahnwald y Lisa Vicari como Martha',
    trivia:
      'Sus creadores diseñaron la trama completa de tres temporadas con árboles genealógicos antes de rodar el final.',
  },
  {
    id: 'game-of-thrones',
    mediaType: 'series',
    title: 'Game of Thrones',
    aliases: ['Juego de Tronos', 'GOT'],
    category: 'ciencia_ficcion',
    year: 2011,
    genre: 'Fantasía épica · Drama',
    emojis: '🐉 ⚔️ 🐺 ❄️ 👑',
    synopsis:
      'Varias casas nobles conspiran y guerrean por el Trono de Hierro de Poniente mientras una amenaza helada despierta más allá de un muro gigante.',
    director: 'David Benioff y D. B. Weiss',
    castOrCharacters: 'Emilia Clarke, Kit Harington, Peter Dinklage y Lena Headey',
    trivia:
      'Ganó 59 premios Emmy, convirtiéndose en la serie dramática más premiada en la historia de los galardones.',
  },
  {
    id: 'la-casa-del-dragon',
    mediaType: 'series',
    title: 'La Casa del Dragón',
    aliases: ['House of the Dragon', 'HOTD'],
    category: 'ciencia_ficcion',
    year: 2022,
    genre: 'Fantasía épica · Drama',
    emojis: '🐉 🔥 👑 ⚔️ 🏰',
    synopsis:
      'Doscientos años antes de la guerra por el trono, la dinastía de jinetes de dragones se divide en una sangrienta guerra civil por la sucesión real.',
    director: 'Ryan Condal y George R. R. Martin',
    castOrCharacters: 'Emma D\'Arcy como Rhaenyra, Matt Smith como Daemon y Olivia Cooke',
    trivia:
      'Los diseñadores crearon diecisiete especies distintas de dragones diferenciadas por forma de cráneo y comportamiento.',
  },
  {
    id: 'black-mirror',
    mediaType: 'series',
    title: 'Black Mirror',
    aliases: ['Espejo Negro'],
    category: 'ciencia_ficcion',
    year: 2011,
    genre: 'Ciencia ficción · Antología',
    emojis: '📱 🪞 🤖 👁️ ⚡',
    synopsis:
      'Cada episodio independiente explora el lado oscuro e inquietante de la tecnología moderna, las redes sociales y la vigilancia digital.',
    director: 'Charlie Brooker',
    castOrCharacters: 'Antología con elencos rotativos en cada capítulo',
    trivia:
      'El título alude al reflejo oscuro que vemos en la pantalla apagada de un celular, televisor o monitor.',
  },
  {
    id: 'severance',
    mediaType: 'series',
    title: 'Severance',
    aliases: ['Separación'],
    category: 'ciencia_ficcion',
    year: 2022,
    genre: 'Ciencia ficción · Suspenso laboral',
    emojis: '🏢 🧠 🎈 🐐 🪪',
    synopsis:
      'Los empleados de una corporación se someten a un procedimiento quirúrgico que divide por completo sus recuerdos laborales de su vida personal.',
    director: 'Dan Erickson y Ben Stiller',
    castOrCharacters: 'Adam Scott como Mark Scout, Britt Lower, John Turturro y Zach Cherry',
    trivia:
      'El diseño minimalista y retro de las oficinas se inspiró en las arquitecturas de Eero Saarinen y computadoras antiguas.',
  },
  {
    id: 'lost',
    mediaType: 'series',
    title: 'Lost',
    aliases: ['Perdidos'],
    category: 'ciencia_ficcion',
    year: 2004,
    genre: 'Misterio · Aventura',
    emojis: '✈️ 🏝️ 🐻‍❄️ 🔢 🕳️',
    synopsis:
      'Los sobrevivientes de un vuelo comercial estrellado en una isla tropical descubren búnkeres secretos, números malditos y fenómenos inexplicables.',
    director: 'J. J. Abrams, Damon Lindelof y Jeffrey Lieber',
    castOrCharacters: 'Matthew Fox como Jack, Evangeline Lilly como Kate y Josh Holloway',
    trivia:
      'El episodio piloto fue en su momento el más costoso de la televisión abierta estadounidense, incluyendo partes reales de un avión.',
  },

  // Animación (+7)
  {
    id: 'los-simpson',
    mediaType: 'series',
    title: 'Los Simpson',
    aliases: ['The Simpsons', 'Simpsons'],
    category: 'animacion',
    year: 1989,
    genre: 'Animación · Comedia satírica',
    emojis: '🍩 ☢️ 🛋️ 🍺 🎷',
    synopsis:
      'Las desventuras cotidianas de una familia amarilla en la ciudad de Springfield, encabezada por un padre amante de las rosquillas que trabaja en una planta nuclear.',
    director: 'Matt Groening',
    castOrCharacters: 'Homero, Marge, Bart, Lisa y Maggie Simpson',
    trivia:
      'Se eligió el color amarillo brillante para sus personajes con el fin de llamar la atención al hacer zapping.',
  },
  {
    id: 'arcane',
    mediaType: 'series',
    title: 'Arcane',
    aliases: ['Arcane: League of Legends'],
    category: 'animacion',
    year: 2021,
    genre: 'Animación · Fantasía steampunk',
    emojis: '💣 💙 🥊 ⚙️ 🧪',
    synopsis:
      'Dos hermanas huérfanas terminan en bandos opuestos de una guerra entre una utopía tecnológica y una ciudad subterránea oprimida.',
    director: 'Christian Linke y Alex Yee',
    castOrCharacters: 'Vi, Jinx, Jayce y Caitlyn',
    trivia:
      'El estudio francés Fortiche tardó seis años en desarrollar y animar la primera temporada cuadro por cuadro.',
  },
  {
    id: 'rick-y-morty',
    mediaType: 'series',
    title: 'Rick y Morty',
    aliases: ['Rick and Morty'],
    category: 'animacion',
    year: 2013,
    genre: 'Animación · Ciencia ficción',
    emojis: '🧪 🌀 🥒 🛸 👴',
    synopsis:
      'Un científico genial, cínico y alcohólico arrastra a su nervioso nieto adolescente a peligrosas aventuras por dimensiones paralelas.',
    director: 'Justin Roiland y Dan Harmon',
    castOrCharacters: 'Rick Sanchez, Morty Smith, Summer, Beth y Jerry',
    trivia:
      'Nació originalmente como una breve parodia animada irreverente de Volver al Futuro.',
  },
  {
    id: 'gravity-falls',
    mediaType: 'series',
    title: 'Gravity Falls',
    aliases: ['Gravity Falls: Un Verano de Misterios'],
    category: 'animacion',
    year: 2012,
    genre: 'Animación · Misterio',
    emojis: '🌲 🧢 📖 🔺 🐷',
    synopsis:
      'Dos hermanos mellizos pasan el verano en la cabaña turística de su tío abuelo en Oregón, donde un diario escondido revela criaturas sobrenaturales.',
    director: 'Alex Hirsch',
    castOrCharacters: 'Dipper Pines, Mabel Pines, el Tío Stan y Bill Clave',
    trivia:
      'Al final de cada episodio aparecen mensajes ocultos encriptados con distintos cifrados para que resuelvan los fans.',
  },
  {
    id: 'avatar-leyenda-aang',
    mediaType: 'series',
    title: 'Avatar: La Leyenda de Aang',
    aliases: [
      'Avatar La Leyenda de Aang',
      'Avatar: The Last Airbender',
      'El Último Maestro del Aire',
    ],
    category: 'animacion',
    year: 2005,
    genre: 'Animación · Aventura fantasía',
    emojis: '💨 🌊 🪨 🔥 🦬',
    synopsis:
      'Despertado de un iceberg tras cien años, el único maestro capaz de dominar los cuatro elementos viaja con sus amigos para detener la guerra de la Nación del Fuego.',
    director: 'Michael Dante DiMartino y Bryan Konietzko',
    castOrCharacters: 'Aang, Katara, Sokka, Toph y el príncipe Zuko',
    trivia:
      'Cada estilo de control elemental se coreografió inspirándose en un arte marcial chino real diferente.',
  },
  {
    id: 'bojack-horseman',
    mediaType: 'series',
    title: 'BoJack Horseman',
    aliases: ['BoJack'],
    category: 'animacion',
    year: 2014,
    genre: 'Animación · Comedia dramática',
    emojis: '🐴 🥃 🎬 🕶️ 🏠',
    synopsis:
      'Un caballo actor que protagonizó una comedia familiar en los noventa intenta relanzar su carrera en Hollywoo mientras lidia con sus propios demonios.',
    director: 'Raphael Bob-Waksberg',
    castOrCharacters: 'BoJack Horseman, Diane Nguyen, Todd Chavez y Princess Carolyn',
    trivia:
      'Incluye un episodio casi completamente mudo bajo el agua que fue aclamado como obra maestra televisiva.',
  },
  {
    id: 'bluey',
    mediaType: 'series',
    title: 'Bluey',
    aliases: [],
    category: 'animacion',
    year: 2018,
    genre: 'Animación · Familiar',
    emojis: '🐶 💙 🎈 🏡 🇦🇺',
    synopsis:
      'Una cachorra de pastor ganadero australiano llena de energía transforma cada día junto a su hermana y sus padres en juegos imaginativos inolvidables.',
    director: 'Joe Brumm',
    castOrCharacters: 'Bluey, Bingo, Bandit y Chilli Heeler',
    trivia:
      'Sus capítulos de siete minutos conquistaron tanto a chicos como a adultos por su mirada honesta sobre la crianza.',
  },

  // Drama y Clásicos (+7)
  {
    id: 'breaking-bad',
    mediaType: 'series',
    title: 'Breaking Bad',
    aliases: [],
    category: 'drama_clasicos',
    year: 2008,
    genre: 'Drama · Crimen',
    emojis: '🧪 🚐 💎 🎩 🍗',
    synopsis:
      'Un profesor de química de secundaria diagnosticado con cáncer terminal se asocia con un exalumno para fabricar metanfetamina y asegurar el futuro de su familia.',
    director: 'Vince Gilligan',
    castOrCharacters: 'Bryan Cranston como Walter White y Aaron Paul como Jesse Pinkman',
    trivia:
      'En la primera temporada los guionistas consideraron matar a Jesse Pinkman, pero la actuación de Aaron Paul cambió el plan.',
  },
  {
    id: 'better-call-saul',
    mediaType: 'series',
    title: 'Better Call Saul',
    aliases: ['Mejor Llama a Saul'],
    category: 'drama_clasicos',
    year: 2015,
    genre: 'Drama · Crimen legal',
    emojis: '⚖️ 💼 ☎️ 🚕 🍦',
    synopsis:
      'Años antes de asesorar a capos de Albuquerque, un abogado luchador y astuto intenta ganarse el respeto de su hermano mientras toma atajos cuestionables.',
    director: 'Vince Gilligan y Peter Gould',
    castOrCharacters: 'Bob Odenkirk como Jimmy McGill, Rhea Seehorn como Kim y Jonathan Banks',
    trivia:
      'Tiene el récord histórico de mayor cantidad de nominaciones al Emmy (53) sin llegar a ganar ninguno.',
  },
  {
    id: 'peaky-blinders',
    mediaType: 'series',
    title: 'Peaky Blinders',
    aliases: [],
    category: 'drama_clasicos',
    year: 2013,
    genre: 'Drama histórico · Crimen',
    emojis: '🧢 🪒 🥃 🐎 🇬🇧',
    synopsis:
      'En la Birmingham posterior a la Primera Guerra Mundial, una ambiciosa familia criminal de boinas con hojas de afeitar expande su imperio de apuestas ilegales.',
    director: 'Steven Knight',
    castOrCharacters: 'Cillian Murphy como Tommy Shelby, Helen McCrory y Paul Anderson',
    trivia:
      'La banda realmente existió en la Inglaterra de fines del siglo XIX y principios del XX.',
  },
  {
    id: 'succession',
    mediaType: 'series',
    title: 'Succession',
    aliases: ['Sucesión'],
    category: 'drama_clasicos',
    year: 2018,
    genre: 'Drama · Sátira familiar',
    emojis: '🚁 💼 📰 💰 👑',
    synopsis:
      'Cuando el envejecido patriarca de un conglomerado mediático global empieza a perder control, sus cuatro hijos compiten despiadadamente por heredar el mando.',
    director: 'Jesse Armstrong',
    castOrCharacters: 'Brian Cox como Logan Roy, Jeremy Strong, Kieran Culkin y Sarah Snook',
    trivia:
      'Los actores solían improvisar líneas finales después de terminar cada toma escrita para darle realismo incómodo.',
  },
  {
    id: 'the-bear',
    mediaType: 'series',
    title: 'The Bear',
    aliases: ['El Oso'],
    category: 'drama_clasicos',
    year: 2022,
    genre: 'Drama · Comedia culinaria',
    emojis: '🐻 🥪 🔪 👨‍🍳 ⏱️',
    synopsis:
      'Un joven chef premiado de alta cocina regresa a Chicago para hacerse cargo del caótico local de sándwiches que dejó su hermano tras una tragedia.',
    director: 'Christopher Storer',
    castOrCharacters: 'Jeremy Allen White como Carmy, Ayo Edebiri y Ebon Moss-Bachrach',
    trivia:
      'El reparto entrenó en cocinas profesionales reales para manejar los utensilios con velocidad y precisión auténticas.',
  },
  {
    id: 'the-crown',
    mediaType: 'series',
    title: 'The Crown',
    aliases: ['La Corona'],
    category: 'drama_clasicos',
    year: 2016,
    genre: 'Drama histórico · Biografía',
    emojis: '👑 🇬🇧 🏰 🐎 📰',
    synopsis:
      'Crónica a lo largo de varias décadas sobre el reinado de Isabel II, desde su joven coronación hasta las crisis políticas y familiares del siglo XX.',
    director: 'Peter Morgan',
    castOrCharacters: 'Claire Foy, Olivia Colman e Imelda Staunton como la Reina Isabel II',
    trivia:
      'Cada dos temporadas se renovaba por completo el elenco para reflejar el paso natural del tiempo en los personajes.',
  },
  {
    id: 'gambito-de-dama',
    mediaType: 'series',
    title: 'Gambito de Dama',
    aliases: ['The Queen\'s Gambit'],
    category: 'drama_clasicos',
    year: 2020,
    genre: 'Drama · Miniserie',
    emojis: '♟️ 👑 💊 ✈️ 🏆',
    synopsis:
      'Una joven huérfana prodigio aprende a jugar ajedrez con el conserje del sótano y asciende en los torneos de la Guerra Fría mientras lucha contra sus adicciones.',
    director: 'Scott Frank y Allan Scott',
    castOrCharacters: 'Anya Taylor-Joy como Beth Harmon',
    trivia:
      'El gran maestro Garry Kasparov colaboró como asesor para que todas las partidas mostradas en pantalla fueran reales y rigurosas.',
  },

  // Comedia y Suspenso (+7)
  {
    id: 'friends',
    mediaType: 'series',
    title: 'Friends',
    aliases: ['Amigos'],
    category: 'comedia_suspenso',
    year: 1994,
    genre: 'Comedia · Sitcom',
    emojis: '☕ 🛋️ 🦞 🔑 🗽',
    synopsis:
      'Seis amigos veinteañeros comparten departamento, romances, trabajos caóticos y largas charlas en una cafetería de Manhattan llamada Central Perk.',
    director: 'David Crane y Marta Kauffman',
    castOrCharacters: 'Rachel, Monica, Phoebe, Joey, Chandler y Ross',
    trivia:
      'El famoso sofá naranja de la cafetería fue rescatado del sótano de los estudios Warner Bros.',
  },
  {
    id: 'the-office',
    mediaType: 'series',
    title: 'The Office',
    aliases: ['La Oficina'],
    category: 'comedia_suspenso',
    year: 2005,
    genre: 'Comedia · Falso documental',
    emojis: '📎 ☕ 🖨️ 🥇 🏢',
    synopsis:
      'Un equipo de documental sigue la rutina de los empleados de una sucursal papelera de Pensilvania liderada por un jefe inapropiado pero ansioso de afecto.',
    director: 'Greg Daniels (basada en Ricky Gervais y Stephen Merchant)',
    castOrCharacters: 'Steve Carell como Michael Scott, John Krasinski, Jenna Fischer y Rainn Wilson',
    trivia:
      'El episodio "Dinner Party" fue tan divertido durante el rodaje que los actores rompían en risa continuamente en casi cada toma.',
  },
  {
    id: 'el-juego-del-calamar',
    mediaType: 'series',
    title: 'El Juego del Calamar',
    aliases: ['Squid Game', 'Juego del Calamar'],
    category: 'comedia_suspenso',
    year: 2021,
    genre: 'Suspenso · Supervivencia',
    emojis: '🦑 🟢 🔺 🍪 💵',
    synopsis:
      'Cientos de personas endeudadas aceptan competir en una serie de juegos infantiles tradicionales por un premio millonario, sin saber que perder significa morir.',
    director: 'Hwang Dong-hyuk',
    castOrCharacters: 'Lee Jung-jae como Gi-hun (Jugador 456)',
    trivia:
      'Su creador escribió la idea en 2009 y pasó más de diez años recibiendo rechazos por considerarla demasiado extrema.',
  },
  {
    id: 'merlina',
    mediaType: 'series',
    title: 'Merlina',
    aliases: ['Wednesday', 'Miércoles'],
    category: 'comedia_suspenso',
    year: 2022,
    genre: 'Comedia oscura · Misterio',
    emojis: '🖤 🕷️ 🖐️ 🎻 🏫',
    synopsis:
      'Expulsada de su colegio tradicional, la joven sombría de la familia Addams ingresa a una academia para marginados donde investiga una ola de asesinatos monstruosos.',
    director: 'Alfred Gough, Miles Millar y Tim Burton',
    castOrCharacters: 'Jenna Ortega como Merlina Addams y Emma Myers como Enid',
    trivia:
      'Jenna Ortega coreografió por su cuenta el baile del capítulo cuatro mientras tenía fiebre durante el rodaje.',
  },
  {
    id: 'ted-lasso',
    mediaType: 'series',
    title: 'Ted Lasso',
    aliases: [],
    category: 'comedia_suspenso',
    year: 2020,
    genre: 'Comedia · Deporte',
    emojis: '⚽ 🍪 👨🏻 🇬🇧 💬',
    synopsis:
      'Un optimista entrenador de fútbol americano universitario es contratado para dirigir un club de fútbol inglés sin saber absolutamente nada de sus reglas.',
    director: 'Jason Sudeikis, Bill Lawrence, Brendan Hunt y Joe Kelly',
    castOrCharacters: 'Jason Sudeikis, Hannah Waddingham, Brett Goldstein y Juno Temple',
    trivia:
      'El personaje nació en 2013 como protagonista de unos comerciales humorísticos de la cadena NBC para promocionar la Premier League.',
  },
  {
    id: 'the-white-lotus',
    mediaType: 'series',
    title: 'The White Lotus',
    aliases: ['El Loto Blanco'],
    category: 'comedia_suspenso',
    year: 2021,
    genre: 'Comedia negra · Misterio',
    emojis: '🪷 🏨 🍸 ⛵ 💀',
    synopsis:
      'Durante una semana de vacaciones en un resort paradisíaco de lujo, las tensiones entre huéspedes adinerados y empleados terminan en tragedia.',
    director: 'Mike White',
    castOrCharacters: 'Jennifer Coolidge como Tanya McQuoid y elenco rotativo',
    trivia:
      'Cada temporada cambia de hotel y destino turístico manteniendo el formato de misterio desde la primera escena.',
  },
  {
    id: 'bebe-reno',
    mediaType: 'series',
    title: 'Bebé Reno',
    aliases: ['Baby Reindeer', 'Mi Reno de Peluche'],
    category: 'comedia_suspenso',
    year: 2024,
    genre: 'Suspenso psicológico · Comedia negra',
    emojis: '🦌 🍺 📱 ✉️ 🎤',
    synopsis:
      'Un comediante frustrado que trabaja en un pub le invita un té gratis a una clienta solitaria y desata una obsesiva pesadilla de acoso con miles de mensajes.',
    director: 'Richard Gadd',
    castOrCharacters: 'Richard Gadd como Donny Dunn y Jessica Gunning como Martha',
    trivia:
      'El propio autor y protagonista adaptó su premiado unipersonal teatral basado en vivencias personales.',
  },

  // Argentino y en Español (+6)
  {
    id: 'los-simuladores',
    mediaType: 'series',
    title: 'Los Simuladores',
    aliases: ['Simuladores'],
    category: 'cine_hispano',
    year: 2002,
    genre: 'Suspenso · Comedia argentina',
    emojis: '🕶️ 🚬 🎭 📋 🇦🇷',
    synopsis:
      'Cuatro socios expertos en inteligencia y actuación montan elaborados operativos teatrales para resolver problemas cotidianos e imposibles de sus clientes.',
    director: 'Damián Szifron',
    castOrCharacters: 'Mario Santos, Pablo Lamponne, Emilio Ravenna y Gabriel Medina',
    trivia:
      'El mítico "¿Tenés fuego?" de Santos se convirtió en una de las frases más recordadas de la televisión argentina.',
  },
  {
    id: 'la-casa-de-papel',
    mediaType: 'series',
    title: 'La Casa de Papel',
    aliases: ['Money Heist', 'Casa de Papel'],
    category: 'cine_hispano',
    year: 2017,
    genre: 'Suspenso · Atraco español',
    emojis: '🎭 💰 🖨️ ☎️ 🇪🇸',
    synopsis:
      'Un misterioso estratega recluta a ocho criminales con nombres de ciudades para encerrarse durante días en la Fábrica Nacional de Moneda e imprimir millones.',
    director: 'Álex Pina',
    castOrCharacters: 'Álvaro Morte (El Profesor), Úrsula Corberó (Tokio) y Pedro Alonso (Berlín)',
    trivia:
      'Tras pasar casi desapercibida en su emisión original española, explotó como fenómeno global al sumarse a Netflix.',
  },
  {
    id: 'el-encargado',
    mediaType: 'series',
    title: 'El Encargado',
    aliases: ['Eliseo'],
    category: 'cine_hispano',
    year: 2022,
    genre: 'Comedia negra · Serie argentina',
    emojis: '🏢 🔑 🧹 🏊‍♂️ 🇦🇷',
    synopsis:
      'El astuto y manipulador portero de un edificio porteño de clase alta utiliza su conocimiento íntimo de cada vecino cuando intentan despedirlo para construir una pileta.',
    director: 'Mariano Cohn y Gastón Duprat',
    castOrCharacters: 'Guillermo Francella como Eliseo y Gabriel Goity como Zambrano',
    trivia:
      'Su enorme éxito llevó al sindicato real de encargados de edificios en Argentina a emitir comunicados públicos opinando sobre la serie.',
  },
  {
    id: 'el-marginal',
    mediaType: 'series',
    title: 'El Marginal',
    aliases: ['Marginal'],
    category: 'cine_hispano',
    year: 2016,
    genre: 'Drama · Carcelario argentino',
    emojis: '⛓️ 🔑 🐕 🔥 🇦🇷',
    synopsis:
      'Un expolicía se infiltra bajo identidad falsa en el penal de San Onofre para investigar un secuestro, enfrentándose a la banda que controla el patio.',
    director: 'Sebastián Ortega y Adrián Caetano',
    castOrCharacters: 'Juan Minujín como Pastor, Nicolás Furtado como Diosito y Claudio Rissi como Borges',
    trivia:
      'Se grabó en la antigua Cárcel de Caseros abandonada en Buenos Aires antes de su demolición parcial.',
  },
  {
    id: 'okupas',
    mediaType: 'series',
    title: 'Okupas',
    aliases: [],
    category: 'cine_hispano',
    year: 2000,
    genre: 'Drama urbano · Clásico argentino',
    emojis: '🏚️ 🐕 🍺 🎸 🇦🇷',
    synopsis:
      'Un estudiante de clase media queda a cargo de una casona antigua tomada en Buenos Aires y se adentra en la noche porteña junto a tres amigos.',
    director: 'Bruno Stagnaro',
    castOrCharacters: 'Rodrigo de la Serna como Ricardo, Diego Alonso como el Pollo, Ariel Staltari y Franco Tirri',
    trivia:
      'Para su remasterización en streaming veinte años después, Santiago Motorizado compuso nuevas canciones de reemplazo por derechos musicales.',
  },
  {
    id: 'division-palermo',
    mediaType: 'series',
    title: 'División Palermo',
    aliases: ['Division Palermo'],
    category: 'cine_hispano',
    year: 2023,
    genre: 'Comedia · Sátira argentina',
    emojis: '🚓 🦺 🦯 🐕 🇦🇷',
    synopsis:
      'La policía porteña crea una guardia urbana inclusiva como campaña de marketing sin armas, pero el peculiar equipo termina topándose con narcotraficantes reales.',
    director: 'Santiago Korovsky',
    castOrCharacters: 'Santiago Korovsky como Felipe, Pilar Gamboa, Daniel Hendler y Martín Garabal',
    trivia:
      'Ganó el premio Emmy Internacional a Mejor Comedia en 2024.',
  },
];
