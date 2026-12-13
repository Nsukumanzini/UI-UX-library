import { get, icon, reduced } from './ui'
import { rooms, type Work, works, roomOf, num } from './collection'

const panel = get<HTMLDialogElement>('#panel')
const storage = 'aurelle:favorites'
let list: string[] = []
try {
  list = JSON.parse(localStorage.getItem(storage) || '[]')
} catch {}
const saved = new Set(works.map((w) => w.id).filter((id) => Array.isArray(list) && list.includes(id)))
export const favorite = (work: Work) =>
  `<button class="save circle" data-save="${work.id}" aria-pressed="${saved.has(work.id)}" aria-label="Save ${work.title}" title="${saved.has(work.id) ? 'Remove from saved' : 'Save artwork'}">${icon('heart', 20)}</button>`
const closeButton = '<button class="circle panel-close" aria-label="Close">' + icon('close') + '</button>'
function show(kind: string, content: string) {
  panel.className = kind
  panel.innerHTML = closeButton + content
  get('.panel-close', panel).onclick = () => panel.close()
  if (!panel.open) panel.showModal()
  panel.scrollTop = 0
  if (!reduced.matches)
    panel.animate(
      [
        { opacity: 0, transform: 'translateY(15px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 330, easing: 'ease-out' },
    )
}
function label(title: string) {
  return `<p class="eyebrow">Aurelle</p><h2 id="panel-title">${title}</h2>`
}
export function setupPanels(
  index: () => number,
  go: (n: number) => void,
  open: (work: Work, sequence?: Work[]) => void,
  expand: () => void,
  enter: () => void,
  home: () => void,
) {
  let savedOnly = false
  panel.addEventListener('close', () => {
    if (!panel.open) panel.replaceChildren()
  })
  function roomPicker() {
    show(
      'picker',
      `${label('Room index')}
    <div class="room-grid">${rooms
      .map(
        (r, i) => `<button data-room="${i}" ${i === index() ? 'aria-current="true"' : ''}>
      <div class="room-image" style="background-image:url(/preview/${r.id}.webp)"></div>
      <div class="room-caption"><small>Room ${num(i + 1)}${i === index() ? ' · Current' : ''}</small><h3>${r.name}</h3></div>
      ${icon('upRight')}
    </button>`,
      )
      .join('')}</div>`,
    )
    panel.querySelectorAll<HTMLButtonElement>('[data-room]').forEach(
      (btn) =>
        (btn.onclick = () => {
          panel.close()
          go(Number(btn.dataset.room))
        }),
    )
  }

  function results() {
    const query = get<HTMLInputElement>('#search').value.trim().toLowerCase()
    const room = Number(get<HTMLSelectElement>('#filter').value)
    const matches = works.filter(
      (w) =>
        (room === -1 || roomOf(w) === room) &&
        (!savedOnly || saved.has(w.id)) &&
        (w.title + ' ' + w.artist + ' ' + w.series + ' ' + w.medium + ' ' + w.date)
          .toLowerCase()
          .includes(query),
    )
    get('#saved').setAttribute('aria-pressed', String(savedOnly))
    get('#saved span').textContent = 'Saved (' + saved.size + ')'
    const grid = get('.art-grid')
    grid.innerHTML = matches
      .map(
        (w, i) => `<article>
      <button class="art-card" data-work="${i}">
        <div class="crop" style="aspect-ratio:${w.ratio}"><img loading="lazy" decoding="async" src="/catalog/${w.id}.webp" alt=""></div>
        <h3>${w.title}</h3>
        <span>${w.artist} · ${w.preview ? 'Preview' : w.date}</span>
      </button>${favorite(w)}</article>`,
      )
      .join('')
    grid
      .querySelectorAll<HTMLButtonElement>('[data-work]')
      .forEach((btn, i) => (btn.onclick = () => open(matches[i], matches)))
    if (!matches.length) {
      const none = savedOnly && !saved.size
      grid.innerHTML = `<div class="empty"><h3>${none ? 'No saved artworks yet' : 'No works found'}</h3>
        <p>${none ? 'Select the heart on an artwork to save it here on this device.' : 'Try another title, artist or room.'}</p>
        <button class="pill">Show all works</button></div>`
      get('.empty button').onclick = collection
    }
  }
  function collection() {
    savedOnly = false
    show(
      'collection',
      `${label('The Collection')}
      <div class="filters">
        <label>${icon('search', 20)}<input type="search" id="search" aria-label="Search by artist or title" placeholder="Search by artist or title"></label>
        <label><select id="filter" aria-label="Filter by room"><option value="-1">All rooms</option>${rooms.map((r, i) => `<option value="${i}">${r.name}</option>`).join('')}</select>${icon('down', 18)}</label>
        <button id="saved" class="pill">${icon('heart', 17)}<span></span></button>
      </div>
      <div class="art-grid" aria-live="polite"></div>`,
    )
    get('#search').oninput = results
    get('#filter').onchange = results
    get('#saved').onclick = () => {
      savedOnly = !savedOnly
      results()
    }
    results()
  }
  function menu() {
    show(
      'menu',
      `<span id="panel-title" class="wordmark">${get('#stage').inert ? '<img src="/studio/4ever-yung-logo-transparent.png" style="width:105px;filter:invert(1)" alt="4Ever Yung">' : '<img src="/mark.svg" alt="">Aurelle'}</span>
    <div class="menu-links">${['Reception', 'Gallery', 'Collection', 'Room index', 'About', document.fullscreenElement || document.body.classList.contains('immersive') ? 'Exit fullscreen' : 'Fullscreen'].map((s, i) => `<button data-action="${['home', 'gallery', 'collection', 'rooms', 'about', 'expand'][i]}">${s}${icon('upRight')}</button>`).join('')}</div>`,
    )
  }
  function about() {
    show(
      'about',
      `<div class="about-image"></div>
      <section>${label('About the gallery')}
      <p>Percy Mathebula brings his 4Ever Yung collection to Aurelle. Across five rooms, follow his use of colour from botanical portraits and wildlife studies to a neighbourhood mural and hand-painted shoes.</p>
      <p>Scroll, swipe or use the arrow keys to visit each work. After the third work in each room, the tour leads you through a doorway into the next one. Select an artwork to read its story, zoom in or save it to your collection on this device.</p>
      <button class="pill" data-action="rooms">Explore rooms ${icon('arrow', 19)}</button>
      <p class="credit">Photography from the <a href="/sources.txt" target="_blank" rel="noopener">4Ever Yung gallery</a>. The interiors are AI-generated. Preview labels use working titles, descriptions, dates, media and sample prices in South African rand. Contact the artist for a quote.</p></section>`,
    )
  }
  const actions: Record<string, () => void> = {
    home: () => {
      panel.close()
      home()
    },
    gallery: () => {
      panel.close()
      enter()
    },
    collection,
    rooms: roomPicker,
    about,
    expand: () => {
      panel.close()
      expand()
    },
  }
  get('#menu').onclick = menu
  document.addEventListener('click', (event) => {
    const target = (event.target as Element).closest<HTMLButtonElement>('button')
    if (!target) return
    if (target.dataset.action) actions[target.dataset.action]()
    const id = target.dataset.save
    if (!id) return
    if (saved.has(id)) saved.delete(id)
    else saved.add(id)
    try {
      localStorage.setItem(storage, JSON.stringify([...saved]))
    } catch {}
    for (const btn of document.querySelectorAll<HTMLButtonElement>(`[data-save="${id}"]`)) {
      btn.setAttribute('aria-pressed', String(saved.has(id)))
      btn.title = saved.has(id) ? 'Remove from saved' : 'Save artwork'
    }
    if (panel.open && panel.className === 'collection') {
      get('#saved span').textContent = 'Saved (' + saved.size + ')'
      if (savedOnly) results()
    }
  })
}
