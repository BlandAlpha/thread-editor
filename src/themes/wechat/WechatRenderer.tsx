import './skin.css'
import type { ChatContent, ChatItem, Profile, Project } from '../../model/types'
import { useStore } from '../../store/useStore'
import { EditableText } from '../../editor/EditableText'
import { Avatar } from '../shared/Avatar'
import { StatusBar } from '../shared/StatusBar'
import { ItemToolbar } from '../../editor/ItemToolbar'

export interface RendererProps {
  project: Project
  /** 'export' strips all editing chrome for a clean screenshot. */
  mode?: 'edit' | 'export'
}

export function WechatRenderer({ project, mode = 'edit' }: RendererProps) {
  const content = project.content as ChatContent
  const cfg = project.themeConfig
  const profileById = new Map(project.profiles.map((p) => [p.id, p]))
  const title = content.isGroup
    ? cfg.title || '群聊'
    : cfg.title || '对方'

  return (
    <div className={`wechat-skin${cfg.dark ? ' dark' : ''}`}>
      {mode === 'edit' && <StatusBar config={cfg} color={cfg.dark ? '#fff' : '#000'} />}
      <div className="wx-nav">
        <span className="wx-back">‹</span>
        <span>
          {title}
          {content.isGroup && cfg.memberCount ? (
            <span className="wx-title-count">（{cfg.memberCount}）</span>
          ) : null}
        </span>
        <span className="wx-more">···</span>
      </div>
      <div className="wx-body">
        {content.items.map((item) => (
          <Row
            key={item.id}
            item={item}
            profile={
              item.type === 'message'
                ? profileById.get(item.profileId)
                : undefined
            }
            isGroup={content.isGroup}
            mode={mode}
          />
        ))}
      </div>
    </div>
  )
}

function Row({
  item,
  profile,
  isGroup,
  mode,
}: {
  item: ChatItem
  profile?: Profile
  isGroup: boolean
  mode: 'edit' | 'export'
}) {
  const selection = useStore((s) => s.selection)
  const select = useStore((s) => s.select)
  const updateChatItem = useStore((s) => s.updateChatItem)
  const selected = mode === 'edit' && selection.kind === 'item' && selection.id === item.id

  const onSelect = (e: React.PointerEvent) => {
    if (mode !== 'edit') return
    e.stopPropagation()
    select({ kind: 'item', id: item.id })
  }

  // Time / system separators
  if (item.type === 'time' || item.type === 'system') {
    const isSystem = item.type === 'system'
    return (
      <div
        className="wx-system-wrap"
        style={selected ? selectedStyle : undefined}
        onPointerDown={onSelect}
      >
        <span className={isSystem ? 'wx-system' : 'wx-time'}>
          <EditableText
            value={item.text}
            placeholder={isSystem ? '系统提示' : '时间'}
            singleLine
            onChange={(text) =>
              updateChatItem(item.id, (it) => ({ ...it, text }) as ChatItem)
            }
          />
        </span>
        {selected && <ItemToolbar itemId={item.id} />}
      </div>
    )
  }

  // Message row
  const me = !!profile?.isMe
  const showSender = isGroup && !me
  return (
    <div
      className={`wx-row${me ? ' me' : ''}`}
      style={selected ? selectedStyle : undefined}
      onPointerDown={onSelect}
    >
      {profile && <Avatar profile={profile} size={40} radius={5} />}
      <div className="wx-col">
        {showSender && <div className="wx-sender">{profile?.name}</div>}
        <Bubble item={item} me={me} />
      </div>
      {selected && <ItemToolbar itemId={item.id} />}
    </div>
  )
}

function Bubble({ item, me }: { item: Extract<ChatItem, { type: 'message' }>; me: boolean }) {
  const updateChatItem = useStore((s) => s.updateChatItem)
  const body = item.body

  if (body.kind === 'text') {
    return (
      <div className="wx-bubble">
        <EditableText
          value={body.text}
          placeholder="输入消息"
          onChange={(text) =>
            updateChatItem(item.id, (it) =>
              it.type === 'message'
                ? { ...it, body: { kind: 'text', text } }
                : it,
            )
          }
        />
      </div>
    )
  }

  if (body.kind === 'voice') {
    return (
      <div className="wx-bubble wx-voice">
        <span>{me ? '🔊' : '🔉'}</span>
        <span>{body.seconds}″</span>
      </div>
    )
  }

  if (body.kind === 'redpacket' || body.kind === 'transfer') {
    return (
      <div className="wx-redpacket">
        <div className="wx-rp-icon">{body.kind === 'redpacket' ? '🧧' : '💰'}</div>
        <div>
          <div className="wx-rp-note">{body.note || (body.kind === 'redpacket' ? '恭喜发财' : '转账')}</div>
          {body.amount && <div className="wx-rp-tag">¥{body.amount}</div>}
        </div>
      </div>
    )
  }

  // image
  return (
    <div className="wx-image">
      <div className="wx-image-ph">图片</div>
    </div>
  )
}

const selectedStyle: React.CSSProperties = {
  outline: '2px solid #3b82f6',
  outlineOffset: 1,
  borderRadius: 4,
  position: 'relative',
}
