import { useEffect, useState } from 'react'
import { ImageDown, Download, Loader2 } from 'lucide-react'
import { useStore } from '../store/useStore'
import {
  generatePages,
  downloadPage,
  revokePages,
  type ExportOptions,
  type ExportPage,
} from './exporter'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'

type PageMethod = 'height' | 'count'
const RATIOS: { label: string; value: number }[] = [
  { label: '9 : 16', value: 16 / 9 },
  { label: '9 : 19.5（全面屏）', value: 19.5 / 9 },
  { label: '9 : 21', value: 21 / 9 },
]

export function ExportDialog() {
  const project = useStore((s) => s.activeProject())
  const selection = useStore((s) => s.selection)
  const selectedId = selection.kind === 'item' ? selection.id : null

  const [open, setOpen] = useState(false)
  const [mode, setMode] = useState<'long' | 'paged'>('paged')
  const [method, setMethod] = useState<PageMethod>('height')
  const [ratio, setRatio] = useState(16 / 9)
  const [perPage, setPerPage] = useState(6)
  const [scale, setScale] = useState(2)
  const [rounded, setRounded] = useState(false)
  const [onlySelected, setOnlySelected] = useState(false)
  const [busy, setBusy] = useState(false)
  const [pages, setPages] = useState<ExportPage[]>([])

  // Free object URLs when the dialog closes or a new run replaces them.
  useEffect(() => {
    return () => {
      revokePages(pages)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (!project) return null

  const run = async () => {
    setBusy(true)
    revokePages(pages)
    setPages([])
    try {
      const opts: ExportOptions = {
        mode,
        rounded,
        scale,
        ratio,
        perPage: mode === 'paged' && method === 'count' ? perPage : null,
        onlyIds: onlySelected && selectedId ? [selectedId] : null,
      }
      const result = await generatePages(project, opts)
      setPages(result)
    } catch (err) {
      alert(`生成失败：${err instanceof Error ? err.message : String(err)}`)
    } finally {
      setBusy(false)
    }
  }

  const baseName = project.name || 'screenshot'
  const downloadAll = () => pages.forEach((p) => downloadPage(p, baseName, pages.length))

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v)
        if (!v) {
          revokePages(pages)
          setPages([])
        }
      }}
    >
      <DialogTrigger asChild>
        <Button size="sm" className="flex-shrink-0 gap-1.5" aria-label="生成截图">
          <ImageDown />
          <span className="hidden sm:inline">生成截图</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>生成截图</DialogTitle>
          <DialogDescription>
            导出为长截图，或按帖子/消息分页（不会把一条消息切成两半）。
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-5 sm:grid-cols-2">
          {/* Left: options */}
          <div className="flex flex-col gap-4">
            <Segment
              label="输出方式"
              value={mode}
              onChange={(v) => setMode(v as 'long' | 'paged')}
              options={[
                { value: 'paged', label: '分页截图' },
                { value: 'long', label: '完整长图' },
              ]}
            />

            {mode === 'paged' && (
              <>
                <Segment
                  label="分页依据"
                  value={method}
                  onChange={(v) => setMethod(v as PageMethod)}
                  options={[
                    { value: 'height', label: '按屏幕高度' },
                    { value: 'count', label: '按消息条数' },
                  ]}
                />
                {method === 'height' ? (
                  <div className="flex flex-col gap-1.5">
                    <span className="text-xs text-muted-foreground">每页宽高比</span>
                    <div className="flex flex-wrap gap-1.5">
                      {RATIOS.map((r) => (
                        <Chip key={r.label} active={ratio === r.value} onClick={() => setRatio(r.value)}>
                          {r.label}
                        </Chip>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="perPage" className="text-foreground">
                      每页消息数
                    </Label>
                    <Input
                      id="perPage"
                      type="number"
                      min={1}
                      value={perPage}
                      onChange={(e) => setPerPage(Math.max(1, Number(e.target.value)))}
                      className="w-28"
                    />
                  </div>
                )}
              </>
            )}

            <Segment
              label="清晰度"
              value={String(scale)}
              onChange={(v) => setScale(Number(v))}
              options={[
                { value: '2', label: '2x' },
                { value: '3', label: '3x' },
              ]}
            />

            <div className="flex items-center gap-2">
              <Switch id="rounded" checked={rounded} onCheckedChange={setRounded} />
              <Label htmlFor="rounded" className="text-foreground">
                圆角外框
              </Label>
            </div>

            {selectedId && (
              <div className="flex items-center gap-2">
                <Switch id="onlySel" checked={onlySelected} onCheckedChange={setOnlySelected} />
                <Label htmlFor="onlySel" className="text-foreground">
                  仅导出当前选中的消息
                </Label>
              </div>
            )}

            <Button onClick={run} disabled={busy} className="mt-1 w-full">
              {busy ? <Loader2 className="animate-spin" /> : <ImageDown />}
              {busy ? '生成中…' : '生成'}
            </Button>
          </div>

          {/* Right: preview */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">
                预览{pages.length ? `（${pages.length} 张）` : ''}
              </span>
              {pages.length > 0 && (
                <Button size="sm" variant="outline" onClick={downloadAll} className="gap-1.5">
                  <Download /> 下载全部
                </Button>
              )}
            </div>
            <div className="grid max-h-[52vh] grid-cols-2 gap-3 overflow-y-auto rounded-lg bg-muted/50 p-3">
              {pages.length === 0 && (
                <div className="col-span-2 py-10 text-center text-sm text-muted-foreground">
                  {busy ? '正在渲染…' : '点击「生成」预览截图'}
                </div>
              )}
              {pages.map((p) => (
                <div key={p.index} className="flex flex-col gap-1.5">
                  <img
                    src={p.url}
                    alt={`第 ${p.index + 1} 页`}
                    className="w-full rounded-md border bg-white shadow-sm"
                  />
                  <Button
                    size="sm"
                    variant="ghost"
                    className="gap-1.5"
                    onClick={() => downloadPage(p, baseName, pages.length)}
                  >
                    <Download /> 第 {p.index + 1} 张
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function Segment<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string
  value: T
  onChange: (v: T) => void
  options: { value: T; label: string }[]
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs text-muted-foreground">{label}</span>
      <div className="inline-flex rounded-lg border bg-muted/50 p-0.5">
        {options.map((o) => (
          <button
            key={o.value}
            onClick={() => onChange(o.value)}
            className={`flex-1 rounded-md px-3 py-1.5 text-sm transition-colors ${
              value === o.value ? 'bg-background font-medium shadow-sm' : 'text-muted-foreground'
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  )
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      onClick={onClick}
      className={`rounded-full border px-3 py-1 text-xs transition-colors ${
        active ? 'border-primary bg-primary/10 font-medium text-primary' : 'text-muted-foreground'
      }`}
    >
      {children}
    </button>
  )
}
