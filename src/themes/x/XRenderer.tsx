import './skin.css'
import { MessageCircle, Repeat2, Heart, Bookmark, ArrowLeft, MoreHorizontal } from 'lucide-react'
import type { Profile, ThreadContent, ThreadPost } from '../../model/types'
import type { RendererProps } from '../wechat/WechatRenderer'
import { useStore } from '../../store/useStore'
import { EditableText } from '../../editor/EditableText'
import { EditableImage, ImageTileManager } from '../../editor/ImageTiles'
import { EditableBlock } from '../../editor/blocks'
import { Avatar } from '../shared/Avatar'

// X / Twitter post detail: nav "帖子", main post (author + 关注 pill + big text
// + image + time·views), then the reply timeline. Per user's spec the action
// bar keeps ONLY reply / repost / like / bookmark — no analytics/share/grok.
// Profile.badge doubles as the @handle (fallback: the name itself).
export function XRenderer({ project, mode = 'edit' }: RendererProps) {
  const content = project.content as ThreadContent
  const cfg = project.themeConfig
  const profileById = new Map(project.profiles.map((p) => [p.id, p]))

  return (
    <div className={`x-skin${cfg.dark ? ' dark' : ''}`}>
      <div className="x-nav" data-export-header>
        <span className="x-nav-icon"><ArrowLeft size={20} /></span>
        <span className="x-nav-title">帖子</span>
        <span className="x-nav-icon"><MoreHorizontal size={19} /></span>
      </div>

      <MainPost post={content.main} profile={profileById.get(content.main.profileId)} mode={mode} />

      {content.replies.map((r) => {
        const reply = (
          <Reply post={r} profile={profileById.get(r.profileId)} mode={mode} />
        )
        return mode === 'edit' ? (
          <EditableBlock key={r.id} id={r.id} speakerId={r.profileId}>
            {reply}
          </EditableBlock>
        ) : (
          <div key={r.id}>{reply}</div>
        )
      })}
    </div>
  )
}

function handleOf(profile?: Profile): string {
  const h = profile?.badge || profile?.name || 'user'
  return h.startsWith('@') ? h : `@${h}`
}

function usePostImages(post: ThreadPost, mode: 'edit' | 'export') {
  const updateThreadPost = useStore((s) => s.updateThreadPost)
  return (
    <>
      {post.imageKeys.map((k) => (
        <EditableImage key={k} className="x-image" imageKey={k} mode={mode} />
      ))}
      {mode === 'edit' && (
        <ImageTileManager
          keys={post.imageKeys}
          mode={mode}
          onChange={(keys) => updateThreadPost(post.id, { imageKeys: keys })}
        />
      )}
    </>
  )
}

function MainPost({
  post,
  profile,
  mode,
}: {
  post: ThreadPost
  profile?: Profile
  mode: 'edit' | 'export'
}) {
  const updateThreadPost = useStore((s) => s.updateThreadPost)
  const select = useStore((s) => s.select)
  const images = usePostImages(post, mode)

  return (
    <div
      className="x-main"
      data-export-item={post.id}
      onPointerDown={(e) => {
        if (mode !== 'edit') return
        e.stopPropagation()
        select({ kind: 'item', id: post.id })
      }}
    >
      <div className="x-main-head">
        {profile && <Avatar profile={profile} size={40} radius={20} />}
        <div className="x-main-names">
          <div className="x-name">{profile?.name}</div>
          <div className="x-handle">{handleOf(profile)}</div>
        </div>
        <span className="x-follow">关注</span>
      </div>

      <div className="x-main-text">
        <EditableText
          value={post.text}
          placeholder="正文"
          onChange={(text) => updateThreadPost(post.id, { text })}
        />
      </div>

      {images}

      <div className="x-main-meta">
        <EditableText
          value={post.time}
          placeholder="13:35 · 2026/7/13"
          singleLine
          onChange={(time) => updateThreadPost(post.id, { time })}
        />
        <span>·</span>
        <b>
          <EditableText
            value={post.stats.views ?? ''}
            placeholder="23万"
            singleLine
            className="stat-edit"
            onChange={(views) =>
              updateThreadPost(post.id, { stats: { ...post.stats, views } })
            }
          />
        </b>
        <span>次查看</span>
      </div>

      <div className="x-main-actions">
        <ActionBar post={post} withCounts={false} />
      </div>

      <div className="x-composer">发布你的回复</div>
    </div>
  )
}

function Reply({
  post,
  profile,
  mode,
}: {
  post: ThreadPost
  profile?: Profile
  mode: 'edit' | 'export'
}) {
  const updateThreadPost = useStore((s) => s.updateThreadPost)
  const images = usePostImages(post, mode)

  return (
    <div className="x-reply" data-export-item={post.id}>
      {profile && <Avatar profile={profile} size={40} radius={20} />}
      <div className="x-reply-body">
        <div className="x-reply-head">
          <span className="x-name">{profile?.name}</span>
          <span className="x-handle">{handleOf(profile)}</span>
          <span className="x-handle">·</span>
          <span className="x-handle">
            <EditableText
              value={post.time}
              placeholder="8小时"
              singleLine
              onChange={(time) => updateThreadPost(post.id, { time })}
            />
          </span>
          <span className="x-dots"><MoreHorizontal size={16} /></span>
        </div>
        <div className="x-reply-text">
          <EditableText
            value={post.text}
            placeholder="回复内容"
            onChange={(text) => updateThreadPost(post.id, { text })}
          />
        </div>
        {images}
        <ActionBar post={post} withCounts />
      </div>
    </div>
  )
}

// The 4-action bar: reply / repost / like / bookmark. Counts inline-editable.
function ActionBar({ post, withCounts }: { post: ThreadPost; withCounts: boolean }) {
  const updateThreadPost = useStore((s) => s.updateThreadPost)
  const stat = (key: 'replies' | 'reposts' | 'likes', placeholder: string) =>
    withCounts ? (
      <span className="x-count">
        <EditableText
          value={post.stats[key] ?? ''}
          placeholder={placeholder}
          singleLine
          className="stat-edit"
          onChange={(v) =>
            updateThreadPost(post.id, { stats: { ...post.stats, [key]: v } })
          }
        />
      </span>
    ) : null

  return (
    <div className="x-actions" style={withCounts ? undefined : { width: '100%', maxWidth: 'none' }}>
      <span className="x-act">
        <MessageCircle />
        {stat('replies', '')}
      </span>
      <span className="x-act">
        <Repeat2 />
        {stat('reposts', '')}
      </span>
      <span className="x-act">
        <Heart />
        {stat('likes', '')}
      </span>
      <span className="x-act">
        <Bookmark />
      </span>
    </div>
  )
}
