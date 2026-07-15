import './skin.css'
import { ChevronLeft, Check, CheckCheck, Mic, Gift } from 'lucide-react'
import type { ChatContent, ChatItem, Profile } from '../../model/types'
import type { RendererProps } from '../wechat/WechatRenderer'
import { useStore } from '../../store/useStore'
import { EditableText } from '../../editor/EditableText'
import { EditableImage } from '../../editor/ImageTiles'
import { EditableBlock } from '../../editor/blocks'
import { imageStore } from '../../store/imageStore'
import { Avatar } from '../shared/Avatar'

// Telegram iOS style: patterned-gray body, white/green tail-less bubbles with
// the time + read ticks inline at the bubble's bottom-right corner. Sender
// names (coloured) above bubbles in groups. Voice/redpacket render as text-ish
// approximations (Telegram has no redpacket — falls back to a bold line).
export function TelegramRenderer({ project, mode = 'edit' }: RendererProps) {
  const content = project.content as ChatContent
  const cfg = project.themeConfig
  const updateThemeConfig = useStore((s) => s.updateThemeConfig)
  const profileById = new Map(project.profiles.map((p) => [p.id, p]))

  return (
    <div className={`tg-skin${cfg.dark ? ' dark' : ''}`}>
      <div className="tg-nav" data-export-header>
        <span className="tg-back"><ChevronLeft size={26} strokeWidth={2.2} /></span>
        <div className="tg-nav-info">
          <div className="tg-nav-title">
            <EditableText
              value={cfg.title}
              placeholder={content.isGroup ? '群组名称' : '联系人'}
              singleLine
              onChange={(title) => updateThemeConfig({ title })}
            />
          </div>
          <div className="tg-nav-sub">
            {content.isGroup
              ? `${cfg.memberCount || 3} members`
              : 'last seen recently'}
          </div>
        </div>
        <div style={{ width: 24 }} />
      </div>
      <div className="tg-body">
        {content.items.map((item) => {
          const row = (
            <Row
              item={item}
              profile={item.type === 'message' ? profileById.get(item.profileId) : undefined}
              isGroup={content.isGroup}
              mode={mode}
            />
          )
          return mode === 'edit' ? (
            <EditableBlock
              key={item.id}
              id={item.id}
              speakerId={item.type === 'message' ? item.profileId : undefined}
            >
              {row}
            </EditableBlock>
          ) : (
            <div key={item.id}>{row}</div>
          )
        })}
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
  const updateChatItem = useStore((s) => s.updateChatItem)

  if (item.type === 'time' || item.type === 'system') {
    return (
      <div className="tg-time-wrap" data-export-item={item.id}>
        <span className="tg-time">
          <EditableText
            value={item.text}
            placeholder={item.type === 'system' ? '系统提示' : 'July 5'}
            singleLine
            onChange={(text) =>
              updateChatItem(item.id, (it) => ({ ...it, text }) as ChatItem)
            }
          />
        </span>
      </div>
    )
  }

  const me = !!profile?.isMe
  return (
    <div className={`tg-row${me ? ' me' : ''}`} data-export-item={item.id}>
      {!me && profile && <Avatar profile={profile} size={32} radius={16} />}
      <Bubble item={item} me={me} profile={profile} isGroup={isGroup} mode={mode} />
    </div>
  )
}

function Bubble({
  item,
  me,
  profile,
  isGroup,
  mode,
}: {
  item: Extract<ChatItem, { type: 'message' }>
  me: boolean
  profile?: Profile
  isGroup: boolean
  mode: 'edit' | 'export'
}) {
  const updateChatItem = useStore((s) => s.updateChatItem)
  const body = item.body

  const meta = (
    <span className="tg-meta">
      12:30
      {me && (item.status === 'read' ? <CheckCheck size={14} /> : <Check size={14} />)}
    </span>
  )

  if (body.kind === 'image') {
    return (
      <div className="tg-bubble" style={{ padding: 4 }}>
        <EditableImage
          className="tg-image"
          imageKey={body.imageKey}
          mode={mode}
          onUpload={async (f) => {
            const key = await imageStore.put(f)
            updateChatItem(item.id, (it) =>
              it.type === 'message' && it.body.kind === 'image'
                ? { ...it, body: { ...it.body, imageKey: key } }
                : it,
            )
          }}
        />
      </div>
    )
  }

  return (
    <div className="tg-bubble">
      {isGroup && !me && profile && <div className="tg-sender">{profile.name}</div>}
      {body.kind === 'text' && (
        <EditableText
          value={body.text}
          placeholder="输入消息"
          onChange={(text) =>
            updateChatItem(item.id, (it) =>
              it.type === 'message' ? { ...it, body: { kind: 'text', text } } : it,
            )
          }
        />
      )}
      {body.kind === 'voice' && (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          <Mic size={16} /> {body.seconds}″
        </span>
      )}
      {(body.kind === 'redpacket' || body.kind === 'transfer') && (
        <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          <Gift size={16} /> {body.note || 'Gift'} {body.amount ? `¥${body.amount}` : ''}
        </strong>
      )}
      {meta}
    </div>
  )
}
