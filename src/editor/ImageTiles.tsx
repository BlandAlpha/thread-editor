import { useSyncExternalStore } from 'react'
import { ImagePlus, X } from 'lucide-react'
import { imageStore } from '../store/imageStore'
import { cn } from '@/lib/utils'

// Shared image editing primitives. Images live in the session-only imageStore;
// the model stores keys. In export mode these render plain images/placeholders.

function useImageUrl(key: string | undefined) {
  return useSyncExternalStore(imageStore.subscribe, () => imageStore.get(key))
}

/** One image slot: shows the image, or a gray placeholder. In edit mode,
 *  clicking uploads/replaces; a corner × removes (when onRemove given). */
export function EditableImage({
  imageKey,
  mode,
  onUpload,
  onRemove,
  className,
  placeholderLabel = '图片',
}: {
  imageKey?: string
  mode: 'edit' | 'export'
  onUpload?: (file: File) => void
  onRemove?: () => void
  className?: string
  placeholderLabel?: string
}) {
  const url = useImageUrl(imageKey)

  const body = url ? (
    <img src={url} alt="" className="block h-auto w-full" />
  ) : (
    <div
      className="flex items-center justify-center bg-neutral-300 text-sm text-white"
      style={{ minWidth: 130, minHeight: 160 }}
    >
      {placeholderLabel}
    </div>
  )

  if (mode === 'export' || !onUpload) {
    return <div className={cn('overflow-hidden', className)}>{body}</div>
  }

  return (
    <div className={cn('group/img relative overflow-hidden', className)}>
      <label className="block h-full w-full cursor-pointer" title="点击上传图片">
        {body}
        <input
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) onUpload(f)
            e.target.value = ''
          }}
        />
      </label>
      {onRemove && (
        <button
          onClick={(e) => {
            e.stopPropagation()
            onRemove()
          }}
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/55 text-white opacity-0 transition-opacity group-hover/img:opacity-100"
          title="移除图片"
        >
          <X className="size-3" />
        </button>
      )}
    </div>
  )
}

/** Manager row for a list of image keys (edit mode only): existing images as
 *  small tiles with ×, plus a dashed add tile. Renders nothing in export. */
export function ImageTileManager({
  keys,
  onChange,
  mode,
  label = '图片',
}: {
  keys: string[]
  onChange: (keys: string[]) => void
  mode: 'edit' | 'export'
  label?: string
}) {
  if (mode === 'export') return null

  const add = async (files: FileList | null) => {
    if (!files?.length) return
    const newKeys: string[] = []
    for (const f of Array.from(files)) newKeys.push(await imageStore.put(f))
    onChange([...keys, ...newKeys])
  }

  return (
    <div
      className="mt-1.5 flex flex-wrap items-center gap-1.5"
      onPointerDown={(e) => e.stopPropagation()}
    >
      {keys.map((k, i) => (
        <Tile key={k} imageKey={k} onRemove={() => onChange(keys.filter((_, j) => j !== i))} />
      ))}
      <label
        className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-md border border-dashed border-neutral-400/70 text-neutral-400 transition-colors hover:border-primary hover:text-primary"
        title={`添加${label}`}
      >
        <ImagePlus className="size-4" />
        <input type="file" accept="image/*" multiple hidden onChange={(e) => add(e.target.files)} />
      </label>
    </div>
  )
}

function Tile({ imageKey, onRemove }: { imageKey: string; onRemove: () => void }) {
  const url = useImageUrl(imageKey)
  return (
    <div className="relative h-10 w-10 overflow-hidden rounded-md border bg-neutral-200">
      {url && <img src={url} alt="" className="h-full w-full object-cover" />}
      <button
        onClick={onRemove}
        className="absolute right-0 top-0 flex h-4 w-4 items-center justify-center rounded-bl bg-black/55 text-white"
        title="移除"
      >
        <X className="size-2.5" />
      </button>
    </div>
  )
}
