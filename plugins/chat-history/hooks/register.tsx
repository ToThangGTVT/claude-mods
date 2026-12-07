import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { SessionRow } from '../types'

const PANE = 'chat-history'
const TITLE = 'Lịch sử chat'
// Dock width in terminal columns: about half the default share (the engine's floor is 24).
const COLUMNS = 36
const MAX_SESSIONS = 60
const HEAD_BYTES = 96 * 1024
const TAIL_BYTES = 64 * 1024

const sessions = atom({ plugin: 'chat-history', key: 'sessions' } as const, [], {
  shape: 'sessions-1',
})

// Parsed rows by file, kept while the file's mtime stays the same.
const cache = new Map<string, { mtimeMs: number; row: SessionRow | null }>()

type Line = {
  type?: string
  isMeta?: boolean
  aiTitle?: string
  customTitle?: string
  summary?: string
  message?: { content?: unknown }
}

const parseLines = (text: string, dropFirst: boolean): Line[] => {
  const lines = text.split('\n')
  lines.pop() // the last line may be cut
  if (dropFirst) lines.shift()
  const out: Line[] = []
  for (const raw of lines) {
    if (raw.length === 0) continue
    try {
      out.push(JSON.parse(raw) as Line)
    } catch {
      // a cut or unknown line
    }
  }
  return out
}

const promptText = (content: unknown): string | undefined => {
  const pick = (text: string) => {
    const clean = text.trim()
    if (clean.length === 0 || clean.startsWith('<')) return undefined
    return clean.replace(/\s+/g, ' ')
  }
  if (typeof content === 'string') return pick(content)
  if (Array.isArray(content)) {
    for (const block of content) {
      if (block && typeof block === 'object' && (block as { type?: string }).type === 'text') {
        const text = pick(String((block as { text?: unknown }).text ?? ''))
        if (text !== undefined) return text
      }
    }
  }
  return undefined
}

const ago = (ms: number): string => {
  const min = Math.floor((Date.now() - ms) / 60000)
  if (min < 1) return 'vừa xong'
  if (min < 60) return `${min} phút`
  const hours = Math.floor(min / 60)
  if (hours < 24) return `${hours} giờ`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days} ngày`
  const d = new Date(ms)
  return `${d.getDate()}/${d.getMonth() + 1}`
}

const cut = (text: string, width: number): string =>
  text.length <= width ? text : `${text.slice(0, Math.max(1, width - 1))}…`

async function refresh($: EngineInterface): Promise<void> {
  const { transcriptPath } = await $.session.info()
  if (!transcriptPath) return
  const dir = transcriptPath.slice(0, transcriptPath.lastIndexOf('/'))
  const files = (await $.fs.list(dir))
    .filter(f => f.kind === 'file' && f.name.endsWith('.jsonl'))
    .sort((a, b) => b.mtimeMs - a.mtimeMs)
    .slice(0, MAX_SESSIONS)

  const rows: SessionRow[] = []
  for (const file of files) {
    const held = cache.get(file.name)
    if (held !== undefined && held.mtimeMs === file.mtimeMs) {
      if (held.row) rows.push(held.row)
      continue
    }
    const path = `${dir}/${file.name}`
    let row: SessionRow | null = null
    try {
      const head = parseLines(await $.fs.read(path, { length: HEAD_BYTES }), false)
      const tail =
        file.size > HEAD_BYTES
          ? parseLines(
              await $.fs.read(path, { offset: file.size - TAIL_BYTES, length: TAIL_BYTES }),
              true,
            )
          : []
      let prompt: string | undefined
      let title: string | undefined
      let custom: string | undefined
      for (const line of [...head, ...tail]) {
        if (line.type === 'custom-title' && line.customTitle) custom = line.customTitle
        if (line.type === 'ai-title' && line.aiTitle) title = line.aiTitle
        if (line.type === 'summary' && line.summary && title === undefined) title = line.summary
        if (prompt === undefined && line.type === 'user' && !line.isMeta) {
          prompt = promptText(line.message?.content)
        }
      }
      const name = custom ?? title ?? prompt
      if (name !== undefined) {
        row = { id: file.name.slice(0, -'.jsonl'.length), title: name, mtimeMs: file.mtimeMs }
      }
    } catch {
      row = null
    }
    cache.set(file.name, { mtimeMs: file.mtimeMs, row })
    if (row) rows.push(row)
  }
  await update($, sessions, () => rows)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'history',
      description: 'Mở sidebar lịch sử chat của dự án này',
    })
    void $.ui.open({ id: PANE, title: TITLE, columns: COLUMNS })
    void refresh($).catch(() => undefined)
    return next(e)
  })

  on('command.run', { command: 'history' }, async $ => {
    await refresh($).catch(() => undefined)
    await $.ui.open({ id: PANE, title: TITLE, columns: COLUMNS })
    return { text: 'Đã mở sidebar lịch sử chat.' }
  })

  on('turn.complete', async ($, e, next) => {
    const done = await next(e)
    if (e.agentId === undefined) void refresh($).catch(() => undefined)
    return done
  })

  on('session.load', async ($, e, next) => {
    const done = await next(e)
    void refresh($).catch(() => undefined)
    // A /resume typed by hand can drop the pane too; ask for it back.
    void $.ui.open({ id: PANE, title: TITLE, columns: COLUMNS }).catch(() => undefined)
    return done
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Text, Button } = $.ui.resolve(e)
    const list = await read($, sessions)
    const current = await $.session.id()
    const width = Math.max(16, e.props.bodyColumns)

    const resume = (id: string) =>
      $.session
        .load({ id })
        .then(async r => {
          if (r.skip !== undefined) $.ui.toast(`Không mở được: ${r.skip}`)
          // The swap can drop the pane; reopen it from the press so it seats at any width.
          await refresh($).catch(() => undefined)
          await $.ui.open({ id: PANE, title: TITLE, columns: COLUMNS })
        })
        .catch(() => {
          $.ui.toast('Không mở được phiên này (đang chạy lượt hoặc có hộp thoại).')
          return $.ui.open({ id: PANE, title: TITLE, columns: COLUMNS })
        })
        .catch(() => undefined)

    return (
      <Box flexDirection="column">
        <Box flexDirection="row" justifyContent="space-between">
          <Text dimColor>{list.length} phiên</Text>
          <Button key="refresh" plain dimColor onPress={() => refresh($)}>
            ↻ làm mới
          </Button>
        </Box>
        <Box flexDirection="column" overflowY="scroll">
          {list.length === 0 && <Text dimColor>Chưa có phiên nào.</Text>}
          {list.map(row => {
            const isCurrent = row.id === current
            const when = isCurrent ? 'đang mở' : ago(row.mtimeMs)
            const room = width - when.length - 3
            return (
              <Button
                key={`s-${row.id}`}
                plain
                dimColor={!isCurrent}
                onPress={() => (isCurrent ? undefined : resume(row.id))}
              >
                {isCurrent ? '● ' : '  '}
                {cut(row.title, room)} <Text dimColor>{when}</Text>
              </Button>
            )
          })}
        </Box>
      </Box>
    )
  })
}
