import { useSyncExternalStore } from 'react'
import { useStore } from '../store/useStore'
import { imageStore } from '../store/imageStore'
import { Avatar } from '../themes/shared/Avatar'
import type { Profile } from '../model/types'

// Left-panel: the project's cast of profiles. Add, pick "me", edit inline via
// the property panel (clicking a profile selects it). Compact rows with avatar.
export function ProfilePanel() {
  const project = useStore((s) => s.activeProject())
  const addProfile = useStore((s) => s.addProfile)
  const select = useStore((s) => s.select)
  const selection = useStore((s) => s.selection)
  if (!project) return null

  return (
    <div>
      <SectionTitle>角色</SectionTitle>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        {project.profiles.map((p) => (
          <button
            key={p.id}
            onClick={() =>
              select(
                selection.kind === 'profile' && selection.id === p.id
                  ? { kind: 'none' }
                  : { kind: 'profile', id: p.id },
              )
            }
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '6px 8px',
              borderRadius: 8,
              border: '1px solid',
              borderColor:
                selection.kind === 'profile' && selection.id === p.id
                  ? '#3b82f6'
                  : 'transparent',
              background:
                selection.kind === 'profile' && selection.id === p.id
                  ? '#eff6ff'
                  : 'transparent',
              cursor: 'pointer',
              textAlign: 'left',
            }}
          >
            <Avatar profile={p} size={32} radius={5} />
            <span style={{ fontSize: 14, flex: 1, minWidth: 0 }}>{p.name}</span>
            {p.isMe && (
              <span style={{ fontSize: 11, color: '#07c160', fontWeight: 600 }}>
                我
              </span>
            )}
          </button>
        ))}
      </div>
      <button onClick={() => addProfile()} style={addBtnStyle}>
        ＋ 新建角色
      </button>
    </div>
  )
}

// Editor for a single profile — rendered inside the property panel.
export function ProfileEditor({ profile }: { profile: Profile }) {
  const updateProfile = useStore((s) => s.updateProfile)
  const setMe = useStore((s) => s.setMe)
  const deleteProfile = useStore((s) => s.deleteProfile)
  const project = useStore((s) => s.activeProject())
  const select = useStore((s) => s.select)
  const isChat = project?.content.kind === 'chat'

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
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <SectionTitle>角色资料</SectionTitle>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <Avatar profile={profile} size={56} radius={8} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <label style={smallBtnStyle}>
            上传头像
            <input
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => onUpload(e.target.files?.[0])}
            />
          </label>
          {avatarUrl && (
            <button
              style={{ ...smallBtnStyle, color: '#b42318' }}
              onClick={() => {
                if (profile.avatarKey) imageStore.remove(profile.avatarKey)
                updateProfile(profile.id, { avatarKey: undefined })
              }}
            >
              移除头像
            </button>
          )}
        </div>
      </div>

      <Field label="昵称">
        <input
          value={profile.name}
          onChange={(e) => updateProfile(profile.id, { name: e.target.value })}
          style={textInputStyle}
        />
      </Field>

      <Field label="头像底色（无图时）">
        <input
          type="color"
          value={profile.avatarColor}
          onChange={(e) =>
            updateProfile(profile.id, { avatarColor: e.target.value })
          }
          style={{ width: 44, height: 30, border: 'none', background: 'none' }}
        />
      </Field>

      {isChat && (
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
          <input
            type="checkbox"
            checked={!!profile.isMe}
            onChange={() => setMe(profile.id)}
          />
          设为「我」（右侧气泡）
        </label>
      )}

      <button
        style={{ ...addBtnStyle, color: '#b42318', borderColor: '#f3c0bb' }}
        onClick={() => {
          deleteProfile(profile.id)
          select({ kind: 'none' })
        }}
      >
        删除角色
      </button>
    </div>
  )
}

export function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        fontSize: 12,
        fontWeight: 600,
        color: '#656d76',
        margin: '4px 0 8px',
        letterSpacing: 0.3,
      }}
    >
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
    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
      <span style={{ fontSize: 12.5, color: '#656d76' }}>{label}</span>
      {children}
    </div>
  )
}

const addBtnStyle: React.CSSProperties = {
  marginTop: 10,
  width: '100%',
  padding: '8px',
  borderRadius: 8,
  border: '1px dashed #cbd2d9',
  background: '#fff',
  fontSize: 13,
  cursor: 'pointer',
  color: '#1f2328',
}
const smallBtnStyle: React.CSSProperties = {
  fontSize: 12.5,
  padding: '5px 10px',
  borderRadius: 6,
  border: '1px solid #e1e4e8',
  background: '#fff',
  cursor: 'pointer',
  textAlign: 'center',
}
export const textInputStyle: React.CSSProperties = {
  height: 34,
  borderRadius: 8,
  border: '1px solid #e1e4e8',
  padding: '0 10px',
  fontSize: 14,
  width: '100%',
  boxSizing: 'border-box',
}
