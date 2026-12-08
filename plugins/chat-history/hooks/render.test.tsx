import { expect, test } from 'claude-code/testing'

const PANE = {
  plugin: 'chat-history',
  component: 'Pane',
  requestId: 'chat-history',
  props: {
    title: 'Lịch sử chat',
    isFocused: false,
    bodyColumns: 34,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 20 },
    view: {},
  },
} as const

for (const [language, age, current, count] of [
  ['vi', '20 phút', 'đang mở', '2 phiên'],
  ['en', '20 min', 'current', '2 sessions'],
  ['ja', '20分', '表示中', '2 件'],
  ['ko', '20분', '현재', '세션 2개'],
  ['zh', '20分钟', '当前', '2 个会话'],
  ['ru', '20 мин', 'открыта', 'сессий: 2'],
  ['de', '20 Min.', 'aktuell', '2 Sitzungen'],
] as const)
test(`a session row is a two-line card with its age apart (${language})`, { options: { language } }, async ($, on) => {
  on('session.info', () => ({ value: { transcriptPath: '/c/projects/p/cur.jsonl' } }))
  on('session.id', () => ({ value: 'cur' }))
  on('session.cwd', () => ({ value: '/w/p' }))
  on('state.get', (_, e) => {
    const key = (e as { key: string }).key
    if (key === 'sessions')
      return {
        value: {
          value: { shape: 'sessions-1', value: [
            { id: 'cur', title: 'Ô vuông và ký tự rời rạc', mtimeMs: Date.now() },
            {
              id: 'old',
              title: 'Mức độ nỗ lực kèm tên model trong status line của Claude Code dài thật dài',
              mtimeMs: Date.now() - 20 * 60000,
            },
          ] },
          version: 1,
        },
      }
    if (key === 'projects')
      return { value: { value: { shape: 'projects-1', value: [{ dir: 'p', cwd: '/w/p', name: 'p', mtimeMs: 1 }] }, version: 1 } }
    return { value: { value: '', version: 1 } }
  })

  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ ...PANE, surface })
    expect((await ui.find({ type: 'Text', text: age }))?.text).toBe(age)
    expect((await ui.find({ type: 'Text', text: current }))?.text).toBe(current)
    expect((await ui.find({ type: 'Text', text: count }))?.text).toBe(count)
    await ui.unmount()
  }
})

test('auto follows the locale in LANG', async ($, on) => {
  on('session.info', () => ({ value: { transcriptPath: '/c/projects/p/cur.jsonl' } }))
  on('session.id', () => ({ value: 'cur' }))
  on('session.cwd', () => ({ value: '/w/p' }))
  on('config.list', () => ({ value: [] }))
  on('env.get', (_, e) => {
    const name = (e as { name: string }).name
    return { value: name === 'LANG' ? 'ja_JP.UTF-8' : undefined }
  })
  on('state.get', (_, e) => {
    const key = (e as { key: string }).key
    if (key === 'sessions') return { value: { value: { shape: 'sessions-1', value: [] }, version: 1 } }
    if (key === 'projects') return { value: { value: { shape: 'projects-1', value: [] }, version: 1 } }
    return { value: { value: '', version: 1 } }
  })

  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  const empty = 'セッションはまだありません。'
  expect((await ui.find({ type: 'Text', text: empty }))?.text).toBe(empty)
  await ui.unmount()
})

test('the sidebar has no close button', async ($, on) => {
  on('session.info', () => ({ value: { transcriptPath: '/c/projects/p/cur.jsonl' } }))
  on('session.id', () => ({ value: 'cur' }))
  on('session.cwd', () => ({ value: '/w/p' }))
  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ ...PANE, surface })
    expect(await ui.find({ type: 'Button', key: 'close' })).toBeUndefined()
    await ui.unmount()
  }
})

test('a closed sidebar stays closed until /history-tab', { options: { language: 'en' } }, async ($, on) => {
  on('session.info', () => ({ value: { transcriptPath: '/c/projects/p/cur.jsonl' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('fs.list', () => ({ value: [] }))
  on('command.register', () => ({ value: { command: 'history-tab' } }))
  const opened: string[] = []
  on('ui.open', (_, e) => {
    opened.push((e as { id: string }).id)
    return { value: { isPlaced: true } }
  })
  // The person closed it earlier in this session.
  const store: Record<string, unknown> = { hidden: true }
  let version = 1
  on('state.get', (_, e) => {
    const key = (e as { key: string }).key
    return key in store ? { value: { value: store[key], version } } : { value: { value: undefined, version: 0 } }
  })
  on('state.set', (_, e) => {
    const { key, value } = e as { key: string; value: unknown }
    store[key] = value
    version += 1
    return { value: { isSet: true, version } }
  })

  await $.session.start({ cwd: '/w/p', surface: 'terminal', isInteractive: true })
  expect(opened).toEqual([])

  const result = await $.command.run({ command: 'history-tab', args: '' } as never)
  expect(JSON.stringify(result)).toContain('Showing the chat history sidebar.')
  expect(opened).toEqual(['chat-history'])
  expect(store.hidden).toBe(false)
})

test('Push all asks Claude to pull, commit one by one, and push', { options: { language: 'en' } }, async ($, on) => {
  on('session.info', () => ({ value: { transcriptPath: '/c/projects/p/cur.jsonl' } }))
  on('session.id', () => ({ value: 'cur' }))
  on('session.cwd', () => ({ value: '/w/p' }))
  const sent: { text: string; origin?: { asUser?: boolean } }[] = []
  on('prompt.submit', (_, e) => {
    sent.push(e as { text: string; origin?: { asUser?: boolean } })
    return { text: (e as { text: string }).text }
  })
  const toasts: string[] = []
  on('ui.toast', (_, e) => {
    toasts.push(String((e as { text?: unknown }).text))
    return { value: undefined }
  })

  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  const button = await ui.find({ type: 'Button', key: 'push-all' })
  expect(button).toBeDefined()
  await ui.press({ key: 'push-all' })
  expect(sent.length).toBe(1)
  expect(sent[0]?.origin?.asUser).toBe(true)
  expect(sent[0]?.text).toContain('Pull the current branch')
  expect(sent[0]?.text).toContain('one commit per unit')
  expect(sent[0]?.text).toContain('Push the branch')
  expect(toasts).toEqual(['Asked Claude to commit and push.'])
  await ui.unmount()
})

test('the Diff tab lists changed files and opens one to its hunks', { options: { language: 'en' } }, async ($, on) => {
  on('session.info', () => ({ value: { transcriptPath: '/c/projects/p/cur.jsonl' } }))
  on('session.id', () => ({ value: 'cur' }))
  on('session.cwd', () => ({ value: '/w/p' }))
  const store: Record<string, unknown> = {
    tab: 'diff',
    diff: {
      shape: 'diff-1',
      value: {
        cwd: '/w/p',
        isRepo: true,
        files: [
          { path: 'hooks/register.tsx', status: 'M', added: 12, removed: 3 },
          { path: 'notes.md', status: '?', added: 4, removed: 0 },
        ],
      },
    },
    patch: { shape: 'patch-1', value: null },
    sessions: { shape: 'sessions-1', value: [] },
    projects: { shape: 'projects-1', value: [{ dir: 'p', cwd: '/w/p', name: 'p', mtimeMs: 1 }] },
    viewed: '',
  }
  let version = 1
  on('state.get', (_, e) => {
    const key = (e as { key: string }).key
    return key in store ? { value: { value: store[key], version } } : { value: { value: undefined, version: 0 } }
  })
  on('state.set', (_, e) => {
    const { key, value } = e as { key: string; value: unknown }
    store[key] = value
    version += 1
    return { value: { isSet: true, version } }
  })
  // The test engine answers no ui.scroll: the row is brought up on a real surface only.
  on('clock.sleep', () => ({ value: undefined }))
  const runs: string[][] = []
  on('process.run', (_, e) => {
    const argv = (e as { argv: string[] }).argv
    runs.push(argv)
    if (argv.includes('rev-parse')) return { value: { exitCode: 0, stdout: 'abc\n', stderr: '' } }
    return {
      value: {
        exitCode: 0,
        stdout: 'diff --git a/x b/x\nindex 1..2\n--- a/x\n+++ b/x\n@@ -1 +1 @@\n-old line\n+new line\n',
        stderr: '',
      },
    }
  })

  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  expect((await ui.find({ type: 'Text', text: '2 files ' }))?.text).toBe('2 files ')
  expect((await ui.find({ type: 'Text', text: '+16 ' }))?.text).toBe('+16 ')
  expect((await ui.find({ type: 'Text', text: 'hooks/register.tsx' }))?.text).toBe('hooks/register.tsx')
  expect(await ui.find({ type: 'Button', key: 'tab-history' })).toBeDefined()

  await ui.press({ key: 'f-hooks/register.tsx' })
  expect(runs.some(a => a.includes('--') && a.includes('hooks/register.tsx'))).toBe(true)
  expect((store.patch as { value: { lines: string[] } }).value.lines).toEqual(['@@ -1 +1 @@', '-old line', '+new line'])
  await ui.redraw()
  const code = await ui.find({ type: 'Code' })
  expect(code?.props).toMatchObject({
    format: 'diff',
    path: 'hooks/register.tsx',
    source: '@@ -1 +1 @@\n-old line\n+new line',
  })
  await ui.unmount()
})

test('the Diff tab widens the dock, History narrows it again', { options: { language: 'en' } }, async ($, on) => {
  on('session.info', () => ({ value: { transcriptPath: '/c/projects/p/cur.jsonl' } }))
  on('session.id', () => ({ value: 'cur' }))
  on('session.cwd', () => ({ value: '/w/p' }))
  on('process.run', () => ({ value: { exitCode: 0, stdout: '', stderr: '' } }))
  on('fs.list', () => ({ value: [] }))
  const store: Record<string, unknown> = {
    tab: 'history',
    sessions: { shape: 'sessions-1', value: [] },
    projects: { shape: 'projects-1', value: [] },
    viewed: '',
    hidden: false,
    diff: { shape: 'diff-1', value: null },
    patch: { shape: 'patch-1', value: null },
  }
  let version = 1
  on('state.get', (_, e) => {
    const key = (e as { key: string }).key
    return key in store ? { value: { value: store[key], version } } : { value: { value: undefined, version: 0 } }
  })
  on('state.set', (_, e) => {
    const { key, value } = e as { key: string; value: unknown }
    store[key] = value
    version += 1
    return { value: { isSet: true, version } }
  })
  const widths: (number | undefined)[] = []
  on('ui.open', (_, e) => {
    widths.push((e as { columns?: number }).columns)
    return { value: { isPlaced: true } }
  })

  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  await ui.press({ key: 'tab-diff' })
  expect(store.tab).toBe('diff')
  await ui.press({ key: 'tab-history' })
  expect(store.tab).toBe('history')
  expect(widths).toEqual([400, 36])
  await ui.unmount()
})
