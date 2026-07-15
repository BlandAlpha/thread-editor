import type { ThemeCategory, ThemeId } from './types'

export interface ThemeMeta {
  id: ThemeId
  label: string
  category: ThemeCategory
  /** Whether this theme is implemented yet (drives the picker's enabled state). */
  ready: boolean
}

// Registry of every theme. Category decides which content shape a project uses;
// switching themes within a category migrates content losslessly.
export const THEMES: ThemeMeta[] = [
  { id: 'wechat', label: '微信', category: 'chat', ready: true },
  { id: 'qq', label: 'QQ', category: 'chat', ready: true },
  { id: 'telegram', label: 'Telegram', category: 'chat', ready: true },
  { id: 'x', label: 'X / Twitter', category: 'thread', ready: true },
  { id: 'tieba', label: '贴吧', category: 'thread', ready: true },
  { id: 'xhs', label: '小红书', category: 'gallery', ready: true },
  { id: 'instagram', label: 'Instagram', category: 'gallery', ready: true },
]

export function themeMeta(id: ThemeId): ThemeMeta {
  const m = THEMES.find((t) => t.id === id)
  if (!m) throw new Error(`unknown theme: ${id}`)
  return m
}

export function categoryOf(id: ThemeId): ThemeCategory {
  return themeMeta(id).category
}
