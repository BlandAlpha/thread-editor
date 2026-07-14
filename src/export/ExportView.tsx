import type { Project } from '../model/types'
import { getRenderer } from '../themes/registry'

export const EXPORT_WIDTH = 390

// A clean, capture-ready render of one page: the phone frame containing the
// theme in 'export' mode (no editing chrome, no status bar). Rounded corners
// are optional so exported images can look like a framed phone or a raw crop.
export function ExportView({
  project,
  rounded = false,
}: {
  project: Project
  rounded?: boolean
}) {
  const Renderer = getRenderer(project.theme)
  return (
    <div
      className="export-root"
      style={{
        width: EXPORT_WIDTH,
        background: '#fff',
        borderRadius: rounded ? 28 : 0,
        overflow: 'hidden',
      }}
    >
      <Renderer project={project} mode="export" />
    </div>
  )
}
