import './skin.css'
import { ChevronLeft, Menu, Volume2, Gift } from 'lucide-react'
import type { ChatContent, ChatItem, Profile } from '../../model/types'
import type { RendererProps } from '../wechat/WechatRenderer'
import { useStore } from '../../store/useStore'
import { EditableText } from '../../editor/EditableText'
import { EditableImage } from '../../editor/ImageTiles'
import { EditableBlock } from '../../editor/blocks'
import { imageStore } from '../../store/imageStore'
import { Avatar } from '../shared/Avatar'

// QQ NT mobile style: white body, gray/blue tail-less rounded bubbles, round
// avatars, sender name shown above bubbles on BOTH sides in group chats,
// gradient-yellow 群主 badge (profile.badge text if set).
export function QqRenderer({ project, mode = 'edit' }: RendererProps) {
  const content = project.content as ChatContent
  const cfg = project.themeConfig
  const updateThemeConfig = useStore((s) => s.updateThemeConfig)
  const profileById = new Map(project.profiles.map((p) => [p.id, p]))

  return (
    <div className={`qq-skin${cfg.dark ? ' dark' : ''}`}>
      <div className="qq-nav" data-export-header>
        <span className="qq-back"><ChevronLeft size={26} strokeWidth={2.2} /></span>
        <span className="qq-title">
          <EditableText
            value={cfg.title}
            placeholder={content.isGroup ? '群名称' : '联系人'}
            singleLine
            onChange={(title) => updateThemeConfig({ title })}
          />
          {content.isGroup && cfg.memberCount ? <span>({cfg.memberCount})</span> : null}
        </span>
        <span className="qq-menu"><Menu size={20} /></span>
      </div>
      <div className="qq-body">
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
      <div className="qq-system-wrap" data-export-item={item.id}>
        <span className={item.type === 'system' ? 'qq-time qq-system' : 'qq-time'}>
          <EditableText
            value={item.text}
            placeholder={item.type === 'system' ? '系统提示' : '07/04 10:32'}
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
    <div className={`qq-row${me ? ' me' : ''}`} data-export-item={item.id}>
      {profile && <Avatar profile={profile} size={40} radius={20} />}
      <div className="qq-col">
        {isGroup && (
          <div className="qq-sender">
            {profile?.badge && <span className="qq-badge">{profile.badge}</span>}
            {profile?.name}
          </div>
        )}
        <Bubble item={item} mode={mode} />
      </div>
    </div>
  )
}

function Bubble({
  item,
  mode,
}: {
  item: Extract<ChatItem, { type: 'message' }>
  mode: 'edit' | 'export'
}) {
  const updateChatItem = useStore((s) => s.updateChatItem)
  const body = item.body

  if (body.kind === 'text') {
    return (
      <div className="qq-bubble">
        <EditableText
          value={body.text}
          placeholder="输入消息"
          onChange={(text) =>
            updateChatItem(item.id, (it) =>
              it.type === 'message' ? { ...it, body: { kind: 'text', text } } : it,
            )
          }
        />
      </div>
    )
  }

  if (body.kind === 'voice') {
    return (
      <div className="qq-bubble qq-voice">
        <Volume2 size={18} />
        <span>{body.seconds}″</span>
      </div>
    )
  }

  if (body.kind === 'redpacket' || body.kind === 'transfer') {
    return (
      <div className="qq-redpacket">
        <div className="qq-rp-icon"><Gift size={19} /></div>
        <div>
          <div className="qq-rp-note">{body.note || 'QQ红包'}</div>
          {body.amount && <div className="qq-rp-tag">¥{body.amount}</div>}
        </div>
      </div>
    )
  }

  // image
  return (
    <EditableImage
      className="qq-image"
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
  )
}
