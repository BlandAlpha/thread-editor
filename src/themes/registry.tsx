import type { ThemeId } from '../model/types'
import { WechatRenderer, type RendererProps } from './wechat/WechatRenderer'
import { QqRenderer } from './qq/QqRenderer'
import { TelegramRenderer } from './telegram/TelegramRenderer'
import { XRenderer } from './x/XRenderer'
import { TiebaRenderer } from './tieba/TiebaRenderer'
import { XhsRenderer } from './xhs/XhsRenderer'
import { InstagramRenderer } from './instagram/InstagramRenderer'

type Renderer = (props: RendererProps) => JSX.Element

const RENDERERS: Record<ThemeId, Renderer> = {
  wechat: WechatRenderer,
  qq: QqRenderer,
  telegram: TelegramRenderer,
  x: XRenderer,
  tieba: TiebaRenderer,
  xhs: XhsRenderer,
  instagram: InstagramRenderer,
}

export function getRenderer(theme: ThemeId): Renderer {
  return RENDERERS[theme]
}

// Background of the editing canvas sheet, matched to each theme's body colour
// so the area below the last message (add-row, empty space) blends in.
const CANVAS_BG: Record<ThemeId, { light: string; dark: string }> = {
  wechat: { light: '#ededed', dark: '#1a1a1a' },
  qq: { light: '#ffffff', dark: '#111111' },
  telegram: { light: '#e7ebf0', dark: '#0e1621' },
  x: { light: '#ffffff', dark: '#000000' },
  tieba: { light: '#ffffff', dark: '#ffffff' },
  xhs: { light: '#ffffff', dark: '#ffffff' },
  instagram: { light: '#ffffff', dark: '#000000' },
}

export function canvasBg(theme: ThemeId, dark: boolean): string {
  const c = CANVAS_BG[theme]
  return dark ? c.dark : c.light
}
