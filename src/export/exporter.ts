import { createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { snapdom } from '@zumer/snapdom'
import type { Project } from '../model/types'
import { ExportView, EXPORT_WIDTH } from './ExportView'

export interface ExportOptions {
  mode: 'long' | 'paged'
  rounded: boolean
  scale: number
  /** Page height / width for height-based pagination (e.g. 16/9). */
  ratio: number
  /** If set, put exactly N blocks per page instead of packing by height. */
  perPage: number | null
  /** If set, export only these block ids (single/few-block screenshots). */
  onlyIds: string[] | null
}

export interface ExportPage {
  blob: Blob
  url: string
  width: number
  height: number
  index: number
}

interface BlockRect {
  id: string
  top: number
  bottom: number
}

// ---------------------------------------------------------------------------
// Theme-agnostic export. The renderer marks its nav bar with
// [data-export-header] and every message/post/comment with
// [data-export-item="<id>"]. We render the full ExportView once off-screen,
// capture it as one tall canvas, then slice pages at block boundaries — so a
// block is never split, and any theme that sets the markers paginates for free.
// ---------------------------------------------------------------------------

async function withMounted<T>(
  element: React.ReactElement,
  fn: (host: HTMLElement) => Promise<T>,
): Promise<T> {
  const host = document.createElement('div')
  host.style.cssText = 'position:fixed;left:-99999px;top:0;pointer-events:none;z-index:-1;'
  document.body.appendChild(host)
  const root = createRoot(host)
  root.render(element)
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(null))))
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready
    } catch {
      /* best-effort */
    }
  }
  try {
    return await fn(host)
  } finally {
    root.unmount()
    host.remove()
  }
}

function canvasToPage(canvas: HTMLCanvasElement, index: number): Promise<ExportPage> {
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (b) =>
        b
          ? resolve({
              blob: b,
              url: URL.createObjectURL(b),
              width: canvas.width,
              height: canvas.height,
              index,
            })
          : reject(new Error('toBlob failed')),
      'image/png',
    ),
  )
}

export async function generatePages(
  project: Project,
  opts: ExportOptions,
): Promise<ExportPage[]> {
  return withMounted(
    createElement(ExportView, {
      project,
      rounded: opts.mode === 'long' && opts.rounded,
    }),
    async (host) => {
      const rootEl = host.firstElementChild as HTMLElement
      const rootRect = rootEl.getBoundingClientRect()

      // Full capture first — pages are cropped from this single canvas.
      const full = await snapdom.toCanvas(rootEl, {
        scale: opts.scale,
        backgroundColor: '#ffffff',
      })

      if (opts.mode === 'long' && !opts.onlyIds?.length) {
        return [await canvasToPage(full, 0)]
      }

      const s = full.width / rootRect.width // device px per CSS px

      const headerEl = rootEl.querySelector('[data-export-header]') as HTMLElement | null
      const headerRect = headerEl?.getBoundingClientRect()
      const headerTop = headerRect ? headerRect.top - rootRect.top : 0
      const headerH = headerRect ? headerRect.height : 0

      const blocks: BlockRect[] = Array.from(
        rootEl.querySelectorAll('[data-export-item]'),
      ).map((el) => {
        const r = (el as HTMLElement).getBoundingClientRect()
        return {
          id: (el as HTMLElement).getAttribute('data-export-item')!,
          top: r.top - rootRect.top,
          bottom: r.bottom - rootRect.top,
        }
      })

      const bg = getComputedStyle(rootEl).backgroundColor || '#ffffff'

      // Which blocks go on which page.
      let selected = blocks
      if (opts.onlyIds?.length) {
        const set = new Set(opts.onlyIds)
        selected = blocks.filter((b) => set.has(b.id))
      }
      if (!selected.length) return [await canvasToPage(full, 0)]

      let groups: BlockRect[][]
      if (opts.onlyIds?.length) {
        groups = [selected]
      } else if (opts.perPage && opts.perPage > 0) {
        groups = []
        for (let i = 0; i < selected.length; i += opts.perPage) {
          groups.push(selected.slice(i, i + opts.perPage))
        }
      } else {
        const pageH = EXPORT_WIDTH * opts.ratio
        const budget = Math.max(160, pageH - headerH)
        groups = []
        let cur: BlockRect[] = []
        for (const b of selected) {
          const groupTop = cur.length ? cur[0].top : b.top
          if (cur.length && b.bottom - groupTop > budget) {
            groups.push(cur)
            cur = []
          }
          cur.push(b)
        }
        if (cur.length) groups.push(cur)
      }

      // Compose each page: header slice + the contiguous region spanning the
      // group's blocks (keeps natural inter-block spacing). The body slice ends
      // EXACTLY at the last block's bottom edge — the breathing room below is
      // filled with the theme background, never with a sliver of the next block.
      const pad = 10 // bottom breathing room, CSS px (bg-coloured, not content)
      const pages: ExportPage[] = []
      for (let i = 0; i < groups.length; i++) {
        const g = groups[i]
        const top = g[0].top
        const bottom = Math.min(g[g.length - 1].bottom, rootRect.height)
        const bodyH = bottom - top

        const canvas = document.createElement('canvas')
        canvas.width = Math.round(EXPORT_WIDTH * s)
        canvas.height = Math.round((headerH + bodyH + pad) * s)
        const ctx = canvas.getContext('2d')!
        ctx.fillStyle = bg
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        if (headerH > 0) {
          ctx.drawImage(
            full,
            0, Math.round(headerTop * s), canvas.width, Math.round(headerH * s),
            0, 0, canvas.width, Math.round(headerH * s),
          )
        }
        ctx.drawImage(
          full,
          0, Math.round(top * s), canvas.width, Math.round(bodyH * s),
          0, Math.round(headerH * s), canvas.width, Math.round(bodyH * s),
        )
        pages.push(await canvasToPage(canvas, i))
      }
      return pages
    },
  )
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
