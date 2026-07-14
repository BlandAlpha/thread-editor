import { create } from 'zustand'
import type {
  ChatContent,
  ChatItem,
  ChatMsgBody,
  Profile,
  Project,
  ProjectContent,
  StoreDoc,
  ThemeConfig,
  ThemeId,
} from '../model/types'
import { SCHEMA_VERSION } from '../model/types'
import {
  emptyContentFor,
  makeProfile,
  makeProject,
  pickAvatarColor,
} from '../model/factory'
import { uid } from '../model/factory'
import { categoryOf } from '../model/themes'
import { loadDoc, saveDoc } from './persist'

export type Selection =
  | { kind: 'none' }
  | { kind: 'item'; id: string }
  | { kind: 'profile'; id: string }

interface HistoryState {
  past: StoreDoc[]
  future: StoreDoc[]
}

interface StoreState {
  doc: StoreDoc
  selection: Selection
  history: HistoryState

  // ----- derived helpers -----
  activeProject(): Project | null

  // ----- selection -----
  select(sel: Selection): void

  // ----- project lifecycle -----
  newProject(theme?: ThemeId): void
  duplicateProject(id: string): void
  deleteProject(id: string): void
  renameProject(id: string, name: string): void
  setActiveProject(id: string): void
  switchTheme(theme: ThemeId): void

  // ----- theme config -----
  updateThemeConfig(patch: Partial<ThemeConfig>): void

  // ----- profiles -----
  addProfile(name?: string): string
  updateProfile(id: string, patch: Partial<Profile>): void
  setMe(id: string): void
  deleteProfile(id: string): void

  // ----- chat content -----
  addChatMessage(profileId: string, body: ChatMsgBody): void
  insertChatItem(item: ChatItem, afterId: string | null): void
  updateChatItem(id: string, mutate: (item: ChatItem) => ChatItem): void
  deleteItem(id: string): void
  moveItem(id: string, dir: -1 | 1): void
  reorderItemTo(fromId: string, toId: string, place: 'before' | 'after'): void
  setChatItemSpeaker(id: string, profileId: string): void
  setGroup(isGroup: boolean): void

  // ----- history -----
  undo(): void
  redo(): void

  // ----- persistence (import/replace) -----
  replaceDoc(doc: StoreDoc): void
  importProject(project: Project): void
}

function seedDoc(): StoreDoc {
  const existing = loadDoc()
  if (existing && existing.projects.length) return existing
  const p = makeProject('wechat')
  return { version: SCHEMA_VERSION, activeProjectId: p.id, projects: [p] }
}

const HISTORY_LIMIT = 100

export const useStore = create<StoreState>((set, get) => {
  // Commit a new doc, pushing the previous one onto the undo stack. `touch`
  // stamps updatedAt on the active project so the project list re-sorts.
  function commit(
    producer: (doc: StoreDoc) => StoreDoc,
    opts: { history?: boolean; touch?: boolean } = {},
  ) {
    const { history = true, touch = true } = opts
    set((state) => {
      const prev = state.doc
      let next = producer(prev)
      if (touch && next.activeProjectId) {
        next = {
          ...next,
          projects: next.projects.map((p) =>
            p.id === next.activeProjectId ? { ...p, updatedAt: Date.now() } : p,
          ),
        }
      }
      const nextHistory: HistoryState = history
        ? {
            past: [...state.history.past, prev].slice(-HISTORY_LIMIT),
            future: [],
          }
        : state.history
      saveDoc(next)
      return { doc: next, history: nextHistory }
    })
  }

  // Replace just the active project's content, the common case for editing.
  function editProject(mutate: (p: Project) => Project) {
    commit((doc) => ({
      ...doc,
      projects: doc.projects.map((p) =>
        p.id === doc.activeProjectId ? mutate(p) : p,
      ),
    }))
  }

  function editChat(mutate: (c: ChatContent) => ChatContent) {
    editProject((p) => {
      if (p.content.kind !== 'chat') return p
      return { ...p, content: mutate(p.content) }
    })
  }

  return {
    doc: seedDoc(),
    selection: { kind: 'none' },
    history: { past: [], future: [] },

    activeProject() {
      const { doc } = get()
      return doc.projects.find((p) => p.id === doc.activeProjectId) ?? null
    },

    select(sel) {
      set({ selection: sel })
    },

    newProject(theme = 'wechat') {
      const p = makeProject(theme)
      commit((doc) => ({
        ...doc,
        activeProjectId: p.id,
        projects: [...doc.projects, p],
      }))
      set({ selection: { kind: 'none' } })
    },

    duplicateProject(id) {
      commit((doc) => {
        const src = doc.projects.find((p) => p.id === id)
        if (!src) return doc
        const copy: Project = {
          ...structuredClone(src),
          id: uid('proj'),
          name: `${src.name} 副本`,
          updatedAt: Date.now(),
        }
        return {
          ...doc,
          activeProjectId: copy.id,
          projects: [...doc.projects, copy],
        }
      })
    },

    deleteProject(id) {
      commit((doc) => {
        const projects = doc.projects.filter((p) => p.id !== id)
        const activeProjectId =
          doc.activeProjectId === id
            ? (projects[0]?.id ?? null)
            : doc.activeProjectId
        // Never leave the app with zero projects.
        if (!projects.length) {
          const p = makeProject('wechat')
          return { ...doc, activeProjectId: p.id, projects: [p] }
        }
        return { ...doc, activeProjectId, projects }
      })
      set({ selection: { kind: 'none' } })
    },

    renameProject(id, name) {
      commit((doc) => ({
        ...doc,
        projects: doc.projects.map((p) => (p.id === id ? { ...p, name } : p)),
      }))
    },

    setActiveProject(id) {
      commit((doc) => ({ ...doc, activeProjectId: id }), { touch: false })
      set({ selection: { kind: 'none' } })
    },

    switchTheme(theme) {
      editProject((p) => {
        if (p.theme === theme) return p
        const sameCategory = categoryOf(p.theme) === categoryOf(theme)
        // Same category → keep content; cross-category → reset to defaults.
        const content: ProjectContent = sameCategory
          ? p.content
          : emptyContentFor(theme, p.profiles)
        return { ...p, theme, content }
      })
    },

    updateThemeConfig(patch) {
      editProject((p) => ({
        ...p,
        themeConfig: { ...p.themeConfig, ...patch },
      }))
    },

    addProfile(name) {
      const id = uid('p')
      editProject((p) => {
        const prof = makeProfile(
          name ?? `角色${p.profiles.length + 1}`,
          p.profiles.length,
          false,
        )
        prof.id = id
        return { ...p, profiles: [...p.profiles, prof] }
      })
      return id
    },

    updateProfile(id, patch) {
      editProject((p) => ({
        ...p,
        profiles: p.profiles.map((pr) =>
          pr.id === id ? { ...pr, ...patch } : pr,
        ),
      }))
    },

    setMe(id) {
      // Exactly one "me" in chat themes.
      editProject((p) => ({
        ...p,
        profiles: p.profiles.map((pr) => ({ ...pr, isMe: pr.id === id })),
      }))
    },

    deleteProfile(id) {
      editProject((p) => {
        if (p.profiles.length <= 1) return p
        const profiles = p.profiles.filter((pr) => pr.id !== id)
        // Reassign that profile's chat messages to the first remaining profile.
        let content = p.content
        if (content.kind === 'chat') {
          const fallback = profiles[0].id
          content = {
            ...content,
            items: content.items.map((it) =>
              it.type === 'message' && it.profileId === id
                ? { ...it, profileId: fallback }
                : it,
            ),
          }
        }
        // Ensure a "me" still exists.
        if (!profiles.some((pr) => pr.isMe)) profiles[0] = { ...profiles[0], isMe: true }
        return { ...p, profiles, content }
      })
    },

    addChatMessage(profileId, body) {
      editChat((c) => ({
        ...c,
        items: [
          ...c.items,
          { type: 'message', id: uid('m'), profileId, body },
        ],
      }))
    },

    insertChatItem(item, afterId) {
      editChat((c) => {
        if (afterId === null) return { ...c, items: [item, ...c.items] }
        const idx = c.items.findIndex((it) => it.id === afterId)
        const items = [...c.items]
        items.splice(idx + 1, 0, item)
        return { ...c, items }
      })
    },

    updateChatItem(id, mutate) {
      editChat((c) => ({
        ...c,
        items: c.items.map((it) => (it.id === id ? mutate(it) : it)),
      }))
    },

    deleteItem(id) {
      editChat((c) => ({
        ...c,
        items: c.items.filter((it) => it.id !== id),
      }))
      const sel = get().selection
      if (sel.kind === 'item' && sel.id === id) set({ selection: { kind: 'none' } })
    },

    moveItem(id, dir) {
      editChat((c) => {
        const idx = c.items.findIndex((it) => it.id === id)
        const to = idx + dir
        if (idx < 0 || to < 0 || to >= c.items.length) return c
        const items = [...c.items]
        ;[items[idx], items[to]] = [items[to], items[idx]]
        return { ...c, items }
      })
    },

    reorderItemTo(fromId, toId, place) {
      if (fromId === toId) return
      editChat((c) => {
        const moved = c.items.find((it) => it.id === fromId)
        if (!moved) return c
        const items = c.items.filter((it) => it.id !== fromId)
        const idx = items.findIndex((it) => it.id === toId)
        if (idx < 0) return c
        items.splice(place === 'before' ? idx : idx + 1, 0, moved)
        return { ...c, items }
      })
    },

    setChatItemSpeaker(id, profileId) {
      editChat((c) => ({
        ...c,
        items: c.items.map((it) =>
          it.type === 'message' && it.id === id ? { ...it, profileId } : it,
        ),
      }))
    },

    setGroup(isGroup) {
      editChat((c) => ({ ...c, isGroup }))
    },

    undo() {
      set((state) => {
        const prev = state.history.past.at(-1)
        if (!prev) return state
        saveDoc(prev)
        return {
          doc: prev,
          history: {
            past: state.history.past.slice(0, -1),
            future: [state.doc, ...state.history.future],
          },
          selection: { kind: 'none' },
        }
      })
    },

    redo() {
      set((state) => {
        const next = state.history.future[0]
        if (!next) return state
        saveDoc(next)
        return {
          doc: next,
          history: {
            past: [...state.history.past, state.doc],
            future: state.history.future.slice(1),
          },
          selection: { kind: 'none' },
        }
      })
    },

    replaceDoc(doc) {
      commit(() => doc, { touch: false })
      set({ selection: { kind: 'none' } })
    },

    importProject(project) {
      commit((doc) => ({
        ...doc,
        activeProjectId: project.id,
        projects: [...doc.projects, project],
      }))
      set({ selection: { kind: 'none' } })
    },
  }
})

// Re-export for convenience where only the colour helper is needed.
export { pickAvatarColor }
