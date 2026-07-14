import { useEffect, useRef, useState } from 'react'
import { useStore } from '../store/useStore'
import { uid } from '../model/factory'
import type { ChatItem } from '../model/types'

// Bottom composer: pick a speaker, type, and send appends a message. A small
// "+" menu inserts non-text items (time separator, system line, special cards).
export function QuickBar() {
  const project = useStore((s) => s.activeProject())
  const addChatMessage = useStore((s) => s.addChatMessage)
  const insertChatItem = useStore((s) => s.insertChatItem)
  const select = useStore((s) => s.select)

  const chat = project?.content.kind === 'chat' ? project.content : null
  const profiles = project?.profiles ?? []
  const [speakerId, setSpeakerId] = useState<string>('')
  const [text, setText] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  // Default the speaker to the first non-me profile, keep it valid as profiles change.
  useEffect(() => {
    if (!profiles.length) return
    const stillValid = profiles.some((p) => p.id === speakerId)
    if (!stillValid) {
      const other = profiles.find((p) => !p.isMe) ?? profiles[0]
      setSpeakerId(other.id)
    }
  }, [profiles, speakerId])

  if (!chat) {
    return (
      <div style={barStyle}>
        <span style={{ color: '#9aa0a6', fontSize: 13 }}>
          该主题的编辑面板即将上线
        </span>
      </div>
    )
  }

  const send = () => {
    const t = text.trim()
    if (!t || !speakerId) return
    addChatMessage(speakerId, { kind: 'text', text: t })
    setText('')
    inputRef.current?.focus()
  }

  const lastId = () => chat.items.at(-1)?.id ?? null
  const appendItem = (item: ChatItem) => {
    insertChatItem(item, lastId())
    select({ kind: 'item', id: item.id })
    setMenuOpen(false)
  }

  return (
    <div style={barStyle}>
      <select
        value={speakerId}
        onChange={(e) => setSpeakerId(e.target.value)}
        style={selectStyle}
        title="说话人"
      >
        {profiles.map((p) => (
          <option key={p.id} value={p.id}>
            {p.isMe ? `${p.name}（我）` : p.name}
          </option>
        ))}
      </select>
      <input
        ref={inputRef}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') send()
        }}
        placeholder="输入消息，回车发送"
        style={inputStyle}
      />
      <button onClick={send} style={sendStyle}>
        发送
      </button>
      <div style={{ position: 'relative' }}>
        <button
          onClick={() => setMenuOpen((v) => !v)}
          style={plusStyle}
          title="插入其他类型"
        >
          ＋
        </button>
        {menuOpen && (
          <div style={menuStyle}>
            <MenuItem
              onClick={() =>
                appendItem({ type: 'time', id: uid('t'), text: '上午 9:41' })
              }
            >
              时间分割
            </MenuItem>
            <MenuItem
              onClick={() =>
                appendItem({
                  type: 'system',
                  id: uid('s'),
                  text: '以上是打招呼的内容',
                })
              }
            >
              系统提示
            </MenuItem>
            <MenuItem
              onClick={() =>
                appendItem({
                  type: 'message',
                  id: uid('m'),
                  profileId: speakerId,
                  body: { kind: 'redpacket', note: '恭喜发财', amount: '6.66' },
                })
              }
            >
              红包
            </MenuItem>
            <MenuItem
              onClick={() =>
                appendItem({
                  type: 'message',
                  id: uid('m'),
                  profileId: speakerId,
                  body: { kind: 'transfer', note: '转账', amount: '100.00' },
                })
              }
            >
              转账
            </MenuItem>
            <MenuItem
              onClick={() =>
                appendItem({
                  type: 'message',
                  id: uid('m'),
                  profileId: speakerId,
                  body: { kind: 'voice', seconds: 3 },
                })
              }
            >
              语音
            </MenuItem>
            <MenuItem
              onClick={() =>
                appendItem({
                  type: 'message',
                  id: uid('m'),
                  profileId: speakerId,
                  body: { kind: 'image', ratio: 0.8 },
                })
              }
            >
              图片
            </MenuItem>
          </div>
        )}
      </div>
    </div>
  )
}

function MenuItem({
  children,
  onClick,
}: {
  children: React.ReactNode
  onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      style={{
        display: 'block',
        width: '100%',
        textAlign: 'left',
        padding: '8px 14px',
        border: 'none',
        background: 'transparent',
        fontSize: 14,
        cursor: 'pointer',
        color: '#1f2328',
      }}
    >
      {children}
    </button>
  )
}

const barStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  padding: '10px 12px',
  background: '#fff',
  borderTop: '1px solid #e1e4e8',
}
const selectStyle: React.CSSProperties = {
  height: 36,
  borderRadius: 8,
  border: '1px solid #e1e4e8',
  padding: '0 6px',
  maxWidth: 110,
  fontSize: 13,
  background: '#fff',
}
const inputStyle: React.CSSProperties = {
  flex: 1,
  height: 36,
  borderRadius: 8,
  border: '1px solid #e1e4e8',
  padding: '0 12px',
  fontSize: 14,
  minWidth: 0,
}
const sendStyle: React.CSSProperties = {
  height: 36,
  padding: '0 16px',
  borderRadius: 8,
  border: 'none',
  background: '#07c160',
  color: '#fff',
  fontSize: 14,
  fontWeight: 600,
  cursor: 'pointer',
}
const plusStyle: React.CSSProperties = {
  width: 36,
  height: 36,
  borderRadius: 8,
  border: '1px solid #e1e4e8',
  background: '#fff',
  fontSize: 18,
  cursor: 'pointer',
}
const menuStyle: React.CSSProperties = {
  position: 'absolute',
  bottom: 44,
  right: 0,
  width: 140,
  background: '#fff',
  borderRadius: 10,
  boxShadow: '0 6px 24px rgba(0,0,0,.18)',
  border: '1px solid #eee',
  overflow: 'hidden',
  zIndex: 20,
}
