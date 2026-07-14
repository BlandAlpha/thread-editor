import './skin.css'
import type { ChatContent, ChatItem, Profile, Project } from '../../model/types'
import { useStore } from '../../store/useStore'
import { EditableText } from '../../editor/EditableText'
import { EditableBlock } from '../../editor/blocks'
import { Avatar } from '../shared/Avatar'

export interface RendererProps {
  project: Project
  /** 'export' strips all editing chrome for a clean screenshot. */
  mode?: 'edit' | 'export'
}

export function WechatRenderer({ project, mode = 'edit' }: RendererProps) {
  const content = project.content as ChatContent
  const cfg = project.themeConfig
  const updateThemeConfig = useStore((s) => s.updateThemeConfig)
  const profileById = new Map(project.profiles.map((p) => [p.id, p]))

  return (
    <div className={`wechat-skin${cfg.dark ? ' dark' : ''}`}>
      {/* Nav bar — no status bar (real screenshots crop it out). Title is
          edited in place; for a group it reads as the group name. */}
      <div className="wx-nav" data-export-header>
        <span className="wx-back">‹</span>
        <span className="wx-title">
          <EditableText
            value={cfg.title}
            placeholder={content.isGroup ? '群聊名称' : '联系人名称'}
            singleLine
            className="wx-title-edit"
            onChange={(title) => updateThemeConfig({ title })}
          />
          {content.isGroup && cfg.memberCount ? (
            <span className="wx-title-count">（{cfg.memberCount}）</span>
          ) : null}
        </span>
        <span className="wx-more">···</span>
      </div>
      <div className="wx-body">
        {content.items.map((item) => {
          const row = (
            <Row
              item={item}
              profile={
                item.type === 'message' ? profileById.get(item.profileId) : undefined
              }
              isGroup={content.isGroup}
            />
          )
          return mode === 'edit' ? (
            <EditableBlock key={item.id} item={item}>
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

// Pure visual rendering of one chat item — all editing chrome (selection,
// drag, toolbar) lives in EditableBlock.
function Row({
  item,
  profile,
  isGroup,
}: {
  item: ChatItem
  profile?: Profile
  isGroup: boolean
}) {
  const updateChatItem = useStore((s) => s.updateChatItem)

  if (item.type === 'time' || item.type === 'system') {
    const isSystem = item.type === 'system'
    return (
      <div className="wx-system-wrap" data-export-item={item.id}>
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
      </div>
    )
  }

  const me = !!profile?.isMe
  const showSender = isGroup && !me
  return (
    <div className={`wx-row${me ? ' me' : ''}`} data-export-item={item.id}>
      {profile && <Avatar profile={profile} size={40} radius={5} />}
      <div className="wx-col">
        {showSender && <div className="wx-sender">{profile?.name}</div>}
        <Bubble item={item} me={me} />
      </div>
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
              it.type === 'message' ? { ...it, body: { kind: 'text', text } } : it,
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
          <div className="wx-rp-note">
            {body.note || (body.kind === 'redpacket' ? '恭喜发财' : '转账')}
          </div>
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
