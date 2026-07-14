import { createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { snapdom } from '@zumer/snapdom'
import type { ChatItem, Project } from '../model/types'
import { ExportView, EXPORT_WIDTH } from './ExportView'

export interface ExportOptions {
  mode: 'long' | 'paged'
  rounded: boolean
  scale: number
  /** Page height / width for height-based pagination (e.g. 16/9). */
  ratio: number
  /** If set, put exactly N items per page instead of packing by height. */
  perPage: number | null
  /** If set, export only these item ids (single/few-item screenshots). */
  onlyIds: string[] | null
}

export interface ExportPage {
  blob: Blob
  url: string
  width: number
  height: number
  index: number
}

// Mount a React element into an off-screen host, wait for layout + fonts, run
// `fn` against the host, then clean up. Isolated from the live app tree so the
// capture never shows editing chrome or reflows the editor.
async function withMounted<T>(
  element: React.ReactElement,
  fn: (host: HTMLElement) => Promise<T>,
): Promise<T> {
  const host = document.createElement('div')
  host.style.cssText = 'position:fixed;left:-99999px;top:0;pointer-events:none;z-index:-1;'
  document.body.appendChild(host)
  const root = createRoot(host)
  root.render(element)
  // Two RAFs so React commits and the browser lays out before we measure.
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(null))))
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready
    } catch {
      /* fonts API best-effort */
    }
  }
  try {
    return await fn(host)
  } finally {
    root.unmount()
    host.remove()
  }
}

function chatItems(project: Project): ChatItem[] {
  return project.content.kind === 'chat' ? project.content.items : []
}

function withItems(project: Project, items: ChatItem[]): Project {
  if (project.content.kind !== 'chat') return project
  return { ...project, content: { ...project.content, items } }
}

async function captureHost(host: HTMLElement, scale: number, index: number): Promise<ExportPage> {
  const node = host.firstElementChild as HTMLElement
  const canvas = await snapdom.toCanvas(node, { scale, backgroundColor: '#ffffff' })
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/png'),
  )
  return {
    blob,
    url: URL.createObjectURL(blob),
    width: canvas.width,
    height: canvas.height,
    index,
  }
}

// Split chat items into pages. Never splits a single item across pages.
async function paginate(project: Project, opts: ExportOptions): Promise<ChatItem[][]> {
  const items = chatItems(project)
  if (!items.length) return [[]]

  if (opts.perPage && opts.perPage > 0) {
    const groups: ChatItem[][] = []
    for (let i = 0; i < items.length; i += opts.perPage) {
      groups.push(items.slice(i, i + opts.perPage))
    }
    return groups
  }

  // Height-based: measure once with everything mounted, then greedily pack.
  return withMounted(createElement(ExportView, { project }), async (host) => {
    const header = host.querySelector('[data-export-header]') as HTMLElement | null
    const headerH = header ? header.getBoundingClientRect().height : 0
    const heights = new Map<string, number>()
    host.querySelectorAll('[data-export-item]').forEach((el) => {
      const id = el.getAttribute('data-export-item')
      if (id) heights.set(id, (el as HTMLElement).getBoundingClientRect().height)
    })

    const pageH = EXPORT_WIDTH * opts.ratio
    const budget = Math.max(120, pageH - headerH - 24)
    const groups: ChatItem[][] = []
    let cur: ChatItem[] = []
    let acc = 0
    for (const it of items) {
      const h = (heights.get(it.id) ?? 0) + 4 // include the flex gap
      if (cur.length && acc + h > budget) {
        groups.push(cur)
        cur = []
        acc = 0
      }
      cur.push(it)
      acc += h
    }
    if (cur.length) groups.push(cur)
    return groups
  })
}

// Produce the export pages for a project. Long mode = one tall image; paged mode
// = one phone-sized image per page group.
export async function generatePages(
  project: Project,
  opts: ExportOptions,
): Promise<ExportPage[]> {
  let proj = project
  if (opts.onlyIds && opts.onlyIds.length && project.content.kind === 'chat') {
    const set = new Set(opts.onlyIds)
    proj = withItems(project, chatItems(project).filter((it) => set.has(it.id)))
  }

  if (opts.mode === 'long') {
    const page = await withMounted(
      createElement(ExportView, { project: proj, rounded: opts.rounded }),
      (host) => captureHost(host, opts.scale, 0),
    )
    return [page]
  }

  const groups = await paginate(proj, opts)
  const pages: ExportPage[] = []
  for (let i = 0; i < groups.length; i++) {
    const pageProj = withItems(proj, groups[i])
    const page = await withMounted(
      createElement(ExportView, { project: pageProj, rounded: opts.rounded }),
      (host) => captureHost(host, opts.scale, i),
    )
    pages.push(page)
  }
  return pages
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

export function downloadPage(page: ExportPage, baseName: string, total: number): void {
  const suffix = total > 1 ? `-${String(page.index + 1).padStart(2, '0')}` : ''
  downloadBlob(page.blob, `${baseName}${suffix}.png`)
}

export function revokePages(pages: ExportPage[]): void {
  pages.forEach((p) => URL.revokeObjectURL(p.url))
}
