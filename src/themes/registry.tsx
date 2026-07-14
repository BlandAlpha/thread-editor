import type { ThemeId } from '../model/types'
import { WechatRenderer, type RendererProps } from './wechat/WechatRenderer'

type Renderer = (props: RendererProps) => JSX.Element

// Maps a theme id to its renderer. Unimplemented themes fall back to a
// placeholder so the picker can still switch to them without crashing.
const RENDERERS: Partial<Record<ThemeId, Renderer>> = {
  wechat: WechatRenderer,
}

export function getRenderer(theme: ThemeId): Renderer {
  return RENDERERS[theme] ?? Placeholder
}

// Background of the editing canvas sheet, matched to each theme's body colour
// so the area below the last message (add-row, empty space) blends in.
const CANVAS_BG: Partial<Record<ThemeId, { light: string; dark: string }>> = {
  wechat: { light: '#ededed', dark: '#1a1a1a' },
}

export function canvasBg(theme: ThemeId, dark: boolean): string {
  const c = CANVAS_BG[theme]
  if (!c) return '#ffffff'
  return dark ? c.dark : c.light
}

function Placeholder(_: RendererProps) {
  return (
    <div
      style={{
        padding: 40,
        textAlign: 'center',
        color: '#888',
        fontSize: 14,
        background: '#fff',
      }}
    >
      该主题即将上线 🚧
    </div>
  )
}
