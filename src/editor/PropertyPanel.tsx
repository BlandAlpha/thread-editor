import { useStore } from '../store/useStore'
import { ProfileEditor, SectionTitle, Field, textInputStyle } from './ProfilePanel'
import type { ChatContent, ChatItem } from '../model/types'

// Right-panel content, switched on the current selection:
//   profile → ProfileEditor, chat item → item properties, nothing → theme settings.
export function PropertyPanel() {
  const selection = useStore((s) => s.selection)
  const project = useStore((s) => s.activeProject())
  if (!project) return null

  if (selection.kind === 'profile') {
    const profile = project.profiles.find((p) => p.id === selection.id)
    if (profile) return <ProfileEditor profile={profile} />
  }

  if (selection.kind === 'item' && project.content.kind === 'chat') {
    const item = project.content.items.find((it) => it.id === selection.id)
    if (item) return <ItemProperties item={item} />
  }

  return <ThemeSettings />
}

function ItemProperties({ item }: { item: ChatItem }) {
  const project = useStore((s) => s.activeProject())!
  const setChatItemSpeaker = useStore((s) => s.setChatItemSpeaker)
  const updateChatItem = useStore((s) => s.updateChatItem)

  if (item.type !== 'message') {
    return (
      <div>
        <SectionTitle>{item.type === 'time' ? '时间分割' : '系统提示'}</SectionTitle>
        <Field label="文字">
          <input
            value={item.text}
            onChange={(e) =>
              updateChatItem(item.id, (it) => ({ ...it, text: e.target.value }) as ChatItem)
            }
            style={textInputStyle}
          />
        </Field>
      </div>
    )
  }

  const body = item.body
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <SectionTitle>消息属性</SectionTitle>

      <Field label="说话人">
        <select
          value={item.profileId}
          onChange={(e) => setChatItemSpeaker(item.id, e.target.value)}
          style={textInputStyle}
        >
          {project.profiles.map((p) => (
            <option key={p.id} value={p.id}>
              {p.isMe ? `${p.name}（我）` : p.name}
            </option>
          ))}
        </select>
      </Field>

      {body.kind === 'text' && (
        <label style={checkRow}>
          <input
            type="checkbox"
            checked={item.status === 'read'}
            onChange={(e) =>
              updateChatItem(item.id, (it) =>
                it.type === 'message'
                  ? { ...it, status: e.target.checked ? 'read' : 'sent' }
                  : it,
              )
            }
          />
          已读
        </label>
      )}

      {body.kind === 'voice' && (
        <Field label="语音时长（秒）">
          <input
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
            style={textInputStyle}
          />
        </Field>
      )}

      {(body.kind === 'redpacket' || body.kind === 'transfer') && (
        <>
          <Field label="留言">
            <input
              value={body.note}
              onChange={(e) =>
                updateChatItem(item.id, (it) =>
                  it.type === 'message' &&
                  (it.body.kind === 'redpacket' || it.body.kind === 'transfer')
                    ? { ...it, body: { ...it.body, note: e.target.value } }
                    : it,
                )
              }
              style={textInputStyle}
            />
          </Field>
          <Field label="金额">
            <input
              value={body.amount ?? ''}
              onChange={(e) =>
                updateChatItem(item.id, (it) =>
                  it.type === 'message' &&
                  (it.body.kind === 'redpacket' || it.body.kind === 'transfer')
                    ? { ...it, body: { ...it.body, amount: e.target.value } }
                    : it,
                )
              }
              style={textInputStyle}
            />
          </Field>
        </>
      )}
    </div>
  )
}

function ThemeSettings() {
  const project = useStore((s) => s.activeProject())!
  const updateThemeConfig = useStore((s) => s.updateThemeConfig)
  const setGroup = useStore((s) => s.setGroup)
  const cfg = project.themeConfig
  const chat = project.content.kind === 'chat' ? (project.content as ChatContent) : null

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <SectionTitle>界面设置</SectionTitle>

      <Field label="标题 / 联系人名">
        <input
          value={cfg.title}
          onChange={(e) => updateThemeConfig({ title: e.target.value })}
          style={textInputStyle}
        />
      </Field>

      {chat && (
        <>
          <label style={checkRow}>
            <input
              type="checkbox"
              checked={chat.isGroup}
              onChange={(e) => setGroup(e.target.checked)}
            />
            群聊模式
          </label>
          {chat.isGroup && (
            <Field label="群成员数">
              <input
                type="number"
                min={0}
                value={cfg.memberCount ?? 0}
                onChange={(e) =>
                  updateThemeConfig({ memberCount: Number(e.target.value) })
                }
                style={textInputStyle}
              />
            </Field>
          )}
        </>
      )}

      <div style={{ display: 'flex', gap: 12 }}>
        <Field label="状态栏时间">
          <input
            value={cfg.statusTime}
            onChange={(e) => updateThemeConfig({ statusTime: e.target.value })}
            style={{ ...textInputStyle, width: 90 }}
          />
        </Field>
        <Field label="电量 %">
          <input
            type="number"
            min={0}
            max={100}
            value={cfg.battery}
            onChange={(e) => updateThemeConfig({ battery: Number(e.target.value) })}
            style={{ ...textInputStyle, width: 70 }}
          />
        </Field>
      </div>

      <label style={checkRow}>
        <input
          type="checkbox"
          checked={cfg.dark}
          onChange={(e) => updateThemeConfig({ dark: e.target.checked })}
        />
        深色模式
      </label>
    </div>
  )
}

const checkRow: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  fontSize: 14,
}
