import { CornerDownRight, ImagePlus, Trash2 } from 'lucide-react'
import { useStore } from '../store/useStore'
import { imageStore } from '../store/imageStore'
import { ProfileEditor, SectionTitle, Field } from './ProfilePanel'
import type {
  ChatContent,
  ChatItem,
  GalleryComment,
  Project,
  ThreadPost,
} from '../model/types'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select'

// ---------------------------------------------------------------------------
// Right-panel content, switched on the current selection:
//   profile → ProfileEditor; block → the matching block editor; else theme
//   settings. Block ids are unique across content kinds, so a single finder
//   locates chat items, thread posts (incl. main & children), and comments.
// ---------------------------------------------------------------------------

type BlockRef =
  | { kind: 'chat'; item: ChatItem }
  | { kind: 'thread'; post: ThreadPost; isMain: boolean; isChild: boolean; parentId?: string }
  | { kind: 'gallery'; comment: GalleryComment; isChild: boolean; parentId?: string }

function findBlock(project: Project, id: string): BlockRef | null {
  const c = project.content
  if (c.kind === 'chat') {
    const item = c.items.find((it) => it.id === id)
    return item ? { kind: 'chat', item } : null
  }
  if (c.kind === 'thread') {
    if (c.main.id === id) return { kind: 'thread', post: c.main, isMain: true, isChild: false }
    for (const r of c.replies) {
      if (r.id === id) return { kind: 'thread', post: r, isMain: false, isChild: false }
      const ch = r.children?.find((x) => x.id === id)
      if (ch) return { kind: 'thread', post: ch, isMain: false, isChild: true, parentId: r.id }
    }
    return null
  }
  for (const cm of c.comments) {
    if (cm.id === id) return { kind: 'gallery', comment: cm, isChild: false }
    const ch = cm.children?.find((x) => x.id === id)
    if (ch) return { kind: 'gallery', comment: ch, isChild: true, parentId: cm.id }
  }
  return null
}

export function PropertyPanel() {
  const selection = useStore((s) => s.selection)
  const project = useStore((s) => s.activeProject())
  if (!project) return null

  if (selection.kind === 'profile') {
    const profile = project.profiles.find((p) => p.id === selection.id)
    if (profile) return <ProfileEditor profile={profile} />
  }

  if (selection.kind === 'item') {
    return <BlockProperties id={selection.id} fallback={<ThemeSettings />} />
  }

  return <ThemeSettings />
}

/** The property editor for one block id — reused by the desktop right panel
 *  and the mobile inline card that expands under the selected block. */
export function BlockProperties({
  id,
  fallback = null,
}: {
  id: string
  fallback?: React.ReactNode
}) {
  const project = useStore((s) => s.activeProject())
  if (!project) return null
  const ref = findBlock(project, id)
  if (ref?.kind === 'chat') return <ChatItemProperties item={ref.item} />
  if (ref?.kind === 'thread') return <ThreadPostProperties refInfo={ref} />
  if (ref?.kind === 'gallery') return <GalleryCommentProperties refInfo={ref} />
  return <>{fallback}</>
}

function SpeakerSelect({
  value,
  onChange,
}: {
  value: string
  onChange: (id: string) => void
}) {
  const project = useStore((s) => s.activeProject())!
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {project.profiles.map((p) => (
          <SelectItem key={p.id} value={p.id}>
            {p.isMe ? `${p.name}（我）` : p.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

// ----- chat item ------------------------------------------------------------

function ChatItemProperties({ item }: { item: ChatItem }) {
  const setChatItemSpeaker = useStore((s) => s.setChatItemSpeaker)
  const updateChatItem = useStore((s) => s.updateChatItem)

  if (item.type !== 'message') {
    return (
      <div className="flex flex-col gap-4">
        <SectionTitle>{item.type === 'time' ? '时间分割' : '系统提示'}</SectionTitle>
        <Field label="文字">
          <Input
            value={item.text}
            onChange={(e) =>
              updateChatItem(item.id, (it) => ({ ...it, text: e.target.value }) as ChatItem)
            }
          />
        </Field>
      </div>
    )
  }

  const body = item.body
  return (
    <div className="flex flex-col gap-4">
      <SectionTitle>消息属性</SectionTitle>

      <Field label="说话人">
        <SpeakerSelect
          value={item.profileId}
          onChange={(id) => setChatItemSpeaker(item.id, id)}
        />
      </Field>

      {body.kind === 'voice' && (
        <Field label="语音时长（秒）">
          <Input
            type="number"
            min={1}
            value={body.seconds}
            onChange={(e) =>
              updateChatItem(item.id, (it) =>
                it.type === 'message' && it.body.kind === 'voice'
                  ? { ...it, body: { ...it.body, seconds: Number(e.target.value) } }
                  : it,
              )
            }
          />
        </Field>
      )}

      {(body.kind === 'redpacket' || body.kind === 'transfer') && (
        <>
          <Field label="留言">
            <Input
              value={body.note}
              onChange={(e) =>
                updateChatItem(item.id, (it) =>
                  it.type === 'message' &&
                  (it.body.kind === 'redpacket' || it.body.kind === 'transfer')
                    ? { ...it, body: { ...it.body, note: e.target.value } }
                    : it,
                )
              }
            />
          </Field>
          <Field label="金额">
            <Input
              value={body.amount ?? ''}
              onChange={(e) =>
                updateChatItem(item.id, (it) =>
                  it.type === 'message' &&
                  (it.body.kind === 'redpacket' || it.body.kind === 'transfer')
                    ? { ...it, body: { ...it.body, amount: e.target.value } }
                    : it,
                )
              }
            />
          </Field>
        </>
      )}
    </div>
  )
}

// ----- thread post ----------------------------------------------------------

function ThreadPostProperties({
  refInfo,
}: {
  refInfo: Extract<BlockRef, { kind: 'thread' }>
}) {
  const { post, isMain, isChild } = refInfo
  const updateThreadPost = useStore((s) => s.updateThreadPost)
  const addThreadChild = useStore((s) => s.addThreadChild)
  const deleteItem = useStore((s) => s.deleteItem)
  const select = useStore((s) => s.select)

  return (
    <div className="flex flex-col gap-4">
      <SectionTitle>
        {isMain ? '主帖属性' : isChild ? '楼中楼回复' : '回复属性'}
      </SectionTitle>

      <Field label="发布者">
        <SpeakerSelect
          value={post.profileId}
          onChange={(id) => updateThreadPost(post.id, { profileId: id })}
        />
      </Field>

      <Field label="时间">
        <Input
          value={post.time}
          onChange={(e) => updateThreadPost(post.id, { time: e.target.value })}
        />
      </Field>

      {!isMain && !isChild && (
        <Button variant="outline" size="sm" onClick={() => {
          const pid = useStore.getState().activeProject()?.profiles[0]?.id
          if (!pid) return
          const id = addThreadChild(post.id, pid)
          select({ kind: 'item', id })
        }}>
          <CornerDownRight /> 添加楼中楼回复
        </Button>
      )}

      {isChild && (
        <Button
          variant="outline"
          size="sm"
          className="text-destructive hover:text-destructive"
          onClick={() => {
            deleteItem(post.id)
            select({ kind: 'none' })
          }}
        >
          <Trash2 /> 删除该回复
        </Button>
      )}
    </div>
  )
}

// ----- gallery comment --------------------------------------------------------

function GalleryCommentProperties({
  refInfo,
}: {
  refInfo: Extract<BlockRef, { kind: 'gallery' }>
}) {
  const { comment, isChild } = refInfo
  const updateGalleryComment = useStore((s) => s.updateGalleryComment)
  const addGalleryChild = useStore((s) => s.addGalleryChild)
  const deleteItem = useStore((s) => s.deleteItem)
  const select = useStore((s) => s.select)
  const project = useStore((s) => s.activeProject())!
  const authorId = project.content.kind === 'gallery' ? project.content.authorId : ''

  return (
    <div className="flex flex-col gap-4">
      <SectionTitle>{isChild ? '楼中楼评论' : '评论属性'}</SectionTitle>

      <Field label="评论者">
        <SpeakerSelect
          value={comment.profileId}
          onChange={(id) => updateGalleryComment(comment.id, { profileId: id })}
        />
      </Field>

      {comment.profileId === authorId && (
        <p className="text-xs text-muted-foreground">该评论者是作者，会显示「作者」标签。</p>
      )}

      <Field label="时间 / 地区（如：4小时前 广东）">
        <Input
          value={comment.time}
          onChange={(e) => updateGalleryComment(comment.id, { time: e.target.value })}
        />
      </Field>

      <Button variant="outline" size="sm" asChild>
        <label className="cursor-pointer">
          <ImagePlus /> {comment.imageKey ? '更换配图' : '添加配图'}
          <input
            type="file"
            accept="image/*"
            hidden
            onChange={async (e) => {
              const f = e.target.files?.[0]
              if (!f) return
              const key = await imageStore.put(f)
              updateGalleryComment(comment.id, { imageKey: key })
              e.target.value = ''
            }}
          />
        </label>
      </Button>
      {comment.imageKey && (
        <Button
          variant="ghost"
          size="sm"
          className="text-destructive hover:text-destructive"
          onClick={() => updateGalleryComment(comment.id, { imageKey: undefined })}
        >
          移除配图
        </Button>
      )}

      {!isChild && (
        <Button variant="outline" size="sm" onClick={() => {
          const pid = useStore.getState().activeProject()?.profiles[0]?.id
          if (!pid) return
          const id = addGalleryChild(comment.id, pid)
          select({ kind: 'item', id })
        }}>
          <CornerDownRight /> 添加楼中楼评论
        </Button>
      )}

      {isChild && (
        <Button
          variant="outline"
          size="sm"
          className="text-destructive hover:text-destructive"
          onClick={() => {
            deleteItem(comment.id)
            select({ kind: 'none' })
          }}
        >
          <Trash2 /> 删除该评论
        </Button>
      )}
    </div>
  )
}

// ----- theme settings ---------------------------------------------------------

export function ThemeSettings() {
  const project = useStore((s) => s.activeProject())!
  const updateThemeConfig = useStore((s) => s.updateThemeConfig)
  const updateGallery = useStore((s) => s.updateGallery)
  const setGroup = useStore((s) => s.setGroup)
  const cfg = project.themeConfig
  const chat = project.content.kind === 'chat' ? (project.content as ChatContent) : null
  const gallery = project.content.kind === 'gallery' ? project.content : null

  return (
    <div className="flex flex-col gap-4">
      <SectionTitle>界面设置</SectionTitle>

      {chat && (
        <>
          <Field label="标题 / 联系人名">
            <Input
              value={cfg.title}
              onChange={(e) => updateThemeConfig({ title: e.target.value })}
            />
          </Field>
          <div className="flex items-center gap-2">
            <Switch id="isGroup" checked={chat.isGroup} onCheckedChange={(v) => setGroup(v)} />
            <Label htmlFor="isGroup" className="text-sm text-foreground">
              群聊模式
            </Label>
          </div>
          {chat.isGroup && (
            <Field label="群成员数">
              <Input
                type="number"
                min={0}
                value={cfg.memberCount ?? 0}
                onChange={(e) => updateThemeConfig({ memberCount: Number(e.target.value) })}
              />
            </Field>
          )}
        </>
      )}

      {project.content.kind === 'thread' && project.theme === 'tieba' && (
        <Field label="吧名">
          <Input
            value={cfg.title}
            onChange={(e) => updateThemeConfig({ title: e.target.value })}
          />
        </Field>
      )}

      {gallery && (
        <>
          <Field label="作者">
            <SpeakerSelect
              value={gallery.authorId}
              onChange={(id) => updateGallery({ authorId: id })}
            />
          </Field>
          <Field label="话题标签（空格分隔，不带 #）">
            <Input
              value={gallery.tags.join(' ')}
              onChange={(e) =>
                updateGallery({ tags: e.target.value.split(/\s+/).filter(Boolean) })
              }
            />
          </Field>
        </>
      )}

      <div className="flex items-center gap-2">
        <Switch id="dark" checked={cfg.dark} onCheckedChange={(v) => updateThemeConfig({ dark: v })} />
        <Label htmlFor="dark" className="text-sm text-foreground">
          深色模式
        </Label>
      </div>
      <p className="text-xs leading-relaxed text-muted-foreground">
        点击画布中的文字可直接编辑；点赞数、时间等数字也支持原位修改。
      </p>
    </div>
  )
}
