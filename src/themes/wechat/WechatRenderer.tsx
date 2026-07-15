import './skin.css'
import { ChevronLeft, MoreHorizontal, Volume2, Gift, ArrowRightLeft } from 'lucide-react'
import type { ChatContent, ChatItem, Profile, Project } from '../../model/types'
import { useStore } from '../../store/useStore'
import { EditableText } from '../../editor/EditableText'
import { EditableBlock } from '../../editor/blocks'
import { EditableImage } from '../../editor/ImageTiles'
import { imageStore } from '../../store/imageStore'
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
        <span className="wx-back"><ChevronLeft size={26} strokeWidth={2.2} /></span>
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
        <span className="wx-more"><MoreHorizontal size={22} /></span>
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

// Pure visual rendering of one chat item — all editing chrome (selection,
// drag, toolbar) lives in EditableBlock.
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
        <Bubble item={item} me={me} mode={mode} />
      </div>
    </div>
  )
}

function Bubble({
  item,
  me,
  mode,
}: {
  item: Extract<ChatItem, { type: 'message' }>
  me: boolean
  mode: 'edit' | 'export'
}) {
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
        <Volume2 size={18} style={{ transform: me ? undefined : 'scaleX(-1)' }} />
        <span>{body.seconds}″</span>
      </div>
    )
  }

  if (body.kind === 'redpacket' || body.kind === 'transfer') {
    return (
      <div className="wx-redpacket">
        <div className="wx-rp-icon">
          {body.kind === 'redpacket' ? <Gift size={19} /> : <ArrowRightLeft size={19} />}
        </div>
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
    <EditableImage
      className="wx-image"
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
