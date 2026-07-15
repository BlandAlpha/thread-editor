import './skin.css'
import { Share, MessageSquare, ThumbsUp, ChevronLeft, ChevronRight, Search, SquarePen, MoreHorizontal } from 'lucide-react'
import type { Profile, ThreadContent, ThreadPost } from '../../model/types'
import type { RendererProps } from '../wechat/WechatRenderer'
import { useStore } from '../../store/useStore'
import { EditableText } from '../../editor/EditableText'
import { EditableImage, ImageTileManager } from '../../editor/ImageTiles'
import { EditableBlock } from '../../editor/blocks'
import { Avatar } from '../shared/Avatar'

// Baidu Tieba thread: bar-name pill nav, main post with bold title + author
// (Lv badge) + share/comment/like actions, then floor replies (第x楼 + 时间 +
// 地区), each optionally carrying 楼中楼 sub-replies in a gray box. The OP gets
// a blue 楼主 tag in 楼中楼. Profile.badge is the level text (default Lv.8).
export function TiebaRenderer({ project, mode = 'edit' }: RendererProps) {
  const content = project.content as ThreadContent
  const cfg = project.themeConfig
  const updateThemeConfig = useStore((s) => s.updateThemeConfig)
  const profileById = new Map(project.profiles.map((p) => [p.id, p]))

  return (
    <div className="tieba-skin">
      <div className="tb-nav" data-export-header>
        <span className="tb-back"><ChevronLeft size={24} strokeWidth={2.2} /></span>
        <span className="tb-bar-pill">
          <span className="tb-bar-icon">吧</span>
          <EditableText
            value={cfg.title}
            placeholder="xx吧"
            singleLine
            onChange={(title) => updateThemeConfig({ title })}
          />
          <ChevronRight size={14} color="#a3a3a3" />
        </span>
        <span className="tb-nav-icons">
          <Search size={19} />
          <SquarePen size={19} />
          <MoreHorizontal size={19} />
        </span>
      </div>

      <MainPost
        post={content.main}
        profile={profileById.get(content.main.profileId)}
        replyCount={content.replies.reduce(
          (n, r) => n + 1 + (r.children?.length ?? 0),
          0,
        )}
        mode={mode}
      />

      <div className="tb-divider" />
      <div className="tb-replies-head">
        <span className="tb-tab">全部回复</span>
        <span className="tb-tab-muted">只看楼主</span>
        <span className="tb-sorts">
          <span>热门</span>
          <span className="on">正序</span>
          <span>倒序</span>
        </span>
      </div>

      {content.replies.map((r, i) => {
        const reply = (
          <Reply
            post={r}
            profile={profileById.get(r.profileId)}
            opId={content.main.profileId}
            profileById={profileById}
            floor={i + 2}
            mode={mode}
          />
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

function lvOf(profile?: Profile): string {
  return profile?.badge || 'Lv.8'
}

function MainPost({
  post,
  profile,
  replyCount,
  mode,
}: {
  post: ThreadPost
  profile?: Profile
  replyCount: number
  mode: 'edit' | 'export'
}) {
  const updateThreadPost = useStore((s) => s.updateThreadPost)
  const select = useStore((s) => s.select)

  return (
    <div
      className="tb-main"
      data-export-item={post.id}
      onPointerDown={(e) => {
        if (mode !== 'edit') return
        e.stopPropagation()
        select({ kind: 'item', id: post.id })
      }}
    >
      <div className="tb-author">
        {profile && <Avatar profile={profile} size={42} radius={21} />}
        <div className="tb-author-names">
          <div className="tb-author-name">
            {profile?.name}
            <span className="tb-lv">{lvOf(profile)}</span>
          </div>
          <div className="tb-author-sub">
            <EditableText
              value={post.time}
              placeholder="07-11 广西"
              singleLine
              onChange={(time) => updateThreadPost(post.id, { time })}
            />
          </div>
        </div>
        <span className="tb-follow">关注</span>
      </div>

      <div className="tb-title">
        <EditableText
          value={post.title ?? ''}
          placeholder="帖子标题"
          singleLine
          onChange={(title) => updateThreadPost(post.id, { title })}
        />
      </div>
      <div className="tb-content">
        <EditableText
          value={post.text}
          placeholder="正文内容"
          onChange={(text) => updateThreadPost(post.id, { text })}
        />
      </div>

      {post.imageKeys.map((k) => (
        <EditableImage key={k} className="tb-image" imageKey={k} mode={mode} />
      ))}
      {mode === 'edit' && (
        <ImageTileManager
          keys={post.imageKeys}
          mode={mode}
          onChange={(keys) => updateThreadPost(post.id, { imageKeys: keys })}
        />
      )}

      <div className="tb-main-actions">
        <span className="tb-act">
          <Share /> 分享
        </span>
        <span className="tb-act">
          <MessageSquare />
          <span>{replyCount}</span>
        </span>
        <span className="tb-act">
          <ThumbsUp />
          <EditableText
            value={post.stats.likes ?? ''}
            placeholder="31"
            singleLine
            className="stat-edit"
            onChange={(v) => updateThreadPost(post.id, { stats: { ...post.stats, likes: v } })}
          />
        </span>
      </div>
    </div>
  )
}

function Reply({
  post,
  profile,
  opId,
  profileById,
  floor,
  mode,
}: {
  post: ThreadPost
  profile?: Profile
  opId: string
  profileById: Map<string, Profile>
  floor: number
  mode: 'edit' | 'export'
}) {
  const updateThreadPost = useStore((s) => s.updateThreadPost)
  const select = useStore((s) => s.select)

  return (
    <div className="tb-reply" data-export-item={post.id}>
      {profile && <Avatar profile={profile} size={36} radius={18} />}
      <div className="tb-reply-body">
        <div className="tb-reply-head">
          <span className="tb-reply-name">{profile?.name}</span>
          <span className="tb-lv">{lvOf(profile)}</span>
          <span className="tb-reply-like">
            <ThumbsUp />
            <EditableText
              value={post.stats.likes ?? ''}
              placeholder="13"
              singleLine
              className="stat-edit"
              onChange={(v) => updateThreadPost(post.id, { stats: { ...post.stats, likes: v } })}
            />
          </span>
        </div>
        <div className="tb-reply-text">
          <EditableText
            value={post.text}
            placeholder="回复内容"
            onChange={(text) => updateThreadPost(post.id, { text })}
          />
        </div>
        {post.imageKeys.map((k) => (
          <EditableImage key={k} className="tb-image" imageKey={k} mode={mode} />
        ))}
        {mode === 'edit' && (
          <ImageTileManager
            keys={post.imageKeys}
            mode={mode}
            onChange={(keys) => updateThreadPost(post.id, { imageKeys: keys })}
          />
        )}

        <div className="tb-reply-meta">
          <span>第{floor}楼</span>
          <EditableText
            value={post.time}
            placeholder="07-11 河南"
            singleLine
            onChange={(time) => updateThreadPost(post.id, { time })}
          />
        </div>

        {post.children && post.children.length > 0 && (
          <div className="tb-lzl">
            {post.children.map((ch) => {
              const p = profileById.get(ch.profileId)
              return (
                <div
                  key={ch.id}
                  className="tb-lzl-row"
                  onPointerDown={(e) => {
                    if (mode !== 'edit') return
                    e.stopPropagation()
                    select({ kind: 'item', id: ch.id })
                  }}
                >
                  <span className="tb-lzl-name">{p?.name}</span>
                  {ch.profileId === opId && <span className="tb-louzhu">楼主</span>}
                  <span style={{ color: '#666' }}>：</span>
                  <EditableText
                    value={ch.text}
                    placeholder="楼中楼回复"
                    singleLine
                    className="inline-edit"
                    onChange={(text) => updateThreadPost(ch.id, { text })}
                  />
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
