// ---------------------------------------------------------------------------
// Core data model. A Project holds everything needed to render one screenshot:
// which theme, its config, the cast of profiles, and the content itself.
// Content is one of three shapes keyed by theme category (chat / thread /
// gallery). Images live in a session-only imageStore; the model only ever
// references them by key so a Project serialises cleanly to JSON.
// ---------------------------------------------------------------------------

export type ThemeId =
  | 'wechat'
  | 'qq'
  | 'telegram'
  | 'x'
  | 'tieba'
  | 'xhs'
  | 'instagram'

export type ThemeCategory = 'chat' | 'thread' | 'gallery'

export interface Profile {
  id: string
  name: string
  /** Key into the session imageStore; absent → fall back to colour + initial. */
  avatarKey?: string
  /** Fallback avatar background colour (auto-assigned, user-editable). */
  avatarColor: string
  /** Verified / owner / OP / VIP badge — each theme interprets its own set. */
  badge?: string
  /** In chat themes, marks the "me" speaker rendered on the right side. */
  isMe?: boolean
}

// ----- Chat category (WeChat / QQ / Telegram) ------------------------------

export type ChatMsgBody =
  | { kind: 'text'; text: string }
  | { kind: 'image'; imageKey?: string; ratio: number }
  | { kind: 'voice'; seconds: number }
  | { kind: 'redpacket'; note: string; amount?: string }
  | { kind: 'transfer'; note: string; amount?: string }

export type ChatItem =
  | {
      type: 'message'
      id: string
      profileId: string
      body: ChatMsgBody
      status?: 'sent' | 'read'
    }
  | { type: 'time'; id: string; text: string }
  | { type: 'system'; id: string; text: string }

export interface ChatContent {
  kind: 'chat'
  isGroup: boolean
  items: ChatItem[]
}

// ----- Thread category (X / Tieba) -----------------------------------------

export interface ThreadPost {
  id: string
  profileId: string
  /** Tieba main-post title; unused by X. */
  title?: string
  text: string
  imageKeys: string[]
  time: string
  stats: {
    likes?: string
    replies?: string
    reposts?: string
    views?: string
    floor?: number
  }
  children?: ThreadPost[]
}

export interface ThreadContent {
  kind: 'thread'
  main: ThreadPost
  replies: ThreadPost[]
}

// ----- Gallery category (Xiaohongshu / Instagram) --------------------------

export interface GalleryComment {
  id: string
  profileId: string
  text: string
  /** Optional single image (meme reply etc.). */
  imageKey?: string
  time: string
  likes?: string
  likedByAuthor?: boolean
  pinned?: boolean
  children?: GalleryComment[]
}

export interface GalleryContent {
  kind: 'gallery'
  authorId: string
  imageKeys: string[]
  title?: string
  caption: string
  tags: string[]
  stats: { likes: string; collects?: string; comments: string; shares?: string }
  time: string
  location?: string
  comments: GalleryComment[]
}

export type ProjectContent = ChatContent | ThreadContent | GalleryContent

// ----- Theme config (status bar / nav bar / appearance) --------------------

export interface ThemeConfig {
  dark: boolean
  /** Simulated status-bar clock, e.g. "9:41". */
  statusTime: string
  battery: number // 0..100
  /** Nav-bar title; for chat this is the contact/group name. */
  title: string
  /** Group member count shown next to a group title (chat themes). */
  memberCount?: number
}

export interface Project {
  id: string
  name: string
  theme: ThemeId
  themeConfig: ThemeConfig
  profiles: Profile[]
  content: ProjectContent
  updatedAt: number
}

// The persisted document: many projects + which one is active. Schema version
// lets us migrate old JSON exports forward.
export interface StoreDoc {
  version: number
  activeProjectId: string | null
  projects: Project[]
}

export const SCHEMA_VERSION = 1
