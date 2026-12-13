export type Work = {
  id: string
  title: string
  artist: string
  date: string
  medium: string
  series: string
  price: number
  preview: boolean
  ratio: number
  alternate?: string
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
        id: '6175',
        series: 'Botanical portraits',
        title: 'Botanical Portraits',
        artist: 'Percy Mathebula',
        date: '2024',
        medium: 'Acrylic on canvas',
        price: 18000,
        preview: true,
        note: 'Four faces line up on a studio bench. Follow the blue from one panel to the next as it moves from feathers to leaves to skin.',
        ratio: 1.4397905759162304,
      },
      {
        id: '6176',
        series: 'Botanical portraits',
        title: 'Blue in Bloom',
        artist: 'Percy Mathebula',
        date: '2024',
        medium: 'Acrylic on canvas',
        price: 6500,
        preview: true,
        note: 'An orange flower leans into a face painted in shades of blue. The curve of a gold earring echoes the petals above it.',
        ratio: 0.9145454545454546,
      },
      {
        id: '6177',
        series: 'Botanical portraits',
        title: 'Between the Leaves',
        artist: 'Percy Mathebula',
        date: '2024',
        medium: 'Acrylic on canvas',
        price: 6500,
        preview: true,
        note: 'Two blue flowers flank a steady gaze. A ribbon of warm light catches the cheeks and nose against the cool greens.',
        ratio: 0.9151572926596759,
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
        id: '6180',
        series: 'Wildlife studies',
        title: 'Wildlife Studies',
        artist: 'Percy Mathebula',
        date: '2023',
        medium: 'Acrylic on panel',
        price: 9600,
        preview: true,
        note: 'Six small panels turn the studio floor into a patchwork. A zebra’s stripes face a field of spots across a narrow gap.',
        ratio: 0.9145454545454546,
      },
      {
        id: '6179',
        series: 'Wildlife studies',
        title: 'Giraffe in Gold',
        artist: 'Percy Mathebula',
        date: '2023',
        medium: 'Acrylic on canvas',
        price: 4800,
        preview: true,
        note: 'Gold outlines trace the giraffe’s profile and divide its violet patches. The long neck rises from the bottom edge like a column.',
        ratio: 0.9151572926596759,
      },
      {
        id: '6174',
        series: 'Wildlife studies',
        title: 'A Flash of Blue',
        artist: 'Percy Mathebula',
        date: '2023',
        medium: 'Acrylic on canvas',
        price: 4200,
        preview: true,
        note: 'A blue frog stretches across a dense bed of red flowers. The bright line of its back cuts a diagonal through the petals.',
        ratio: 0.7090909090909091,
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
        id: '6187',
        series: 'Colourful exterior mural',
        title: 'Colourful Exterior Mural',
        artist: 'Percy Mathebula',
        date: '2025',
        medium: 'Exterior wall paint',
        price: 28000,
        preview: true,
        note: 'A green hill runs along the wall beneath a rainbow. Step back to see how the blue sky meets the pink corner of the building.',
        ratio: 1.332794830371567,
      },
      {
        id: '6185',
        series: 'Group portrait',
        title: 'Group Portrait',
        artist: 'Percy Mathebula',
        date: '2024',
        medium: 'Acrylic on canvas',
        price: 12500,
        preview: true,
        note: 'Four faces gather around a burst of laughter. Warm reds run through the clothes and shadows. Switch views to see the portrait in the artist’s hands.',
        ratio: 0.7496969696969698,
        alternate: '6186',
      },
      {
        id: '6188',
        series: 'Colourful exterior mural',
        title: 'Mural at Street Level',
        artist: 'Percy Mathebula',
        date: '2025',
        medium: 'Exterior wall paint',
        price: 28000,
        preview: true,
        note: 'A figure in front of the finished wall gives the mural its scale. The painted grass reaches almost to shoulder height.',
        ratio: 0.7496969696969698,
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
        id: '6173',
        series: 'Floral figure studies',
        title: 'Floral Figure Studies',
        artist: 'Percy Mathebula',
        date: '2025',
        medium: 'Acrylic on panel',
        price: 16000,
        preview: true,
        note: 'Four pink panels pair the contours of shoulders with clusters of flowers. In the lower pair, the blooms cover the faces entirely.',
        ratio: 0.7193939393939394,
      },
      {
        id: '6181',
        series: 'Hand-painted sneakers',
        title: 'Hand-Painted Sneakers',
        artist: 'Percy Mathebula',
        date: '2025',
        medium: 'Paint on sneakers',
        price: 2200,
        preview: true,
        note: 'A sweep of turquoise and orange follows the curved seams of a white sneaker. Small painted details gather near the heel.',
        ratio: 0.751503006012024,
      },
      {
        id: '6178',
        series: 'Botanical portraits',
        title: 'Yellow Chorus',
        artist: 'Percy Mathebula',
        date: '2024',
        medium: 'Acrylic on canvas',
        price: 6500,
        preview: true,
        note: 'Birds crowd around a monochrome face on a yellow ground. Their patterned feathers carry the eye from the hairline down to the shoulders.',
        ratio: 0.9145454545454546,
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
        id: '6182',
        series: 'Painted slip-ons',
        title: 'Painted Slip-Ons',
        artist: 'Percy Mathebula',
        date: '2025',
        medium: 'Paint on slip-ons',
        price: 1850,
        preview: true,
        note: 'Two black shoes become a pair of small paintings. Open jars nearby pick up the yellow, red and blue used across the toes.',
        ratio: 1.3345195729537367,
      },
      {
        id: '6184',
        series: 'Painted slip-ons',
        title: 'Slip-Ons in Detail',
        artist: 'Percy Mathebula',
        date: '2025',
        medium: 'Paint on slip-ons',
        price: 1850,
        preview: true,
        note: 'A gold circle glows against black fabric. On the other shoe, strokes of red and blue sweep around a painted face.',
        ratio: 0.751503006012024,
      },
      {
        id: '6183',
        series: 'Painted slip-ons',
        title: 'Slip-Ons in Profile',
        artist: 'Percy Mathebula',
        date: '2025',
        medium: 'Paint on slip-ons',
        price: 1850,
        preview: true,
        note: 'Seen from the side, the painted details form narrow bands of colour above each sole. Brushes and tubes frame the pair.',
        ratio: 0.6957328385899815,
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
