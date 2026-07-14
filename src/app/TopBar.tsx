import { useState } from 'react'
import { useStore } from '../store/useStore'
import { THEMES, themeMeta } from '../model/themes'

// Top bar: project name (inline-editable), a project menu (switch/new/dup/
// delete), theme picker, undo/redo. Export is wired in a later milestone.
export function TopBar({ onMenu }: { onMenu?: () => void }) {
  const project = useStore((s) => s.activeProject())
  const doc = useStore((s) => s.doc)
  const renameProject = useStore((s) => s.renameProject)
  const newProject = useStore((s) => s.newProject)
  const duplicateProject = useStore((s) => s.duplicateProject)
  const deleteProject = useStore((s) => s.deleteProject)
  const setActiveProject = useStore((s) => s.setActiveProject)
  const switchTheme = useStore((s) => s.switchTheme)
  const undo = useStore((s) => s.undo)
  const redo = useStore((s) => s.redo)
  const canUndo = useStore((s) => s.history.past.length > 0)
  const canRedo = useStore((s) => s.history.future.length > 0)

  const [projMenu, setProjMenu] = useState(false)
  const [themeMenu, setThemeMenu] = useState(false)
  if (!project) return null

  return (
    <div style={bar}>
      {onMenu && (
        <button style={iconBtn} onClick={onMenu} title="菜单">
          ☰
        </button>
      )}

      {/* Project name + switcher */}
      <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 4 }}>
        <input
          value={project.name}
          onChange={(e) => renameProject(project.id, e.target.value)}
          style={nameInput}
        />
        <button style={caretBtn} onClick={() => setProjMenu((v) => !v)} title="项目">
          ▾
        </button>
        {projMenu && (
          <div style={menu} onMouseLeave={() => setProjMenu(false)}>
            <div style={menuLabel}>切换项目</div>
            {doc.projects.map((p) => (
              <button
                key={p.id}
                style={{
                  ...menuItem,
                  fontWeight: p.id === project.id ? 700 : 400,
                }}
                onClick={() => {
                  setActiveProject(p.id)
                  setProjMenu(false)
                }}
              >
                {p.name}
              </button>
            ))}
            <div style={divider} />
            <button style={menuItem} onClick={() => { newProject(project.theme); setProjMenu(false) }}>
              ＋ 新建项目
            </button>
            <button style={menuItem} onClick={() => { duplicateProject(project.id); setProjMenu(false) }}>
              复制当前项目
            </button>
            <button
              style={{ ...menuItem, color: '#b42318' }}
              onClick={() => { deleteProject(project.id); setProjMenu(false) }}
            >
              删除当前项目
            </button>
          </div>
        )}
      </div>

      <div style={{ flex: 1 }} />

      {/* Theme picker */}
      <div style={{ position: 'relative' }}>
        <button style={pill} onClick={() => setThemeMenu((v) => !v)}>
          {themeMeta(project.theme).label} ▾
        </button>
        {themeMenu && (
          <div style={{ ...menu, right: 0, left: 'auto' }} onMouseLeave={() => setThemeMenu(false)}>
            {THEMES.map((t) => (
              <button
                key={t.id}
                disabled={!t.ready}
                style={{
                  ...menuItem,
                  fontWeight: t.id === project.theme ? 700 : 400,
                  color: t.ready ? '#1f2328' : '#b0b0b0',
                  cursor: t.ready ? 'pointer' : 'not-allowed',
                }}
                onClick={() => {
                  if (!t.ready) return
                  switchTheme(t.id)
                  setThemeMenu(false)
                }}
              >
                {t.label}
                {!t.ready && ' · 待上线'}
              </button>
            ))}
          </div>
        )}
      </div>

      <button style={iconBtn} disabled={!canUndo} onClick={undo} title="撤销">
        ↶
      </button>
      <button style={iconBtn} disabled={!canRedo} onClick={redo} title="重做">
        ↷
      </button>
    </div>
  )
}

const bar: React.CSSProperties = {
  height: 52,
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  padding: '0 12px',
  background: '#fff',
  borderBottom: '1px solid #e1e4e8',
  flexShrink: 0,
}
const nameInput: React.CSSProperties = {
  border: 'none',
  fontSize: 15,
  fontWeight: 600,
  padding: '4px 6px',
  borderRadius: 6,
  width: 140,
  color: '#1f2328',
}
const iconBtn: React.CSSProperties = {
  width: 34,
  height: 34,
  borderRadius: 8,
  border: '1px solid #e1e4e8',
  background: '#fff',
  fontSize: 16,
  cursor: 'pointer',
}
const caretBtn: React.CSSProperties = {
  border: 'none',
  background: 'transparent',
  cursor: 'pointer',
  fontSize: 12,
  color: '#656d76',
}
const pill: React.CSSProperties = {
  height: 34,
  padding: '0 12px',
  borderRadius: 8,
  border: '1px solid #e1e4e8',
  background: '#fff',
  fontSize: 13,
  cursor: 'pointer',
}
const menu: React.CSSProperties = {
  position: 'absolute',
  top: 40,
  left: 0,
  minWidth: 180,
  background: '#fff',
  borderRadius: 10,
  boxShadow: '0 8px 28px rgba(0,0,0,.16)',
  border: '1px solid #eee',
  padding: 4,
  zIndex: 50,
}
const menuItem: React.CSSProperties = {
  display: 'block',
  width: '100%',
  textAlign: 'left',
  padding: '8px 12px',
  border: 'none',
  background: 'transparent',
  fontSize: 13.5,
  borderRadius: 6,
  cursor: 'pointer',
  color: '#1f2328',
}
const menuLabel: React.CSSProperties = {
  fontSize: 11,
  color: '#9aa0a6',
  padding: '6px 12px 2px',
}
const divider: React.CSSProperties = {
  height: 1,
  background: '#eee',
  margin: '4px 0',
}
