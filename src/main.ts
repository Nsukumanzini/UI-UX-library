import { reception } from './reception'
import './style.css'
import { tour } from './scene'
import { get, icon, previous, reduced } from './ui'
import { rooms, works, num } from './collection'
import './panels.css'
import { setupPanels } from './panels'
import { setupSound } from './sound'
import { setupViewer } from './viewer'
const steps = get('#steps')
steps.innerHTML = rooms
  .map((room, i) => `<button aria-label="Room ${i + 1}, ${room.name}"></button>`)
  .join('')
get('#previous').innerHTML = previous()
get('#next').innerHTML = icon('arrow', 24)
get('#index').insertAdjacentHTML('afterbegin', icon('grid', 18))
get('#expand').innerHTML = icon('enter', 23)
get('#menu').innerHTML = icon('menu')
const plaque = get('.plaque')
function changeRoom(stop: number) {
  const n = Math.floor(stop / 3),
    work = works[stop]
  get('#next').title = stop % 3 === 2 ? 'Enter ' + rooms[(n + 1) % rooms.length].name : 'Next artwork'
  get('#previous').title =
    stop % 3 === 0 ? 'Return to ' + rooms[(n + rooms.length - 1) % rooms.length].name : 'Previous artwork'
  plaque.innerHTML = `<strong>${work.title}</strong><span>${work.artist} · ${work.preview ? 'Preview' : work.date}</span>`
  const info = get('.room-info')
  info.innerHTML = `<span class="eyebrow">Room ${num(n + 1)} / ${num(rooms.length)}<span class="count">Artwork ${num(stop + 1)} / ${works.length}</span></span><h1>${rooms[n].name}</h1>`
  if (!reduced.matches)
    info.animate(
      [
        { opacity: 0.1, transform: 'translateY(9px)' },
        { opacity: 1, transform: 'translateY(0)' },
      ],
      { duration: 540, easing: 'ease-out' },
    )
  for (const [i, btn] of [...steps.children].entries()) {
    if (i === n) btn.setAttribute('aria-current', 'true')
    else btn.removeAttribute('aria-current')
  }
}
const stride = setupSound(get('#sound'))
const museum = tour(changeRoom, (w) => openWork(w), stride)
get('#previous').onclick = () => museum.move(-1)
get('#next').onclick = () => museum.move(1)
steps.querySelectorAll('button').forEach((btn, i) => (btn.onclick = () => museum.room(i)))
const desk = reception(stride, museum.arrival)
const openWork = setupViewer((w) => {
  desk.hide()
  museum.visit(w)
}, museum.focus)
plaque.onclick = () => openWork(museum.work())
const expand = get('#expand')
function fullscreenUI() {
  const active = Boolean(document.fullscreenElement) || document.body.classList.contains('immersive')
  expand.ariaLabel = active ? 'Exit fullscreen' : 'Enter fullscreen'
  expand.innerHTML = icon(active ? 'exit' : 'enter', 23)
}
async function fullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else if (document.fullscreenEnabled) await document.documentElement.requestFullscreen()
    else document.body.classList.toggle('immersive')
  } catch {
    document.body.classList.toggle('immersive')
  }
  fullscreenUI()
}
document.addEventListener('fullscreenchange', fullscreenUI)
expand.onclick = fullscreen
setupPanels(
  museum.index,
  (n) => {
    desk.hide()
    museum.room(n)
  },
  openWork,
  fullscreen,
  desk.enter,
  () => {
    museum.room(0)
    desk.show()
  },
)
get('.wordmark').onclick = (e) => {
  e.preventDefault()
  desk.show()
  museum.room(0)
}
document.addEventListener('keydown', (e) => {
  if (document.querySelector('dialog[open]') || e.altKey || e.ctrlKey || e.metaKey) return
  if (desk.active() && !['Escape', 'f'].includes(e.key)) {
    if ((e.key === 'Enter' && e.target === document.body) || ['ArrowDown', 'ArrowRight'].includes(e.key)) {
      desk.enter()
      e.preventDefault()
    }
    return
  }
  switch (e.key) {
    case 'ArrowDown':
    case 'ArrowRight':
      museum.move(1)
      break
    case 'ArrowUp':
    case 'ArrowLeft':
      museum.move(-1)
      break
    case 'Enter':
      if (e.target === document.body) openWork(museum.work())
      else return
      break
    case 'Escape':
      document.body.classList.remove('immersive')
      fullscreenUI()
      break
    case 'f':
      fullscreen()
      break
    default:
      return
  }
  e.preventDefault()
})
