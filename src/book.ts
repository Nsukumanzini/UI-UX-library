import { get, icon, previous, reduced } from './ui'
import './book.css'

// Studio biography and photographs from 4Ever Yung’s About page.
const chapters = [
  {
    label: 'The studio',
    title: '4Ever Yung',
    subtitle: 'Graphics & Art',
    image: '/art/6175.webp',
    alt: 'Four of Percy’s botanical portraits side by side',
    copy: [
      'A family photograph becomes a painted portrait. A pair of shoes becomes a canvas. At 4Ever Yung Graphics & Art, Percy Mathebula paints for the people who will live with his work.',
      'His studio takes commissions for portraits on canvas, paper or wood, wildlife paintings, hand-painted clothing and shoes, and murals made for a particular space.',
    ],
  },
  {
    label: 'The founder',
    title: 'Percy Mathebula',
    subtitle: 'From the Vaal to Bushbuckridge',
    image: '/studio/percy-editorial.jpg',
    alt: 'Percy seated on outdoor benches in his red varsity jacket',
    copy: [
      'Percy Mathebula, also known as Percy Thebu Mapercent, is a visual artist, photographer and video creator. He founded 4Ever Yung Graphics & Art.',
      'Born in the Vaal in Gauteng, Percy grew up in Bushbuckridge, Mpumalanga. He remembers his father making things and his mother baking. Both encouraged him to find his own ways to create.',
    ],
  },
  {
    label: 'The artist statement',
    title: 'The Art of Survival',
    subtitle: 'Grief, memory and connection',
    image: '/studio/percy-portrait.jpg',
    alt: 'Studio portrait of Percy wearing a blue cap',
    copy: [
      'After his mother died in 2012, Percy turned to art. In his artist statement, he describes how making images helped him express feelings he struggled to put into words and gave him a sense of purpose.',
      'His paintings draw on personal experience to explore African history, its struggles and triumphs, and the wisdom passed between generations. He invites viewers to look for what connects them across different backgrounds.',
    ],
  },
  {
    label: 'Commissions',
    title: 'An idea of your own',
    subtitle: 'Working with Percy',
    image: '/art/6181.webp',
    alt: 'Hand-painted sneakers by Percy Mathebula',
    copy: [
      'A commission starts with a conversation. Bring a reference photograph, a colour you love or an idea for a wall. For a portrait, think about the surface and size. For a mural, include a photo and the dimensions of the space.',
      'Delivery is available across South Africa. Percy confirms the price, timing and delivery arrangements with you directly.',
    ],
  },
]
export function book(panel: HTMLDialogElement, show: (kind: string, content: string) => void) {
  let page = 0
  show(
    'story',
    `<div class="volume">
 <div class="spread" aria-live="polite"></div>
 <div class="binding">
 <button class="circle" id="back-page" aria-label="Previous chapter">${previous()}</button>
 <span></span>
 <button class="circle" id="forward-page" aria-label="Next chapter">${icon('arrow')}</button>
 </div></div>`,
  )
  const spread = get('.spread', panel),
    back = get<HTMLButtonElement>('#back-page'),
    next = get<HTMLButtonElement>('#forward-page')
  const count = get('.binding span')
  function read(n: number) {
    if (n < 0 || n >= chapters.length) return
    const direction = n - page
    page = n
    const c = chapters[n]
    spread.innerHTML = `<figure><img src="${c.image}" alt="${c.alt}"></figure>
  <article><small>${c.label}</small><h2 id="panel-title">${c.title}</h2>
  <h3>${c.subtitle}</h3>${c.copy.map((p) => '<p>' + p + '</p>').join('')}
  ${n === 3 ? '<a href="https://4everyung.vercel.app/customization/" target="_blank" rel="noopener">Start a commission ↗</a>' : ''}
  </article>`
    count.textContent = 'Chapter 0' + (n + 1) + ' / 0' + chapters.length
    back.disabled = n === 0
    next.disabled = n === chapters.length - 1
    if (direction && !reduced.matches) {
      const side = direction > 0 ? 'article' : 'figure'
      get(side, spread).animate(
        [
          { transform: 'perspective(1100px) rotateY(' + direction * 79 + 'deg)', opacity: 0.4 },
          { transform: 'perspective(1100px) rotateY(0)', opacity: 1 },
        ],
        { duration: 460, easing: 'cubic-bezier(.22,.75,.26,1)' },
      )
    }
    panel.scrollTop = 0
    if (document.activeElement === next && next.disabled) back.focus({ preventScroll: true })
    if (document.activeElement === back && back.disabled) next.focus({ preventScroll: true })
  }
  back.onclick = () => read(page - 1)
  next.onclick = () => read(page + 1)
  const events = new AbortController()
  panel.addEventListener('close', () => events.abort(), { once: true })
  panel.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault()
        read(page + (e.key === 'ArrowRight' ? 1 : -1))
      }
    },
    { signal: events.signal },
  )
  let start = 0
  spread.onpointerdown = (e) => {
    start = e.clientX
  }
  spread.onpointerup = (e) => {
    if (Math.abs(e.clientX - start) > 48) read(page + (e.clientX < start ? 1 : -1))
  }
  read(0)
}
