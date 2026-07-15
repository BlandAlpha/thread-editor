import { useEffect, useState } from 'react'
import { useStore } from '../store/useStore'
import { useIsDesktop } from './useMedia'
import { TopBar } from './TopBar'
import { PhoneCanvas } from './PhoneCanvas'
import { ProfilePanel } from '../editor/ProfilePanel'
import { PropertyPanel, ThemeSettings } from '../editor/PropertyPanel'
import { TooltipProvider } from '@/components/ui/tooltip'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Separator } from '@/components/ui/separator'

export function App() {
  const isDesktop = useIsDesktop()
  useUndoShortcuts()
  return (
    <TooltipProvider delayDuration={300}>
      {isDesktop ? <DesktopLayout /> : <MobileLayout />}
    </TooltipProvider>
  )
}

// ---- Desktop: three columns (profiles | canvas | properties) --------------
function DesktopLayout() {
  return (
    <div className="flex h-full flex-col">
      <TopBar />
      <div className="flex min-h-0 flex-1">
        <aside className="w-60 flex-shrink-0 overflow-y-auto border-r bg-card p-3.5">
          <ProfilePanel />
        </aside>
        <main className="flex min-w-0 flex-1 flex-col bg-muted/40">
          <PhoneCanvas />
        </main>
        <aside className="w-[300px] flex-shrink-0 overflow-y-auto border-l bg-card p-4">
          <PropertyPanel />
        </aside>
      </div>
    </div>
  )
}

// ---- Mobile: full-screen canvas; block properties expand inline under the
// selected block (see EditableBlock), so there is no bottom dock to cover the
// content being edited. The drawer hosts profiles (inline-editable) + settings.
function MobileLayout() {
  const [drawer, setDrawer] = useState(false)

  return (
    <div className="flex h-full flex-col">
      <TopBar onMenu={() => setDrawer(true)} />
      <main className="flex min-h-0 flex-1 flex-col bg-muted/40">
        <PhoneCanvas />
      </main>

      <Sheet open={drawer} onOpenChange={setDrawer}>
        <SheetContent side="left" className="w-[85%] max-w-sm overflow-y-auto p-5">
          <SheetHeader>
            <SheetTitle>设置</SheetTitle>
          </SheetHeader>
          <div className="mt-4">
            <ProfilePanel inlineEdit />
            <Separator className="my-5" />
            <ThemeSettings />
          </div>
        </SheetContent>
      </Sheet>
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
