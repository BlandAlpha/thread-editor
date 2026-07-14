import type { Project } from '../model/types'
import { SCHEMA_VERSION } from '../model/types'
import { uid } from '../model/factory'

// Single-project JSON archives for export/import. Images are NOT included — the
// model only references them by key, so an exported file carries just the
// structure. On import, those keys resolve to nothing and avatars/photos fall
// back to their placeholder rendering until the user re-uploads.

const FILE_MARKER = 'thread-editor-project'

interface ProjectFile {
  app: typeof FILE_MARKER
  version: number
  project: Project
}

export function serializeProject(project: Project): string {
  const payload: ProjectFile = {
    app: FILE_MARKER,
    version: SCHEMA_VERSION,
    project,
  }
  return JSON.stringify(payload, null, 2)
}

// Trigger a browser download of the project as a .json file.
export function downloadProject(project: Project): void {
  const blob = new Blob([serializeProject(project)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${sanitize(project.name) || 'project'}.json`
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

// Parse an imported file into a fresh Project (new project id so it never
// collides with an existing one). Throws on anything that isn't a valid archive.
export function parseProjectFile(text: string): Project {
  const data = JSON.parse(text) as Partial<ProjectFile>
  if (data.app !== FILE_MARKER || !data.project) {
    throw new Error('不是有效的项目文件')
  }
  const p = data.project
  if (
    typeof p.id !== 'string' ||
    typeof p.theme !== 'string' ||
    !Array.isArray(p.profiles) ||
    !p.content
  ) {
    throw new Error('项目文件结构不正确')
  }
  // Strip any image keys — the referenced blobs don't travel with the file, so
  // leaving stale keys around would point at nothing. Placeholder rendering
  // already handles absent keys, but clearing them keeps the model honest.
  const project: Project = {
    ...p,
    id: uid('proj'),
    updatedAt: Date.now(),
    profiles: p.profiles.map((pr) => ({ ...pr, avatarKey: undefined })),
    content: stripContentImages(p.content),
  }
  return project
}

export function readFileAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsText(file)
  })
}

function stripContentImages(content: Project['content']): Project['content'] {
  if (content.kind === 'chat') {
    return {
      ...content,
      items: content.items.map((it) =>
        it.type === 'message' && it.body.kind === 'image'
          ? { ...it, body: { ...it.body, imageKey: undefined } }
          : it,
      ),
    }
  }
  if (content.kind === 'thread') {
    const strip = (post: any): any => ({
      ...post,
      imageKeys: [],
      children: post.children?.map(strip),
    })
    return { ...content, main: strip(content.main), replies: content.replies.map(strip) }
  }
  // gallery
  return { ...content, imageKeys: [] }
}

function sanitize(name: string): string {
  return name.replace(/[\\/:*?"<>|]+/g, '_').trim()
}
