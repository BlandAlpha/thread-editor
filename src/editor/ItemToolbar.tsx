import { useStore } from '../store/useStore'
import { uid } from '../model/factory'
import type { ChatItem } from '../model/types'

// Floating action bar shown on the selected chat item: move up/down, insert a
// text message below, and delete. Sits at the top-right of the item frame.
export function ItemToolbar({ itemId }: { itemId: string }) {
  const moveItem = useStore((s) => s.moveItem)
  const deleteItem = useStore((s) => s.deleteItem)
  const insertChatItem = useStore((s) => s.insertChatItem)
  const select = useStore((s) => s.select)
  const active = useStore((s) => s.activeProject())

  const insertBelow = () => {
    // Insert as the same speaker when the selected item is a message.
    const items = active?.content.kind === 'chat' ? active.content.items : []
    const cur = items.find((it) => it.id === itemId)
    const speaker =
      cur && cur.type === 'message'
        ? cur.profileId
        : (active?.profiles.find((p) => !p.isMe)?.id ??
          active?.profiles[0]?.id ??
          '')
    const item: ChatItem = {
      type: 'message',
      id: uid('m'),
      profileId: speaker,
      body: { kind: 'text', text: '' },
    }
    insertChatItem(item, itemId)
    select({ kind: 'item', id: item.id })
  }

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      style={{
        position: 'absolute',
        top: -14,
        right: 6,
        display: 'flex',
        gap: 2,
        background: '#1f2328',
        borderRadius: 8,
        padding: 2,
        boxShadow: '0 4px 12px rgba(0,0,0,.25)',
        zIndex: 5,
      }}
    >
      <Btn label="上移" onClick={() => moveItem(itemId, -1)}>↑</Btn>
      <Btn label="下移" onClick={() => moveItem(itemId, 1)}>↓</Btn>
      <Btn label="在下方插入" onClick={insertBelow}>＋</Btn>
      <Btn label="删除" onClick={() => deleteItem(itemId)} danger>
        🗑
      </Btn>
    </div>
  )
}

function Btn({
  children,
  label,
  onClick,
  danger,
}: {
  children: React.ReactNode
  label: string
  onClick: () => void
  danger?: boolean
}) {
  return (
    <button
      title={label}
      onClick={(e) => {
        e.stopPropagation()
        onClick()
      }}
      style={{
        width: 26,
        height: 24,
        border: 'none',
        borderRadius: 6,
        background: danger ? '#7f1d1d' : 'transparent',
        color: '#fff',
        fontSize: 13,
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {children}
    </button>
  )
}
