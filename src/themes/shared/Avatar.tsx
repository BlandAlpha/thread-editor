import { useSyncExternalStore } from 'react'
import type { Profile } from '../../model/types'
import { imageStore } from '../../store/imageStore'

interface Props {
  profile: Profile
  size?: number
  /** border-radius; WeChat/QQ square-ish, others may pass 50%. */
  radius?: number
}

// Renders a profile's avatar image if one is loaded this session, else a
// coloured tile with the name's first character.
export function Avatar({ profile, size = 40, radius = 6 }: Props) {
  const url = useSyncExternalStore(
    imageStore.subscribe,
    () => imageStore.get(profile.avatarKey),
  )
  const initial = (profile.name || '?').trim().charAt(0) || '?'

  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        background: url ? undefined : profile.avatarColor,
        color: '#fff',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: size * 0.42,
        fontWeight: 500,
        overflow: 'hidden',
        flexShrink: 0,
        userSelect: 'none',
      }}
    >
      {url ? (
        <img
          src={url}
          alt=""
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
      ) : (
        initial
      )}
    </div>
  )
}
