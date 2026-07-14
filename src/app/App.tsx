import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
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
import { Button } from '@/components/ui/button'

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

// ---- Mobile: full-screen canvas + non-modal docked property panel ----------
// The property dock is a flex child (not an overlay): it shrinks the canvas
// rather than covering it, so messages above stay tappable and editable.
function MobileLayout() {
  const selection = useStore((s) => s.selection)
  const select = useStore((s) => s.select)
  const [drawer, setDrawer] = useState(false)
  const dockOpen = selection.kind !== 'none'

  return (
    <div className="flex h-full flex-col">
      <TopBar onMenu={() => setDrawer(true)} />
      <main className="flex min-h-0 flex-1 flex-col bg-muted/40">
        <PhoneCanvas />
        {dockOpen && (
          <div className="flex max-h-[42vh] flex-shrink-0 flex-col border-t bg-card shadow-[0_-2px_12px_rgba(0,0,0,.06)]">
            <div className="flex items-center justify-between px-4 pb-1 pt-2">
              <span className="text-xs font-semibold text-muted-foreground">
                {selection.kind === 'profile' ? '角色资料' : '属性'}
              </span>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={() => select({ kind: 'none' })}
              >
                <X />
              </Button>
            </div>
            <div className="overflow-y-auto px-4 pb-4">
              <PropertyPanel />
            </div>
          </div>
        )}
      </main>

      {/* Sheet hosts both the cast and the global interface settings, since the
          mobile layout has no always-visible right panel for theme settings. */}
      <Sheet open={drawer} onOpenChange={setDrawer}>
        <SheetContent side="left" className="w-[80%] max-w-sm overflow-y-auto p-5">
          <SheetHeader>
            <SheetTitle>设置</SheetTitle>
          </SheetHeader>
          <div className="mt-4">
            <ProfilePanel />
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
