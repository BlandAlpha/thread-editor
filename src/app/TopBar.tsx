import { useRef, useState } from 'react'
import {
  Menu,
  ChevronDown,
  Undo2,
  Redo2,
  Plus,
  Copy,
  Trash2,
  Download,
  Upload,
} from 'lucide-react'
import { useStore } from '../store/useStore'
import { THEMES, themeMeta } from '../model/themes'
import { downloadProject, parseProjectFile, readFileAsText } from '../persist/projectFile'
import { ExportDialog } from '../export/ExportDialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog'

// Top bar: project name (inline-editable), a project menu (switch/new/dup/
// delete/export/import), theme picker, undo/redo.
export function TopBar({ onMenu }: { onMenu?: () => void }) {
  const project = useStore((s) => s.activeProject())
  const doc = useStore((s) => s.doc)
  const renameProject = useStore((s) => s.renameProject)
  const newProject = useStore((s) => s.newProject)
  const duplicateProject = useStore((s) => s.duplicateProject)
  const deleteProject = useStore((s) => s.deleteProject)
  const setActiveProject = useStore((s) => s.setActiveProject)
  const switchTheme = useStore((s) => s.switchTheme)
  const importProject = useStore((s) => s.importProject)
  const undo = useStore((s) => s.undo)
  const redo = useStore((s) => s.redo)
  const canUndo = useStore((s) => s.history.past.length > 0)
  const canRedo = useStore((s) => s.history.future.length > 0)
  const fileInput = useRef<HTMLInputElement>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const onImportFile = async (file: File | undefined) => {
    if (!file) return
    try {
      importProject(parseProjectFile(await readFileAsText(file)))
    } catch (err) {
      alert(`导入失败：${err instanceof Error ? err.message : '文件无法解析'}`)
    }
  }

  if (!project) return null

  return (
    <div className="flex h-[52px] flex-shrink-0 items-center gap-1.5 border-b bg-card px-2 sm:gap-2 sm:px-3">
      {onMenu && (
        <Button variant="outline" size="icon" className="flex-shrink-0" onClick={onMenu} aria-label="菜单">
          <Menu />
        </Button>
      )}

      {/* Project name + switcher — flexes on narrow screens so the toolbar
          never overflows */}
      <div className="flex min-w-0 flex-1 items-center gap-1 sm:flex-none">
        <Input
          value={project.name}
          onChange={(e) => renameProject(project.id, e.target.value)}
          className="h-9 w-full min-w-0 border-transparent font-semibold shadow-none hover:border-input sm:w-36"
        />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="项目菜单">
              <ChevronDown />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-56">
            <DropdownMenuLabel>切换项目</DropdownMenuLabel>
            {doc.projects.map((p) => (
              <DropdownMenuItem
                key={p.id}
                onSelect={() => setActiveProject(p.id)}
                className={p.id === project.id ? 'font-semibold' : ''}
              >
                {p.name}
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => newProject(project.theme)}>
              <Plus /> 新建项目
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => duplicateProject(project.id)}>
              <Copy /> 复制当前项目
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => downloadProject(project)}>
              <Download /> 导出为 JSON
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => fileInput.current?.click()}>
              <Upload /> 导入 JSON…
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={() => setConfirmDelete(true)}
              className="text-destructive focus:text-destructive"
            >
              <Trash2 /> 删除当前项目
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Delete needs a second thought — it wipes the whole project. */}
        <Dialog open={confirmDelete} onOpenChange={setConfirmDelete}>
          <DialogContent className="max-w-sm">
            <DialogHeader>
              <DialogTitle>删除项目</DialogTitle>
              <DialogDescription>
                确定要删除「{project.name}」吗？项目内的所有消息和角色都会一并删除
                （可通过撤销恢复）。
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline">取消</Button>
              </DialogClose>
              <Button
                variant="destructive"
                onClick={() => {
                  deleteProject(project.id)
                  setConfirmDelete(false)
                }}
              >
                <Trash2 /> 删除
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            onImportFile(e.target.files?.[0])
            e.target.value = ''
          }}
        />
      </div>

      <div className="hidden flex-1 sm:block" />

      {/* Theme picker */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" className="flex-shrink-0 gap-1 px-2 sm:px-3">
            {themeMeta(project.theme).label}
            <ChevronDown className="opacity-60" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {THEMES.map((t) => (
            <DropdownMenuItem
              key={t.id}
              disabled={!t.ready}
              onSelect={() => t.ready && switchTheme(t.id)}
              className={t.id === project.theme ? 'font-semibold' : ''}
            >
              {t.label}
              {!t.ready && <span className="ml-auto text-xs text-muted-foreground">待上线</span>}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      <Button variant="outline" size="icon" className="flex-shrink-0" disabled={!canUndo} onClick={undo} aria-label="撤销">
        <Undo2 />
      </Button>
      <Button variant="outline" size="icon" className="flex-shrink-0" disabled={!canRedo} onClick={redo} aria-label="重做">
        <Redo2 />
      </Button>
      <ExportDialog />
    </div>
  )
}
