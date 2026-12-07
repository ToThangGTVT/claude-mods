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

declare module 'claude-code' {
  interface PluginState {
    'chat-history': {
      sessions: Shaped<SessionRow[]>
      projects: Shaped<ProjectRow[]>
      /** The `dir` of the project the sidebar shows; '' for the session's own. */
      viewed: string
      /** Whether the person closed the pane; it stays closed until /history-tab. */
      hidden: boolean
    }
  }
}
