import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { ProjectRow, SessionRow } from '../types'
import { type Lang, type Strings, STRINGS, matchLang } from './i18n.js'

const PANE = 'chat-history'
// Dock width in terminal columns: about half the default share (the engine's floor is 24).
const COLUMNS = 36
const MAX_SESSIONS = 60
const MAX_PROJECTS = 40
// The session's age: a theme key, dimmed, so it reads apart from the grey titles.
const AGE_COLOR = 'suggestion'
// The Push all bar: grey, black under the pointer, white text.
const PUSH_BG = '#5c5c5c'
const PUSH_BG_HOVER = '#000000'
const PUSH_FG = '#ffffff'
const HEAD_BYTES = 96 * 1024
const TAIL_BYTES = 64 * 1024

// The sessions of the project the sidebar shows.
const sessions = atom({ plugin: 'chat-history', key: 'sessions' } as const, [], {
  shape: 'sessions-1',
})
// Every project with saved sessions, most recently used first.
const projects = atom({ plugin: 'chat-history', key: 'projects' } as const, [], {
  shape: 'projects-1',
})
// The `dir` of the project shown; '' for the session's own.
const viewed = atom({ plugin: 'chat-history', key: 'viewed' } as const, '')
// Whether the person closed the pane: it stays closed until /history-tab.
const hidden = atom({ plugin: 'chat-history', key: 'hidden' } as const, false)

// Parsed rows by file path, kept while the file's mtime stays the same.
const cache = new Map<string, { mtimeMs: number; row: SessionRow | null }>()
// Each project folder's working directory, once a transcript has said it.
const projectCwd = new Map<string, string>()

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

const ago = (t: Strings, ms: number): string => {
  const min = Math.floor((Date.now() - ms) / 60000)
  if (min < 1) return t.justNow
  if (min < 60) return t.minutes(min)
  const hours = Math.floor(min / 60)
  if (hours < 24) return t.hours(hours)
  const days = Math.floor(hours / 24)
  if (days < 7) return t.days(days)
  const d = new Date(ms)
  return t.date(d.getDate(), d.getMonth() + 1)
}

// The `language` option: a language code, or 'auto' to follow Claude Code and the system.
let chosen = 'auto'
let resolving: Promise<Strings> | undefined

// The option's language; else Claude Code's own `language` setting; else the locale; else English.
async function detect($: EngineInterface): Promise<Lang> {
  const fixed = chosen === 'auto' ? undefined : matchLang(chosen)
  if (fixed !== undefined) return fixed
  try {
    const row = (await $.config.list()).find(r => r.key === 'language')
    const own = typeof row?.value === 'string' ? matchLang(row.value) : undefined
    if (own !== undefined) return own
  } catch {
    // no such setting here
  }
  for (const value of [
    await $.env.get('LC_ALL'),
    await $.env.get('LC_MESSAGES'),
    await $.env.get('LANG'),
  ]) {
    const lang = matchLang(value)
    if (lang !== undefined) return lang
  }
  return 'en'
}

const strings = ($: EngineInterface): Promise<Strings> =>
  (resolving ??= detect($)
    .catch(() => 'en' as const)
    .then(lang => STRINGS[lang]))

const cut = (text: string, width: number): string =>
  text.length <= width ? text : `${text.slice(0, Math.max(1, width - 1))}…`

const dirname = (path: string) => path.slice(0, path.lastIndexOf('/'))
const basename = (path: string) => path.slice(path.lastIndexOf('/') + 1)

// The folder of this session's transcripts and the `projects` folder that holds it.
async function where($: EngineInterface) {
  const { transcriptPath } = await $.session.info()
  if (!transcriptPath) return undefined
  const own = dirname(transcriptPath)
  return { own, ownDir: basename(own), root: dirname(own) }
}

async function readSessions($: EngineInterface, dir: string): Promise<SessionRow[]> {
  const files = (await $.fs.list(dir))
    .filter(f => f.kind === 'file' && f.name.endsWith('.jsonl'))
    .sort((a, b) => b.mtimeMs - a.mtimeMs)
    .slice(0, MAX_SESSIONS)

  const rows: SessionRow[] = []
  for (const file of files) {
    const path = `${dir}/${file.name}`
    const held = cache.get(path)
    if (held !== undefined && held.mtimeMs === file.mtimeMs) {
      if (held.row) rows.push(held.row)
      continue
    }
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
    cache.set(path, { mtimeMs: file.mtimeMs, row })
    if (row) rows.push(row)
  }
  return rows
}

// The sessions of the project in view.
async function refresh($: EngineInterface): Promise<void> {
  const at = await where($)
  if (!at) return
  const dir = (await read($, viewed)) || at.ownDir
  const rows = await readSessions($, `${at.root}/${dir}`).catch(() => [])
  await update($, sessions, () => rows)
}

const CWD = /"cwd":"((?:[^"\\]|\\.)*)"/

// Every project folder with a transcript, newest first.
async function refreshProjects($: EngineInterface): Promise<void> {
  const at = await where($)
  if (!at) return
  const rows: ProjectRow[] = []
  for (const entry of await $.fs.list(at.root)) {
    if (entry.kind !== 'dir') continue
    // Claude's own scratch workspaces are not projects a person returns to.
    if (entry.name.includes('-Library-Application-Support-Claude-')) continue
    const dir = `${at.root}/${entry.name}`
    const files = (await $.fs.list(dir).catch(() => []))
      .filter(f => f.kind === 'file' && f.name.endsWith('.jsonl'))
      .sort((a, b) => b.mtimeMs - a.mtimeMs)
    const newest = files[0]
    if (newest === undefined) continue
    let cwd = projectCwd.get(entry.name)
    if (cwd === undefined) {
      try {
        const found = CWD.exec(await $.fs.read(`${dir}/${newest.name}`, { length: 32 * 1024 }))
        if (found) {
          cwd = JSON.parse(`"${found[1]}"`) as string
          projectCwd.set(entry.name, cwd)
        }
      } catch {
        // unreadable: shown by folder name, not openable
      }
    }
    rows.push({
      dir: entry.name,
      cwd,
      name: cwd ? basename(cwd) || cwd : entry.name,
      mtimeMs: newest.mtimeMs,
    })
  }
  rows.sort((a, b) => b.mtimeMs - a.mtimeMs)
  const kept = rows.slice(0, MAX_PROJECTS)
  const own = rows.find(r => r.dir === at.ownDir)
  if (own && !kept.includes(own)) kept.push(own)
  await update($, projects, () => kept)
}

// Shows the project `delta` steps along the list, wrapping around.
async function step($: EngineInterface, delta: number): Promise<void> {
  const at = await where($)
  const list = await read($, projects)
  if (!at || list.length === 0) return
  const shown = (await read($, viewed)) || at.ownDir
  const index = Math.max(0, list.findIndex(p => p.dir === shown))
  const target = list[(index + delta + list.length) % list.length]
  if (target === undefined) return
  await update($, viewed, () => (target.dir === at.ownDir ? '' : target.dir))
  await refresh($)
}

const shellQuote = (text: string) => `'${text.replace(/'/g, `'\\''`)}'`
const appleQuote = (text: string) => text.replace(/\\/g, '\\\\').replace(/"/g, '\\"')

// Opens Claude in another project in a new Terminal window: resuming `id`, or a new session.
async function openElsewhere($: EngineInterface, project: ProjectRow, id?: string): Promise<void> {
  const at = await where($)
  if (!at) return
  if (project.cwd === undefined) {
    $.ui.toast((await strings($)).noCwd(project.name))
    return
  }
  // Point the new window at this session's config dir, unless it is the default one.
  const configDir = dirname(at.root)
  const env = configDir.endsWith('/.claude') ? '' : `CLAUDE_CONFIG_DIR=${shellQuote(configDir)} `
  const resume = id === undefined ? '' : ` --resume ${shellQuote(id)}`
  const command = `cd ${shellQuote(project.cwd)} && ${env}claude${resume}`

  const { sysname } = await $.session.machine()
  if (sysname !== 'Darwin') {
    await $.ui.copy({ text: command })
    $.ui.toast((await strings($)).copied)
    return
  }
  const result = await $.process.run([
    'osascript',
    '-e',
    `tell application "Terminal" to do script "${appleQuote(command)}"`,
    '-e',
    'tell application "Terminal" to activate',
  ])
  const t = await strings($)
  if (result.exitCode === 0) $.ui.toast(t.openedIn(project.name))
  else $.ui.toast(t.terminalFailed(result.stderr.trim() || String(result.exitCode)))
}

// Opens the pane again, unless the person closed it.
async function reopen($: EngineInterface): Promise<void> {
  if (await read($, hidden)) return
  await $.ui.open({ id: PANE, title: (await strings($)).title, columns: COLUMNS })
}

// Asks Claude, as the person, to pull, commit the changes one unit at a time, and push.
async function pushAll($: EngineInterface): Promise<void> {
  const t = await strings($)
  try {
    const result = await $.prompt.submit({
      text: t.pushPrompt,
      asUser: true,
      consent: 'Pressed Push all in the chat history sidebar',
    })
    $.ui.toast(result.drop === undefined ? t.pushSent : t.loadSkipped(result.drop))
  } catch (err) {
    $.ui.toast(t.loadSkipped(err instanceof Error ? err.message : String(err)))
  }
}

async function refreshAll($: EngineInterface): Promise<void> {
  await refreshProjects($).catch(() => undefined)
  await refresh($).catch(() => undefined)
}

export const register: Register = (on, options) => {
  chosen = typeof options.language === 'string' ? options.language : 'auto'
  resolving = undefined

  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'history-tab',
      description: (await strings($)).commandDescription,
    })
    void reopen($)
    void refreshAll($)
    return next(e)
  })

  // Shows the sidebar again, at any width.
  on('command.run', { command: 'history-tab' }, async $ => {
    await update($, hidden, () => false)
    await refreshAll($)
    await reopen($)
    return { text: (await strings($)).opened }
  })

  // The person's × hides the sidebar until /history-tab.
  on('ui.close', async ($, e, next) => {
    const done = await next(e)
    if (e.id === PANE && e.origin.kind === 'person') await update($, hidden, () => true)
    return done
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
    void reopen($).catch(() => undefined)
    return done
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Text, Button } = $.ui.resolve(e)
    const t = await strings($)
    const at = await where($)
    const list = await read($, sessions)
    const projectList = await read($, projects)
    const shownDir = (await read($, viewed)) || at?.ownDir
    const isOwn = at === undefined || shownDir === at.ownDir
    const project = projectList.find(p => p.dir === shownDir)
    const projectName = project?.name ?? basename(await $.session.cwd())
    const current = await $.session.id()
    const width = Math.max(16, e.props.bodyColumns)

    // Same project: swap this session in place. The swap can drop the pane; reopen it.
    const resumeHere = (id?: string) =>
      $.session
        // No id: an empty conversation, as /clear starts.
        .load(id === undefined ? { messages: [] } : { id })
        .then(async r => {
          if (r.skip !== undefined) $.ui.toast(t.loadSkipped(r.skip))
          await refresh($).catch(() => undefined)
          await reopen($)
        })
        .catch((err: unknown) => {
          const why = err instanceof Error ? err.message : String(err)
          $.ui.toast(t.loadFailed(why))
          return reopen($)
        })
        .catch(() => undefined)

    const open = (id?: string) => {
      if (isOwn) return resumeHere(id)
      if (project === undefined) return undefined
      return openElsewhere($, project, id).catch(() => $.ui.toast(t.projectFailed))
    }

    return (
      // No height here: the scrolling list takes the rows left, and the Push all bar under it stays put.
      <Box flexDirection="column">
        <Box flexDirection="row" justifyContent="space-between">
          <Box flexDirection="row">
            <Button key="prev" plain onPress={() => step($, -1)}>
              ‹
            </Button>
            <Text bold={isOwn}> {cut(projectName, width - 8)} </Text>
            <Button key="next" plain onPress={() => step($, 1)}>
              ›
            </Button>
          </Box>
          <Button key="refresh" plain dimColor onPress={() => refreshAll($)}>
            ↻
          </Button>
        </Box>
        <Box flexDirection="row" justifyContent="space-between">
          <Text dimColor>
            {t.sessions(list.length)}{isOwn ? '' : t.elsewhere}
          </Text>
          <Button key="new" plain dimColor onPress={() => open()}>
            {t.newSession}
          </Button>
        </Box>
        <Box flexDirection="column" overflowY="scroll">
          {list.length === 0 && <Text dimColor>{t.empty}</Text>}
          {list.map(row => {
            const isCurrent = isOwn && row.id === current
            const when = isCurrent ? t.current : ago(t, row.mtimeMs)
            // A card: the title wraps to two rows at most, the age stays in its own column.
            return (
              <Button
                key={`s-${row.id}`}
                label={row.title}
                plain
                onPress={() => (isCurrent ? undefined : open(row.id))}
              >
                <Box flexDirection="row">
                  <Box flexShrink={0}>
                    <Text bold={isCurrent} dimColor={!isCurrent}>
                      {isCurrent ? '● ' : '○ '}
                    </Text>
                  </Box>
                  <Box flexGrow={1} flexShrink={1}>
                    <Text bold={isCurrent} dimColor={!isCurrent} maxLines={2}>
                      {row.title}
                    </Text>
                  </Box>
                  <Box flexShrink={0} marginLeft={1}>
                    <Text color={AGE_COLOR} dimColor>
                      {when}
                    </Text>
                  </Box>
                </Box>
              </Button>
            )
          })}
        </Box>
        {isOwn && (
          // Pinned under the list: grey at rest, black under the pointer.
          <Box
            key="push-bar"
            flexShrink={0}
            justifyContent="center"
            backgroundColor={PUSH_BG}
            hover={{ backgroundColor: PUSH_BG_HOVER }}
          >
            <Button key="push-all" plain hover={{ color: PUSH_FG }} onPress={() => pushAll($)}>
              <Text color={PUSH_FG}>{t.pushAll}</Text>
            </Button>
          </Box>
        )}
      </Box>
    )
  })
}
