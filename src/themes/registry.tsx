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
