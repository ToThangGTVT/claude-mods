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

test('a session row is a two-line card with its age apart', async ($, on) => {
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
    expect((await ui.find({ type: 'Text', text: '20 phút' }))?.text).toBe('20 phút')
    expect((await ui.find({ type: 'Text', text: 'đang mở' }))?.text).toBe('đang mở')
    await ui.unmount()
  }
})
