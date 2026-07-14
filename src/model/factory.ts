import type {
  ChatContent,
  GalleryContent,
  Profile,
  Project,
  ProjectContent,
  ThemeConfig,
  ThemeId,
  ThreadContent,
} from './types'
import { categoryOf } from './themes'

// Non-random id generator. Math.random/Date.now are fine in the app (only the
// workflow sandbox forbids them), but a monotonic counter keeps ids readable
// and stable within a session.
let idSeq = 0
export function uid(prefix = 'id'): string {
  idSeq += 1
  return `${prefix}_${Date.now().toString(36)}_${idSeq.toString(36)}`
}

const AVATAR_COLORS = [
  '#7C9CF0',
  '#F0908A',
  '#7EC1A0',
  '#F0C36D',
  '#B79CF0',
  '#5FC7D4',
  '#E88FB8',
  '#8FB37A',
]

export function pickAvatarColor(index: number): string {
  return AVATAR_COLORS[index % AVATAR_COLORS.length]
}

export function makeProfile(name: string, index: number, isMe = false): Profile {
  return {
    id: uid('p'),
    name,
    avatarColor: pickAvatarColor(index),
    isMe,
  }
}

export function defaultThemeConfig(title: string): ThemeConfig {
  return { dark: false, statusTime: '9:41', battery: 100, title }
}

function emptyChat(profiles: Profile[]): ChatContent {
  const me = profiles.find((p) => p.isMe) ?? profiles[0]
  const other = profiles.find((p) => p !== me) ?? profiles[0]
  return {
    kind: 'chat',
    isGroup: false,
    items: [
      { type: 'time', id: uid('t'), text: '上午 9:41' },
      {
        type: 'message',
        id: uid('m'),
        profileId: other.id,
        body: { kind: 'text', text: '在吗？' },
      },
      {
        type: 'message',
        id: uid('m'),
        profileId: me.id,
        body: { kind: 'text', text: '在的，怎么了' },
        status: 'read',
      },
    ],
  }
}

function emptyThread(profiles: Profile[]): ThreadContent {
  const author = profiles[0]
  return {
    kind: 'thread',
    main: {
      id: uid('post'),
      profileId: author.id,
      text: '在这里输入正文…',
      imageKeys: [],
      time: '上午10:30',
      stats: { likes: '128', replies: '12', reposts: '8', views: '1.2万' },
    },
    replies: [],
  }
}

function emptyGallery(profiles: Profile[]): GalleryContent {
  return {
    kind: 'gallery',
    authorId: profiles[0].id,
    imageKeys: [],
    title: '标题',
    caption: '正文内容…',
    tags: [],
    stats: { likes: '1024', collects: '256', comments: '88' },
    time: '编辑于 07-14',
    comments: [],
  }
}

export function emptyContentFor(
  theme: ThemeId,
  profiles: Profile[],
): ProjectContent {
  switch (categoryOf(theme)) {
    case 'chat':
      return emptyChat(profiles)
    case 'thread':
      return emptyThread(profiles)
    case 'gallery':
      return emptyGallery(profiles)
  }
}

export function makeProject(
  theme: ThemeId = 'wechat',
  name = '未命名项目',
): Project {
  const profiles: Profile[] = [
    makeProfile('我', 0, true),
    makeProfile('对方', 1, false),
  ]
  return {
    id: uid('proj'),
    name,
    theme,
    themeConfig: defaultThemeConfig('对方'),
    profiles,
    content: emptyContentFor(theme, profiles),
    updatedAt: Date.now(),
  }
}
