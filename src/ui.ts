export const get = <T extends HTMLElement = HTMLElement>(selector: string, scope: ParentNode = document) =>
  scope.querySelector<T>(selector)!
const icons = {
  arrow: '<path d="M3 12h18m-7-7 7 7-7 7"/>',
  close: '<path d="m5 5 14 14M19 5 5 19"/>',
  plus: '<path d="M12 4v16M4 12h16"/>',
  minus: '<path d="M4 12h16"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx=".8"/><rect x="14" y="3" width="7" height="7" rx=".8"/><rect x="3" y="14" width="7" height="7" rx=".8"/><rect x="14" y="14" width="7" height="7" rx=".8"/>',
  enter: '<path d="M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6"/>',
  exit: '<path d="M9 3v6H3m18 0h-6V3m0 18v-6h6M3 15h6v6"/>',
  menu: '<path d="M2 9h20M2 16h20"/>',
  heart: '<path d="M12 21 3.8 13C-1.7 7.2 6 0 12 6.1 18 0 25.7 7.2 20.2 13Z"/>',
  zoom: '<circle cx="10.5" cy="10.5" r="7.5"/><path d="M16 16l5 5M7 10.5h7M10.5 7v7"/>',
  search: '<circle cx="10.5" cy="10.5" r="7.5"/><path d="M16 16l5 5"/>',
  mouse: '<rect x="6" y="1.5" width="12" height="21" rx="6"/><path d="M12 6v4"/>',
  upRight: '<path d="M5 19 19 5M5 5h14v14"/>',
  down: '<path d="m6 10 6 6 6-6"/>',
  swipe: '<path d="M1 12h22m-5-5 5 5-5 5M6 7l-5 5 5 5"/>',
}
export const icon = (name: keyof typeof icons, size = 22, extra = '') =>
  `<svg class="${extra}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`
export function previous() {
  return icon('arrow', 24, 'left')
}
export const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
export const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))
