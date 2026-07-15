import { useState, useSyncExternalStore } from 'react'
import { UserPlus, Upload, Trash2, ChevronDown, ChevronRight } from 'lucide-react'
import { useStore } from '../store/useStore'
import { imageStore } from '../store/imageStore'
import { Avatar } from '../themes/shared/Avatar'
import type { Profile, ThemeId } from '../model/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'

// Profile.badge means something different per theme. Returns the field to show
// for it (or null for themes that don't use it). `handle` = X @-username input
// with strict character filtering.
function badgeFieldFor(
  theme: ThemeId | undefined,
): { label: string; placeholder: string; handle: boolean } | null {
  switch (theme) {
    case 'x':
      return { label: '用户名（@，仅限字母、数字、下划线）', placeholder: 'username', handle: true }
    case 'qq':
      return { label: '群头衔（可选，如 群主）', placeholder: '群主', handle: false }
    case 'tieba':
      return { label: '等级（如 Lv.8）', placeholder: 'Lv.8', handle: false }
    default:
      return null
  }
}

// The project's cast of profiles. Two interaction modes:
// - desktop left column: clicking selects the profile → editor shows in the
//   right property panel;
// - mobile drawer (`inlineEdit`): clicking expands the editor RIGHT UNDER the
//   row, inside the drawer — no hidden panel elsewhere.
export function ProfilePanel({ inlineEdit = false }: { inlineEdit?: boolean }) {
  const project = useStore((s) => s.activeProject())
  const addProfile = useStore((s) => s.addProfile)
  const select = useStore((s) => s.select)
  const selection = useStore((s) => s.selection)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  if (!project) return null

  return (
    <div>
      <SectionTitle>角色</SectionTitle>
      <div className="flex flex-col gap-1">
        {project.profiles.map((p) => {
          const active = inlineEdit
            ? expandedId === p.id
            : selection.kind === 'profile' && selection.id === p.id
          const onClick = () => {
            if (inlineEdit) setExpandedId(active ? null : p.id)
            else select(active ? { kind: 'none' } : { kind: 'profile', id: p.id })
          }
          return (
            <div key={p.id}>
              <button
                onClick={onClick}
                className={`flex w-full items-center gap-2.5 rounded-lg border px-2 py-1.5 text-left transition-colors ${
                  active ? 'border-primary bg-primary/5' : 'border-transparent hover:bg-accent'
                }`}
              >
                <Avatar profile={p} size={32} radius={5} />
                <span className="min-w-0 flex-1 truncate text-sm">{p.name}</span>
                {p.isMe && <span className="text-xs font-semibold text-primary">我</span>}
                {inlineEdit &&
                  (active ? (
                    <ChevronDown className="size-4 text-muted-foreground" />
                  ) : (
                    <ChevronRight className="size-4 text-muted-foreground" />
                  ))}
              </button>
              {inlineEdit && active && (
                <div className="mb-1 mt-1.5 rounded-lg border bg-muted/30 p-3">
                  <ProfileEditor
                    profile={p}
                    onDeleted={() => setExpandedId(null)}
                    compact
                  />
                </div>
              )}
            </div>
          )
        })}
      </div>
      <Button variant="outline" className="mt-2.5 w-full border-dashed" onClick={() => {
        const id = addProfile()
        if (inlineEdit) setExpandedId(id)
      }}>
        <UserPlus /> 新建角色
      </Button>
    </div>
  )
}

// Editor for a single profile — rendered in the desktop property panel, or
// inline inside the mobile drawer (compact hides the section title).
export function ProfileEditor({
  profile,
  onDeleted,
  compact = false,
}: {
  profile: Profile
  onDeleted?: () => void
  compact?: boolean
}) {
  const updateProfile = useStore((s) => s.updateProfile)
  const setMe = useStore((s) => s.setMe)
  const deleteProfile = useStore((s) => s.deleteProfile)
  const project = useStore((s) => s.activeProject())
  const select = useStore((s) => s.select)
  const isChat = project?.content.kind === 'chat'

  // Profile.badge is interpreted per theme; each gets its own labelled field.
  const badgeField = badgeFieldFor(project?.theme)

  const avatarUrl = useSyncExternalStore(imageStore.subscribe, () =>
    imageStore.get(profile.avatarKey),
  )

  const onUpload = async (file: File | undefined) => {
    if (!file) return
    if (profile.avatarKey && imageStore.has(profile.avatarKey)) {
      await imageStore.replace(profile.avatarKey, file)
    } else {
      const key = await imageStore.put(file)
      updateProfile(profile.id, { avatarKey: key })
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {!compact && <SectionTitle>角色资料</SectionTitle>}
      <div className="flex items-center gap-3">
        <Avatar profile={profile} size={56} radius={8} />
        <div className="flex flex-col gap-1.5">
          <Button variant="outline" size="sm" asChild>
            <label className="cursor-pointer">
              <Upload /> 上传头像
              <input
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => onUpload(e.target.files?.[0])}
              />
            </label>
          </Button>
          {avatarUrl && (
            <Button
              variant="ghost"
              size="sm"
              className="text-destructive hover:text-destructive"
              onClick={() => {
                if (profile.avatarKey) imageStore.remove(profile.avatarKey)
                updateProfile(profile.id, { avatarKey: undefined })
              }}
            >
              移除头像
            </Button>
          )}
        </div>
      </div>

      <Field label="昵称">
        <Input
          value={profile.name}
          onChange={(e) => updateProfile(profile.id, { name: e.target.value })}
        />
      </Field>

      {badgeField && (
        <Field label={badgeField.label}>
          {badgeField.handle ? (
            // X / Twitter @handle: only letters, digits and underscore, ≤15 chars.
            <div className="flex h-9 w-full items-center rounded-md border border-input bg-background pl-3 text-sm shadow-sm transition-colors focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-1">
              <span className="select-none text-muted-foreground">@</span>
              <input
                value={profile.badge ?? ''}
                placeholder={badgeField.placeholder}
                maxLength={15}
                inputMode="text"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                onChange={(e) =>
                  updateProfile(profile.id, {
                    badge: e.target.value.replace(/[^A-Za-z0-9_]/g, ''),
                  })
                }
                className="h-full min-w-0 flex-1 bg-transparent px-1 outline-none placeholder:text-muted-foreground"
              />
            </div>
          ) : (
            <Input
              value={profile.badge ?? ''}
              placeholder={badgeField.placeholder}
              onChange={(e) => updateProfile(profile.id, { badge: e.target.value })}
            />
          )}
        </Field>
      )}

      <Field label="头像底色（无图时）">
        <input
          type="color"
          value={profile.avatarColor}
          onChange={(e) => updateProfile(profile.id, { avatarColor: e.target.value })}
          className="h-8 w-11 cursor-pointer rounded border bg-transparent"
        />
      </Field>

      {isChat && (
        <div className="flex items-center gap-2">
          <Switch
            id="isMe"
            checked={!!profile.isMe}
            onCheckedChange={() => setMe(profile.id)}
          />
          <Label htmlFor="isMe" className="text-sm text-foreground">
            设为「我」（右侧气泡）
          </Label>
        </div>
      )}

      <Button
        variant="outline"
        className="text-destructive hover:text-destructive"
        onClick={() => {
          deleteProfile(profile.id)
          select({ kind: 'none' })
          onDeleted?.()
        }}
      >
        <Trash2 /> 删除角色
      </Button>
    </div>
  )
}

export function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <div className="mb-2 mt-1 text-xs font-semibold tracking-wide text-muted-foreground">
      {children}
    </div>
  )
}

export function Field({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs text-muted-foreground">{label}</span>
      {children}
    </div>
  )
}
