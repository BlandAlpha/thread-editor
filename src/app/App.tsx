import { useEffect, useState } from 'react'
import { useStore } from '../store/useStore'
import { useIsDesktop } from './useMedia'
import { TopBar } from './TopBar'
import { PhoneCanvas } from './PhoneCanvas'
import { QuickBar } from '../editor/QuickBar'
import { ProfilePanel } from '../editor/ProfilePanel'
import { PropertyPanel } from '../editor/PropertyPanel'
import { BottomSheet } from './BottomSheet'
import { Drawer } from './Drawer'

export function App() {
  const isDesktop = useIsDesktop()
  useUndoShortcuts()
  return isDesktop ? <DesktopLayout /> : <MobileLayout />
}

// ---- Desktop: three columns (profiles | canvas | properties) --------------
function DesktopLayout() {
  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <TopBar />
      <div style={{ flex: 1, display: 'flex', minHeight: 0 }}>
        <aside style={leftCol}>
          <ProfilePanel />
        </aside>
        <main style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
          <PhoneCanvas />
          <QuickBar />
        </main>
        <aside style={rightCol}>
          <PropertyPanel />
        </aside>
      </div>
    </div>
  )
}

// ---- Mobile: full-screen canvas, drawer (left) + property bottom sheet -----
function MobileLayout() {
  const selection = useStore((s) => s.selection)
  const select = useStore((s) => s.select)
  const [drawer, setDrawer] = useState(false)
  const sheetOpen = selection.kind !== 'none'

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <TopBar onMenu={() => setDrawer(true)} />
      <main style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
        <PhoneCanvas />
        <QuickBar />
      </main>

      <Drawer open={drawer} onClose={() => setDrawer(false)} title="角色">
        <ProfilePanel />
      </Drawer>

      <BottomSheet open={sheetOpen} onClose={() => select({ kind: 'none' })}>
        <PropertyPanel />
      </BottomSheet>
    </div>
  )
}

function useUndoShortcuts() {
  const undo = useStore((s) => s.undo)
  const redo = useStore((s) => s.redo)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey
      if (!mod || e.key.toLowerCase() !== 'z') return
      // Let text editing inside inputs keep native undo.
      const el = e.target as HTMLElement
      if (el.isContentEditable || el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') return
      e.preventDefault()
      if (e.shiftKey) redo()
      else undo()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [undo, redo])
}

const leftCol: React.CSSProperties = {
  width: 240,
  borderRight: '1px solid #e1e4e8',
  background: '#fff',
  padding: 14,
  overflowY: 'auto',
  flexShrink: 0,
}
const rightCol: React.CSSProperties = {
  width: 300,
  borderLeft: '1px solid #e1e4e8',
  background: '#fff',
  padding: 16,
  overflowY: 'auto',
  flexShrink: 0,
}
