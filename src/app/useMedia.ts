import { useSyncExternalStore } from 'react'

// True when the viewport is at desktop width (≥1024px). Drives the three-column
// vs. single-column-with-sheets layout switch. Same state/components either way.
const query = '(min-width: 1024px)'

export function useIsDesktop(): boolean {
  return useSyncExternalStore(
    (cb) => {
      const mql = window.matchMedia(query)
      mql.addEventListener('change', cb)
      return () => mql.removeEventListener('change', cb)
    },
    () => window.matchMedia(query).matches,
    () => true,
  )
}
