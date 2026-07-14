import { create } from 'zustand'
import { GripVertical, ArrowUp, ArrowDown, Plus, Trash2 } from 'lucide-react'
import { useStore } from '../store/useStore'
import { uid } from '../model/factory'
import type { ChatContent, ChatItem } from '../model/types'
import { cn } from '@/lib/utils'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu'

// ---------------------------------------------------------------------------
// Block editing chrome. In edit mode every message/separator is wrapped in an
// EditableBlock: an independent unit with a left drag handle that belongs to
// the block itself (not a floating popup), hover/selected outlines, and an
// attached toolbar when selected. Dragging uses Pointer Events (works with
// touch — the handle sets touch-action:none), not HTML5 drag-and-drop.
// ---------------------------------------------------------------------------

interface DndState {
  drag: string | null
  target: { id: string; place: 'before' | 'after' } | null
}
// Tiny ephemeral store so every block sees the current drag/drop state.
const useDnd = create<DndState>(() => ({ drag: null, target: null }))

export function EditableBlock({
  item,
  children,
}: {
  item: ChatItem
  children: React.ReactNode
}) {
  const selected = useStore(
    (s) => s.selection.kind === 'item' && s.selection.id === item.id,
  )
  const select = useStore((s) => s.select)
  const reorderItemTo = useStore((s) => s.reorderItemTo)
  const dragging = useDnd((s) => s.drag === item.id)
  const isTarget = useDnd(
    (s) => s.target?.id === item.id && s.drag !== null && s.drag !== item.id,
  )
  const targetPlace = useDnd((s) => s.target?.place)

  const onHandleDown = (e: React.PointerEvent) => {
    e.preventDefault()
    e.stopPropagation()
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    useDnd.setState({ drag: item.id, target: null })
    select({ kind: 'item', id: item.id })
  }

  const onHandleMove = (e: React.PointerEvent) => {
    if (useDnd.getState().drag !== item.id) return
    // Pointer capture keeps events on the handle; hit-test the stack under the
    // pointer to find which block we're hovering and whether we're in its
    // upper or lower half.
    const stack = document.elementsFromPoint(e.clientX, e.clientY)
    const hit = stack
      .map((el) => (el as HTMLElement).closest?.('[data-block-id]') as HTMLElement | null)
      .find((el) => el && el.dataset.blockId !== item.id)
    if (hit) {
      const r = hit.getBoundingClientRect()
      useDnd.setState({
        target: {
          id: hit.dataset.blockId!,
          place: e.clientY < r.top + r.height / 2 ? 'before' : 'after',
        },
      })
    }
    // Auto-scroll the canvas when dragging near its edges.
    const sc = document.querySelector('[data-block-scroll]')
    if (sc) {
      const r = sc.getBoundingClientRect()
      if (e.clientY < r.top + 56) sc.scrollTop -= 10
      else if (e.clientY > r.bottom - 56) sc.scrollTop += 10
    }
  }

  const onHandleUp = () => {
    const { drag, target } = useDnd.getState()
    if (drag && target) reorderItemTo(drag, target.id, target.place)
    useDnd.setState({ drag: null, target: null })
  }

  return (
    <div
      data-block-id={item.id}
      data-selected={selected || undefined}
      className={cn(
        'block-wrap group relative flex rounded-md transition-colors',
        dragging && 'opacity-40',
        selected ? 'ring-2 ring-primary/70' : 'hover:bg-black/[0.04]',
      )}
      onPointerDown={(e) => {
        e.stopPropagation()
        select({ kind: 'item', id: item.id })
      }}
    >
      {/* drop indicator lines */}
      {isTarget && targetPlace === 'before' && <DropLine side="top" />}
      {isTarget && targetPlace === 'after' && <DropLine side="bottom" />}

      {/* drag handle — part of the block, in its own gutter */}
      <div
        className="block-handle flex w-6 flex-shrink-0 cursor-grab touch-none select-none items-center justify-center active:cursor-grabbing"
        title="拖动排序"
        onPointerDown={onHandleDown}
        onPointerMove={onHandleMove}
        onPointerUp={onHandleUp}
        onPointerCancel={onHandleUp}
      >
        <GripVertical className="size-4 text-muted-foreground" />
      </div>

      <div className="min-w-0 flex-1">{children}</div>

      {selected && !dragging && <BlockToolbar item={item} />}
    </div>
  )
}

function DropLine({ side }: { side: 'top' | 'bottom' }) {
  return (
    <div
      className={cn(
        'pointer-events-none absolute left-6 right-2 z-10 h-[3px] rounded-full bg-primary',
        side === 'top' ? '-top-[3px]' : '-bottom-[3px]',
      )}
    />
  )
}

// Attached toolbar tab on the selected block: move / insert-below / delete.
function BlockToolbar({ item }: { item: ChatItem }) {
  const moveItem = useStore((s) => s.moveItem)
  const deleteItem = useStore((s) => s.deleteItem)
  const insertChatItem = useStore((s) => s.insertChatItem)
  const select = useStore((s) => s.select)

  const insertBelow = () => {
    const speaker = item.type === 'message' ? item.profileId : ''
    const next: ChatItem = {
      type: 'message',
      id: uid('m'),
      profileId: speaker,
      body: { kind: 'text', text: '' },
    }
    if (!speaker) {
      // Separator selected: fall back to the first profile.
      const p = useStore.getState().activeProject()?.profiles[0]
      if (!p) return
      next.profileId = p.id
    }
    insertChatItem(next, item.id)
    select({ kind: 'item', id: next.id })
  }

  return (
    <div
      className="absolute -top-8 right-1 z-20 flex items-center gap-0.5 rounded-md border bg-card p-0.5 shadow-sm"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <ToolBtn label="上移" onClick={() => moveItem(item.id, -1)}>
        <ArrowUp className="size-3.5" />
      </ToolBtn>
      <ToolBtn label="下移" onClick={() => moveItem(item.id, 1)}>
        <ArrowDown className="size-3.5" />
      </ToolBtn>
      <ToolBtn label="在下方插入" onClick={insertBelow}>
        <Plus className="size-3.5" />
      </ToolBtn>
      <ToolBtn label="删除" onClick={() => deleteItem(item.id)} danger>
        <Trash2 className="size-3.5" />
      </ToolBtn>
    </div>
  )
}

function ToolBtn({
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
      className={cn(
        'flex h-7 w-7 items-center justify-center rounded transition-colors hover:bg-accent',
        danger && 'text-destructive hover:bg-destructive/10',
      )}
    >
      {children}
    </button>
  )
}

// ---------------------------------------------------------------------------
// Trailing "add block" row — lives at the end of the message list, inside the
// editing sheet, so adding reads as appending to the document (no floating +).
// ---------------------------------------------------------------------------

export function AddBlockRow() {
  const project = useStore((s) => s.activeProject())
  const insertChatItem = useStore((s) => s.insertChatItem)
  const select = useStore((s) => s.select)

  const chat = project?.content.kind === 'chat' ? (project.content as ChatContent) : null
  if (!chat || !project) return null

  const lastId = () => chat.items.at(-1)?.id ?? null

  // Alternate speaker from the last message for a natural back-and-forth.
  const nextSpeaker = (): string => {
    const profiles = project.profiles
    const lastMsg = [...chat.items].reverse().find((it) => it.type === 'message') as
      | Extract<ChatItem, { type: 'message' }>
      | undefined
    const lastProfile = lastMsg && profiles.find((p) => p.id === lastMsg.profileId)
    if (lastProfile?.isMe) return (profiles.find((p) => !p.isMe) ?? profiles[0]).id
    return (profiles.find((p) => p.isMe) ?? profiles[0]).id
  }

  const append = (item: ChatItem) => {
    insertChatItem(item, lastId())
    select({ kind: 'item', id: item.id })
  }
  const asMsg = (body: Extract<ChatItem, { type: 'message' }>['body']): ChatItem => ({
    type: 'message',
    id: uid('m'),
    profileId: nextSpeaker(),
    body,
  })

  return (
    <div className="px-4 pb-8 pt-3" onPointerDown={(e) => e.stopPropagation()}>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-neutral-400/60 py-2.5 text-sm text-neutral-500 transition-colors hover:border-primary hover:text-primary">
            <Plus className="size-4" /> 添加消息
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="center" className="w-40">
          <DropdownMenuItem onSelect={() => append(asMsg({ kind: 'text', text: '' }))}>
            文字消息
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() => append({ type: 'time', id: uid('t'), text: '2024年12月11日 11:05' })}
          >
            时间分割
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() => append({ type: 'system', id: uid('s'), text: '以上是打招呼的内容' })}
          >
            系统提示
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() =>
              append(asMsg({ kind: 'redpacket', note: '恭喜发财，大吉大利', amount: '6.66' }))
            }
          >
            红包
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() => append(asMsg({ kind: 'transfer', note: '转账', amount: '100.00' }))}
          >
            转账
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => append(asMsg({ kind: 'voice', seconds: 3 }))}>
            语音
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => append(asMsg({ kind: 'image', ratio: 0.8 }))}>
            图片
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
