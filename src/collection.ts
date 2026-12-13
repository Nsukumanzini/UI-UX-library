export type Work = {
  id: string
  title: string
  artist: string
  date: string
  medium: string
  location: string
  note: string
}
export type Rect = [left: number, top: number, right: number, bottom: number]
// Vertical pairs at the left and right edges of a canvas in the reference view.
export type Quad = [x1: number, y1: number, bottom1: number, x2: number, y2: number, bottom2: number]
export interface Room {
  id: string
  name: string
  bounds: Rect
  frame: Rect
  canvas: Rect
  left: Quad
  right: Quad
  works: [Work, Work, Work]
}
const oil = 'Oil on canvas'
const leonardo = 'Leonardo da Vinci'
const vincent = 'Vincent van Gogh'
const monet = 'Claude Monet'
export const rooms: Room[] = [
  {
    id: 'salon',
    name: 'The Grand Salon',
    bounds: [181, 112, 1491, 780],
    frame: [454, 190, 1216, 606],
    canvas: [497, 229, 1173, 569],
    left: [11, 188, 554, 123, 240, 559],
    right: [1551, 264, 552, 1673, 189, 543],
    works: [
      {
        id: 'lake',
        title: 'Among the Sierra Nevada, California',
        artist: 'Albert Bierstadt',
        date: '1868',
        medium: oil,
        location: 'Smithsonian American Art Museum, Washington, DC',
        note: 'Follow the light down from the break in the clouds to the deer at the water’s edge. Bierstadt painted this vast Californian landscape in Rome. On tour in Europe, the canvas was sometimes hidden behind curtains until the moment of its unveiling.',
      },
      {
        id: 'madame',
        title: 'Madame X',
        artist: 'John Singer Sargent',
        date: '1883–84',
        medium: oil,
        location: 'The Metropolitan Museum of Art, New York',
        note: 'The long diagonal of the arm meets an almost horizontal line of shoulders. Virginie Gautreau’s pose took Sargent dozens of studies to resolve. After the scandal at the 1884 Paris Salon, he repainted a fallen dress strap upright.',
      },
      {
        id: 'oxbow',
        title: 'The Oxbow',
        artist: 'Thomas Cole',
        date: '1836',
        medium: oil,
        location: 'The Metropolitan Museum of Art, New York',
        note: 'A storm retreats from the bend of the Connecticut River. To the left, a broken tree rises out of the wilderness. To the right, cultivated fields divide the valley. Look near the lower center for the tiny figure of Cole at his easel.',
      },
    ],
  },
  {
    id: 'marble',
    name: 'The Marble Hall',
    bounds: [135, 60, 1445, 815],
    frame: [501, 266, 1158, 648],
    canvas: [545, 308, 1115, 607],
    left: [170, 462, 631, 221, 477, 635],
    right: [1472, 482, 630, 1518, 469, 627],
    works: [
      {
        id: 'canal',
        title: 'The Entrance to the Grand Canal, Venice',
        artist: 'Canaletto',
        date: 'c. 1730',
        medium: oil,
        location: 'Museum of Fine Arts, Houston',
        note: 'The dome of Santa Maria della Salute rises above a busy tangle of boats. Canaletto sets the white stone against blue sky, then breaks its reflection into hundreds of short, wavering strokes on the canal.',
      },
      {
        id: 'ermine',
        title: 'Lady with an Ermine',
        artist: leonardo,
        date: 'c. 1489–91',
        medium: 'Oil on walnut panel',
        location: 'Czartoryski Museum, Kraków',
        note: 'Cecilia Gallerani and the ermine turn together toward something outside the picture. The sitter’s slender fingers echo the animal’s stretching foreleg, linking their two movements in a single gesture.',
      },
      {
        id: 'lisa',
        title: 'Mona Lisa',
        artist: leonardo,
        date: 'c. 1503–19',
        medium: 'Oil on poplar panel',
        location: 'Musée du Louvre, Paris',
        note: 'The corners of the mouth dissolve into a delicate haze of shadow. Leonardo built this effect, known as sfumato, with thin layers of color. A similar softness makes the winding rivers and mountains recede into the distance.',
      },
    ],
  },
  {
    id: 'garden',
    name: 'The Garden Room',
    bounds: [303, 62, 1496, 759],
    frame: [533, 239, 1184, 591],
    canvas: [566, 273, 1151, 561],
    left: [-16, 168, 555, 51, 204, 555],
    right: [1588, 246, 553, 1676, 196, 555],
    works: [
      {
        id: 'pond',
        title: 'The Water Lily Pond',
        artist: monet,
        date: 'c. 1917–19',
        medium: oil,
        location: 'Albertina, Vienna · The Batliner Collection',
        note: 'A patch of sky slips between reflected trees and clusters of lilies. Monet leaves the bank out of view, so that looking down at the pond in his garden at Giverny also feels like looking up.',
      },
      {
        id: 'parasol',
        title: 'Woman with a Parasol',
        artist: monet,
        date: '1875',
        medium: oil,
        location: 'National Gallery of Art, Washington, DC',
        note: 'Seen from low in the grass, Camille Monet and her son Jean stand against a windblown sky. The quick strokes in Camille’s veil and the wildflowers at her feet catch the same gust of wind.',
      },
      {
        id: 'sunrise',
        title: 'Impression, Sunrise',
        artist: monet,
        date: '1872',
        medium: oil,
        location: 'Musée Marmottan Monet, Paris',
        note: 'A small disk of orange floats over the gray-blue harbor at Le Havre. The title of this painting gave a critic the word he used to mock the exhibitors of 1874. The artists would come to be known as the Impressionists.',
      },
    ],
  },
  {
    id: 'blue',
    name: 'The Blue Salon',
    bounds: [148, 95, 1524, 782],
    frame: [542, 215, 1137, 609],
    canvas: [586, 260, 1094, 570],
    left: [-5, 246, 551, 99, 291, 551],
    right: [1578, 303, 552, 1677, 253, 550],
    works: [
      {
        id: 'night',
        title: 'The Starry Night',
        artist: vincent,
        date: '1889',
        medium: oil,
        location: 'The Museum of Modern Art, New York',
        note: 'The view from Saint-Rémy inspired this night sky. Van Gogh added an imagined village below it. Its slender church spire answers the dark cypress on the left, carrying the eye from the sleeping houses into the swirling clouds.',
      },
      {
        id: 'irises',
        title: 'Irises',
        artist: vincent,
        date: '1889',
        medium: oil,
        location: 'J. Paul Getty Museum, Los Angeles',
        note: 'One white iris stands among the blue flowers. Van Gogh began painting the garden within days of arriving at the asylum in Saint-Rémy. Look closely at the varied silhouette he gives each bloom.',
      },
      {
        id: 'sunflowers',
        title: 'Sunflowers',
        artist: vincent,
        date: '1888',
        medium: oil,
        location: 'The National Gallery, London',
        note: 'Van Gogh painted sunflowers to welcome Paul Gauguin to the Yellow House in Arles. Against a yellow wall and table, he gives each flower its own texture, from thin lines of petals to raised dabs of thick paint.',
      },
    ],
  },
  {
    id: 'modern',
    name: 'The Modern Wing',
    bounds: [218, 132, 1454, 741],
    frame: [560, 265, 1187, 643],
    canvas: [564, 269, 1183, 639],
    left: [132, 376, 615, 189, 396, 612],
    right: [1452, 405, 609, 1536, 381, 611],
    works: [
      {
        id: 'composition',
        title: 'Composition VI',
        artist: 'Wassily Kandinsky',
        date: '1913',
        medium: oil,
        location: 'State Hermitage Museum, Saint Petersburg',
        note: 'Kandinsky began with the idea of a great flood. Long, dark diagonals cut through eddies of pink, white and blue. Try following a single line until it disappears into a new surge of color.',
      },
      {
        id: 'supremus',
        title: 'Supremus No. 55',
        artist: 'Kazimir Malevich',
        date: '1916',
        medium: oil,
        location: 'Krasnodar Regional Art Museum',
        note: 'Rectangles of color seem to drift in a white expanse. A narrow diagonal holds the heavier shapes in suspension. Malevich called his approach Suprematism, placing feeling at the center of abstraction.',
      },
      {
        id: 'red',
        title: 'Composition II in Red, Blue, and Yellow',
        artist: 'Piet Mondrian',
        date: '1930',
        medium: oil,
        location: 'Kunsthaus Zürich',
        note: 'The red field fills most of the canvas. A small blue square and a sliver of yellow counterbalance it. Look at the differences in the widths of the black lines and how they change the weight of each color.',
      },
    ],
  },
]
// From the central painting, the tour turns right and follows the long wall.
export const itinerary = (room: Room) => [room.works[0], room.works[2], room.works[1]]
export const works = rooms.flatMap(itinerary)
export const roomOf = (work: Work) => rooms.findIndex((room) => room.works.includes(work))
export const num = (n: number) => String(n).padStart(2, '0')
export const wrap = (n: number, length = rooms.length) => ((n % length) + length) % length
