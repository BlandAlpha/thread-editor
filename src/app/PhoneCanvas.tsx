import { useStore } from '../store/useStore'
import { getRenderer } from '../themes/registry'

// The centre stage: a fixed-width (390px) phone-shaped frame containing the
// live, editable theme render. Clicking empty space clears the selection.
export function PhoneCanvas() {
  const project = useStore((s) => s.activeProject())
  const select = useStore((s) => s.select)
  if (!project) return null
  const Renderer = getRenderer(project.theme)

  return (
    <div
      className="no-scrollbar"
      style={{
        flex: 1,
        overflowY: 'auto',
        display: 'flex',
        justifyContent: 'center',
        padding: '20px 12px 120px',
      }}
      onPointerDown={() => select({ kind: 'none' })}
    >
      <div
        style={{
          width: 390,
          minHeight: 680,
          background: '#fff',
          borderRadius: 28,
          overflow: 'hidden',
          boxShadow: '0 8px 40px rgba(0,0,0,.16)',
          alignSelf: 'flex-start',
        }}
      >
        <Renderer project={project} mode="edit" />
      </div>
    </div>
  )
}
