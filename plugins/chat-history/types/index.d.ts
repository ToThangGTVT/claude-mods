export type SessionRow = {
  id: string
  title: string
  mtimeMs: number
}

export type ProjectRow = {
  /** The folder's name under the config dir's `projects/`. */
  dir: string
  /** The project's working directory, read from a transcript; absent if none says. */
  cwd?: string
  name: string
  mtimeMs: number
}

export type DiffFile = {
  path: string
  /** git's status letter: M, A, D, T, U, or ? for a file git does not track. */
  status: string
  /** Lines added and removed; null for a binary file. */
  added: number | null
  removed: number | null
}

export type DiffView = {
  /** The folder the diff was taken in. */
  cwd: string
  isRepo: boolean
  files: DiffFile[]
}

export type Patch = {
  path: string
  lines: string[]
  /** Lines left out past the cap. */
  more: number
}

declare module 'claude-code' {
  interface PluginState {
    'chat-history': {
      sessions: Shaped<SessionRow[]>
      projects: Shaped<ProjectRow[]>
      /** The `dir` of the project the sidebar shows; '' for the session's own. */
      viewed: string
      /** Whether the person closed the pane; it stays closed until /history-tab. */
      hidden: boolean
      /** The tab shown: past sessions, or the project's uncommitted changes. */
      tab: 'history' | 'diff'
      diff: Shaped<DiffView | null>
      /** The changed file shown open under its row, with its hunks; null for none. */
      patch: Shaped<Patch | null>
    }
  }
}
