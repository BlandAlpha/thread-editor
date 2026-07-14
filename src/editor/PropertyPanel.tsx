import { useStore } from '../store/useStore'
import { ProfileEditor, SectionTitle, Field } from './ProfilePanel'
import type { ChatContent, ChatItem } from '../model/types'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select'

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

function ItemProperties({ item }: { item: ChatItem }) {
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

export function ThemeSettings() {
  const project = useStore((s) => s.activeProject())!
  const updateThemeConfig = useStore((s) => s.updateThemeConfig)
  const setGroup = useStore((s) => s.setGroup)
  const cfg = project.themeConfig
  const chat = project.content.kind === 'chat' ? (project.content as ChatContent) : null

  return (
    <div className="flex flex-col gap-4">
      <SectionTitle>界面设置</SectionTitle>

      <Field label="标题 / 联系人名">
        <Input
          value={cfg.title}
          onChange={(e) => updateThemeConfig({ title: e.target.value })}
        />
      </Field>

      {chat && (
        <>
          <div className="flex items-center gap-2">
            <Switch
              id="isGroup"
              checked={chat.isGroup}
              onCheckedChange={(v) => setGroup(v)}
            />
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

      <div className="flex items-center gap-2">
        <Switch
          id="dark"
          checked={cfg.dark}
          onCheckedChange={(v) => updateThemeConfig({ dark: v })}
        />
        <Label htmlFor="dark" className="text-sm text-foreground">
          深色模式
        </Label>
      </div>
    </div>
  )
}
