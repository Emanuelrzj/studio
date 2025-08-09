import type { SportEvent, Ad, Column } from './types';

// Se utiliza la fecha actual como referencia para que los datos de prueba sean siempre relevantes.
const createDate = (daysFromNow: number, hour: number, minute: number) => {
  const date = new Date();
  date.setDate(date.getDate() + daysFromNow);
  date.setHours(hour, minute, 0, 0); 
  return date.toISOString();
};

export const mockEvents: SportEvent[] = [
  {
    id: '3',
    title: 'Boca Juniors vs. River Plate',
    description: 'Superclásico - Liga Profesional',
    thumbnailUrl: 'https://placehold.co/600x400/0033a0/ffc400.png',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    dateTime: createDate(0, 19, 0), // Today
    category: 'Fútbol',
    twitchChannel: 'segundotiempo',
  },
  {
    id: '5',
    title: 'Lakers vs. Celtics',
    description: 'Finales de la NBA - Juego 7',
    thumbnailUrl: 'https://placehold.co/600x400/552583/fdb927.png',
    videoUrl: 'https://player.vimeo.com/video/137857207',
    dateTime: createDate(0, 21, 0), // Today
    category: 'Básquet',
  },
  {
    id: '1',
    title: 'Real Madrid vs. Barcelona',
    description: 'El Clásico - La Liga',
    thumbnailUrl: 'https://placehold.co/600x400/004d98/ffffff.png',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    dateTime: createDate(1, 21, 0), // Tomorrow
    category: 'Fútbol',
    twitchChannel: 'segundotiempo',
  },
    {
    id: '4',
    title: 'Gran Premio de Monza',
    description: 'Carrera Principal - Fórmula 1',
    thumbnailUrl: 'https://placehold.co/600x400/ff0000/ffffff.png',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    dateTime: createDate(1, 10, 0), // Tomorrow
    category: 'Fórmula 1',
  },
  {
    id: '7',
    title: 'Bayern Munich vs. Borussia Dortmund',
    description: 'Der Klassiker - Bundesliga',
    thumbnailUrl: 'https://placehold.co/600x400/dc052d/fcd116.png',
    videoUrl: 'https://player.vimeo.com/video/137857207',
    dateTime: createDate(-1, 16, 30), // Yesterday
    category: 'Fútbol',
    score: '3 - 1',
    teamStats: [
      {
        name: 'Bayern Munich',
        stats: [
          { name: 'Posesión del balón', value: '62%' },
          { name: 'Tiros', value: '18' },
          { name: 'Tiros al arco', value: '7' },
          { name: 'Faltas', value: '10' },
          { name: 'Tarjetas amarillas', value: '1' },
          { name: 'Tarjetas rojas', value: '0' },
          { name: 'Fueras de juego', value: '2' },
          { name: 'Saques de esquina', value: '6' },
        ],
      },
      {
        name: 'Borussia Dortmund',
        stats: [
          { name: 'Posesión del balón', value: '38%' },
          { name: 'Tiros', value: '11' },
          { name: 'Tiros al arco', value: '4' },
          { name: 'Faltas', value: '14' },
          { name: 'Tarjetas amarillas', value: '3' },
          { name: 'Tarjetas rojas', value: '0' },
          { name: 'Fueras de juego', value: '3' },
          { name: 'Saques de esquina', value: '4' },
        ],
      },
    ]
  },
  {
    id: '2',
    title: 'Manchester United vs. Liverpool',
    description: 'North-West Derby - Premier League',
    thumbnailUrl: 'https://placehold.co/600x400/da291c/ffffff.png',
    videoUrl: 'https://player.vimeo.com/video/137857207',
    dateTime: createDate(2, 17, 30),
    category: 'Fútbol',
  },
  {
    id: '6',
    title: 'UFC 310: O\'Malley vs. Dvalishvili',
    description: 'Pelea por el título gallo',
    thumbnailUrl: 'https://placehold.co/600x400/d20a0a/000000.png',
    videoUrl: 'https://player.vimeo.com/video/137857207',
    dateTime: createDate(2, 23, 0),
    category: 'Peleas',
  },
  {
    id: '8',
    title: 'Carrera de F1 - Multicam',
    description: 'Sigue a tu piloto favorito - GP de Spa',
    thumbnailUrl: 'https://placehold.co/600x400/ff8800/ffffff.png',
    videoUrl: '', // No es necesario para multicam
    dateTime: createDate(3, 14, 0),
    category: 'Fórmula 1',
    isMulticam: true,
    cameras: [
      { name: 'Cámara Principal', url: 'https://player.vimeo.com/video/137857207' },
      { name: 'Onboard - Verstappen', url: 'https://player.vimeo.com/video/137857207' },
      { name: 'Onboard - Leclerc', url: 'https://player.vimeo.com/video/137857207' },
      { name: 'Pit Lane', url: 'https://player.vimeo.com/video/137857207' },
    ],
  },
];


export const mockAds: Ad[] = [
  {
    id: 'ad-1',
    title: 'Tu Marca Aquí',
    description: 'Patrocina este espacio y llega a miles de fanáticos del deporte.',
    imageUrl: 'https://placehold.co/600x400/e2e8f0/334155.png',
    linkUrl: '#',
  }
];

export const mockColumns: Column[] = [
  {
    id: 'col-1',
    slug: 'la-tactica-del-superclasico',
    title: 'Análisis Táctico: Las Claves del Último Superclásico',
    subtitle: 'Un desglose profundo de las estrategias que definieron el partido más importante del país.',
    content: 'El partido se definió en el mediocampo. La presión alta de River fue clave durante los primeros 20 minutos...\n\n### Puntos Clave\n\n- **Presión Alta:** El equipo local ahogó la salida de su rival.\n- **Errores Defensivos:** Un fallo en la marca costó el primer gol.\n- **Cambios Acertados:** Los suplentes cambiaron el ritmo del partido en la segunda mitad.',
    coverImageUrl: 'https://placehold.co/1200x600/0033a0/ffffff.png',
    author: {
      uid: 'mock-user-id-123',
      username: 'fan_de_prueba',
      image: 'https://placehold.co/40x40.png',
    },
    createdAt: createDate(-1, 10, 0),
    claps: 125,
    viewCount: 2500,
    tags: ['Fútbol', 'Táctica', 'River Plate', 'Boca Juniors'],
    status: 'published',
  },
  {
    id: 'col-2',
    slug: 'el-dilema-de-ferrari-en-monza',
    title: 'El Eterno Dilema de Ferrari en Monza: ¿Piloto 1 o Equipo?',
    subtitle: 'La estrategia en las paradas y las órdenes de equipo vuelven a ser protagonistas.',
    content: 'Monza es el templo de la velocidad, pero también el escenario de los dramas de Ferrari. Una vez más, la Scuderia se enfrenta a decisiones críticas que pueden definir un campeonato.\n\nEl problema no es la velocidad punta, sino la gestión de carrera...',
    coverImageUrl: 'https://placehold.co/1200x600/ff0000/ffffff.png',
    author: {
      uid: 'another-user',
      username: 'f1_analyst',
      image: 'https://placehold.co/40x40/cccccc/333333.png',
    },
    createdAt: createDate(-3, 15, 30),
    claps: 88,
    viewCount: 1800,
    tags: ['Fórmula 1', 'Ferrari', 'Estrategia'],
    status: 'published',
  },
];
