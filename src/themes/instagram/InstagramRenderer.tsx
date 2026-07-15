import './skin.css'
import { Heart, MessageCircle, Send, Bookmark, ChevronLeft, MoreHorizontal } from 'lucide-react'
import type { GalleryComment, GalleryContent, Profile } from '../../model/types'
import type { RendererProps } from '../wechat/WechatRenderer'
import { useStore } from '../../store/useStore'
import { EditableText } from '../../editor/EditableText'
import { EditableImage, ImageTileManager } from '../../editor/ImageTiles'
import { EditableBlock } from '../../editor/blocks'
import { imageStore } from '../../store/imageStore'
import { Avatar } from '../shared/Avatar'

// Instagram post: username header, full-width photo, heart/comment/send +
// bookmark actions, bold likes count, caption ("username caption…"),
// "查看全部 n 条评论", flat comment list, uppercase gray time.
export function InstagramRenderer({ project, mode = 'edit' }: RendererProps) {
  const content = project.content as GalleryContent
  const cfg = project.themeConfig
  const updateGallery = useStore((s) => s.updateGallery)
  const profileById = new Map(project.profiles.map((p) => [p.id, p]))
  const author = profileById.get(content.authorId)

  return (
    <div className={`ig-skin${cfg.dark ? ' dark' : ''}`}>
      <div className="ig-nav" data-export-header>
        <span style={{ display: 'flex', alignItems: 'center' }}>
          <ChevronLeft size={22} strokeWidth={2.2} />
        </span>
        <span>帖子</span>
      </div>

      {/* main post = one export block */}
      <div data-export-item="__main">
        <div className="ig-head">
          {author && <Avatar profile={author} size={32} radius={16} />}
          <span className="ig-username">{author?.name}</span>
          <span className="ig-dots"><MoreHorizontal size={18} /></span>
        </div>

        <EditableImage
          className="ig-photo"
          imageKey={content.imageKeys[0]}
          mode={mode}
          placeholderLabel="点击上传图片"
          onUpload={async (f) => {
            const key = await imageStore.put(f)
            updateGallery({
              imageKeys: content.imageKeys.length
                ? [key, ...content.imageKeys.slice(1)]
                : [key],
            })
          }}
        />

        <div className="ig-actions">
          <Heart />
          <MessageCircle />
          <Send />
          <span className="ig-save">
            <Bookmark />
          </span>
        </div>

        <div className="ig-section">
          {mode === 'edit' && (
            <ImageTileManager
              keys={content.imageKeys}
              mode={mode}
              onChange={(keys) => updateGallery({ imageKeys: keys })}
            />
          )}
          <div className="ig-likes">
            <EditableText
              value={content.stats.likes}
              placeholder="1,024"
              singleLine
              className="stat-edit"
              onChange={(likes) => updateGallery({ stats: { ...content.stats, likes } })}
            />
            <span>次赞</span>
          </div>
          <div className="ig-caption">
            <span className="ig-username">{author?.name}</span>
            <EditableText
              value={content.caption}
              placeholder="添加说明…"
              className="inline-edit"
              onChange={(caption) => updateGallery({ caption })}
            />
            {content.tags.length > 0 && (
              <span style={{ color: '#00376b' }}>
                {' '}
                {content.tags.map((t) => `#${t}`).join(' ')}
              </span>
            )}
          </div>
          <div className="ig-viewall">
            <span>查看全部</span>
            <EditableText
              value={content.stats.comments}
              placeholder="88"
              singleLine
              className="stat-edit"
              onChange={(comments) => updateGallery({ stats: { ...content.stats, comments } })}
            />
            <span>条评论</span>
          </div>
        </div>
      </div>

      <div className="ig-section">
        {content.comments.map((cm) => {
          const node = <Comment comment={cm} profileById={profileById} />
          return mode === 'edit' ? (
            <EditableBlock key={cm.id} id={cm.id} speakerId={cm.profileId}>
              {node}
            </EditableBlock>
          ) : (
            <div key={cm.id}>{node}</div>
          )
        })}

        <div className="ig-time" data-export-item="__time">
          <EditableText
            value={content.time}
            placeholder="3 小时前"
            singleLine
            onChange={(time) => updateGallery({ time })}
          />
        </div>
      </div>
    </div>
  )
}

function Comment({
  comment,
  profileById,
}: {
  comment: GalleryComment
  profileById: Map<string, Profile>
}) {
  const updateGalleryComment = useStore((s) => s.updateGalleryComment)
  const profile = profileById.get(comment.profileId)

  return (
    <div className="ig-comment" data-export-item={comment.id}>
      <div className="ig-c-body">
        <span className="ig-username" style={{ fontWeight: 600, marginRight: 6 }}>
          {profile?.name}
        </span>
        <EditableText
          value={comment.text}
          placeholder="评论内容"
          className="inline-edit"
          onChange={(text) => updateGalleryComment(comment.id, { text })}
        />
      </div>
      <span className="ig-heart">
        <Heart />
      </span>
    </div>
  )
}
