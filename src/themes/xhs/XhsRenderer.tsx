import './skin.css'
import { Heart, ChevronLeft, Share, Star, MessageCircle } from 'lucide-react'
import type { GalleryComment, GalleryContent, Profile } from '../../model/types'
import type { RendererProps } from '../wechat/WechatRenderer'
import { useStore } from '../../store/useStore'
import { EditableText } from '../../editor/EditableText'
import { EditableImage, ImageTileManager } from '../../editor/ImageTiles'
import { EditableBlock } from '../../editor/blocks'
import { imageStore } from '../../store/imageStore'
import { Avatar } from '../shared/Avatar'

// Xiaohongshu note detail: author nav with red 关注 pill, hero image (first
// key; dots show carousel count), bold title, caption + blue #tags, gray
// time/location, 共x条评论, comment list (作者 tag, per-comment likes, one
// level of nested replies), and the "说点什么…" composer at the end.
export function XhsRenderer({ project, mode = 'edit' }: RendererProps) {
  const content = project.content as GalleryContent
  const updateGallery = useStore((s) => s.updateGallery)
  const profileById = new Map(project.profiles.map((p) => [p.id, p]))
  const author = profileById.get(content.authorId)

  return (
    <div className="xhs-skin">
      <div className="xhs-nav" data-export-header>
        <span className="xhs-back"><ChevronLeft size={24} strokeWidth={2.2} /></span>
        <span className="xhs-author">
          {author && <Avatar profile={author} size={32} radius={16} />}
          <span>{author?.name}</span>
        </span>
        <span className="xhs-follow">关注</span>
        <span className="xhs-share"><Share size={19} /></span>
      </div>

      {/* main note = one export block */}
      <div data-export-item="__main">
        <div className="xhs-hero">
          <EditableImage
            className="xhs-hero-img"
            imageKey={content.imageKeys[0]}
            mode={mode}
            placeholderLabel="点击上传封面图"
            onUpload={async (f) => {
              const key = await imageStore.put(f)
              updateGallery({
                imageKeys: content.imageKeys.length
                  ? [key, ...content.imageKeys.slice(1)]
                  : [key],
              })
            }}
          />
          {content.imageKeys.length > 1 && (
            <div className="xhs-dots">
              {content.imageKeys.map((k, i) => (
                <i key={k} className={i === 0 ? 'on' : ''} />
              ))}
            </div>
          )}
        </div>

        <div className="xhs-content">
          {mode === 'edit' && (
            <ImageTileManager
              keys={content.imageKeys}
              mode={mode}
              onChange={(keys) => updateGallery({ imageKeys: keys })}
              label="轮播图"
            />
          )}
          <div className="xhs-title">
            <EditableText
              value={content.title ?? ''}
              placeholder="标题"
              singleLine
              onChange={(title) => updateGallery({ title })}
            />
          </div>
          <div className="xhs-caption">
            <EditableText
              value={content.caption}
              placeholder="正文内容…"
              className="inline-edit"
              onChange={(caption) => updateGallery({ caption })}
            />
            {content.tags.length > 0 && (
              <span className="xhs-tags">
                {' '}
                {content.tags.map((t) => `#${t}`).join(' ')}
              </span>
            )}
          </div>
          <div className="xhs-time">
            <EditableText
              value={content.time}
              placeholder="9小时前 河北"
              singleLine
              onChange={(time) => updateGallery({ time })}
            />
          </div>
        </div>

        <div className="xhs-sep" />
        <div className="xhs-comments-count">
          <span>共</span>
          <EditableText
            value={content.stats.comments}
            placeholder="30"
            singleLine
            className="stat-edit"
            onChange={(comments) =>
              updateGallery({ stats: { ...content.stats, comments } })
            }
          />
          <span>条评论</span>
        </div>
      </div>

      {content.comments.map((cm) => {
        const node = (
          <Comment
            comment={cm}
            profileById={profileById}
            authorId={content.authorId}
            mode={mode}
          />
        )
        return mode === 'edit' ? (
          <EditableBlock key={cm.id} id={cm.id} speakerId={cm.profileId}>
            {node}
          </EditableBlock>
        ) : (
          <div key={cm.id}>{node}</div>
        )
      })}

      <div className="xhs-composer" data-export-item="__composer">
        <div className="xhs-input">说点什么…</div>
        <span className="xhs-comp-icon"><Heart size={21} /></span>
        <span className="xhs-comp-icon"><Star size={21} /></span>
        <span className="xhs-comp-icon"><MessageCircle size={21} /></span>
      </div>
    </div>
  )
}

function Comment({
  comment,
  profileById,
  authorId,
  mode,
  isChild = false,
}: {
  comment: GalleryComment
  profileById: Map<string, Profile>
  authorId: string
  mode: 'edit' | 'export'
  isChild?: boolean
}) {
  const updateGalleryComment = useStore((s) => s.updateGalleryComment)
  const select = useStore((s) => s.select)
  const profile = profileById.get(comment.profileId)

  return (
    <div
      className={isChild ? 'xhs-child' : 'xhs-comment'}
      data-export-item={isChild ? undefined : comment.id}
      onPointerDown={
        isChild && mode === 'edit'
          ? (e) => {
              e.stopPropagation()
              select({ kind: 'item', id: comment.id })
            }
          : undefined
      }
    >
      {profile && <Avatar profile={profile} size={isChild ? 26 : 34} radius={isChild ? 13 : 17} />}
      <div className="xhs-c-body">
        <div className="xhs-c-name">
          {profile?.name}
          {comment.profileId === authorId && <span className="xhs-author-tag">作者</span>}
        </div>
        <div className="xhs-c-text">
          <EditableText
            value={comment.text}
            placeholder="评论内容"
            onChange={(text) => updateGalleryComment(comment.id, { text })}
          />
        </div>
        {comment.imageKey && (
          <EditableImage
            className="xhs-c-img"
            imageKey={comment.imageKey}
            mode={mode}
            onUpload={async (f) => {
              const key = await imageStore.put(f)
              updateGalleryComment(comment.id, { imageKey: key })
            }}
            onRemove={() => updateGalleryComment(comment.id, { imageKey: undefined })}
          />
        )}
        <div className="xhs-c-meta">
          <EditableText
            value={comment.time}
            placeholder="4小时前 广东"
            singleLine
            onChange={(time) => updateGalleryComment(comment.id, { time })}
          />
          <span className="xhs-reply-btn">回复</span>
          <span style={{ flex: 1 }} />
          <span className="xhs-c-like">
            <Heart />
            <EditableText
              value={comment.likes ?? ''}
              placeholder="40"
              singleLine
              className="stat-edit"
              onChange={(likes) => updateGalleryComment(comment.id, { likes })}
            />
          </span>
        </div>

        {comment.children?.map((ch) => (
          <Comment
            key={ch.id}
            comment={ch}
            profileById={profileById}
            authorId={authorId}
            mode={mode}
            isChild
          />
        ))}
      </div>
    </div>
  )
}
