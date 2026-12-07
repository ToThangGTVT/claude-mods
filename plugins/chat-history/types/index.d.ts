export type SessionRow = {
  id: string
  title: string
  mtimeMs: number
}

declare module 'claude-code' {
  interface PluginState {
    'chat-history': { sessions: Shaped<SessionRow[]> }
  }
}
