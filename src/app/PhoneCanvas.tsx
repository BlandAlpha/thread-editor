import { useStore } from '../store/useStore'
import { getRenderer, canvasBg } from '../themes/registry'
import { AddBlockRow } from '../editor/blocks'

// The editing canvas. Deliberately NOT a phone mock-up: a document-style sheet
// that fills the viewport height and scrolls naturally, so long conversations
// stay editable. Pixel-faithful phone-width rendering only matters at export
// time (ExportView renders at 390px off-screen).
//
// data-block-scroll marks this as the auto-scroll container for block drags.
// min-h-0 is what actually lets a flex child scroll instead of overflowing.
export function PhoneCanvas() {
  const project = useStore((s) => s.activeProject())
  const select = useStore((s) => s.select)
  if (!project) return null
  const Renderer = getRenderer(project.theme)

  return (
    <div
      data-block-scroll
      className="no-scrollbar min-h-0 flex-1 overflow-y-auto"
      onPointerDown={() => select({ kind: 'none' })}
    >
      <div
        className="mx-auto flex min-h-full w-full max-w-[520px] flex-col border-x shadow-sm"
        style={{ background: canvasBg(project.theme, project.themeConfig.dark) }}
      >
        <Renderer project={project} mode="edit" />
        <div className="flex-1" />
        <AddBlockRow />
      </div>
    </div>
  )
}
