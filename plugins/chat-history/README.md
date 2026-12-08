# chat-history

A sidebar for Claude Code that lists your past chat sessions. Press one to resume it.

![icon](.claude-plugin/icon.png)

## What it does

- Opens a **Chat history** pane beside the conversation when a session starts. Its **×** hides it; type `/history-tab` to show it again, at any terminal width.
- Lists up to 60 recent sessions of a project, newest first, each with its title and how long ago it was used.
- Two tabs: **History** (the sessions) and **Diff**, the project's uncommitted changes: every changed or new file with the lines added and removed. Press a file to open its hunks under it, drawn as Claude Code draws an edit (line numbers, added and removed lines in colour, syntax highlighting); press it again to close them. The diff refreshes when Claude finishes a turn, and with **↻**. While **Diff** is shown the sidebar widens to the most the terminal allows (45% of its width), and narrows again on **History**.
- **‹ ›** step through every project that has saved sessions.
- Pressing a session of the current project swaps it in, as `/resume` would. Pressing **+ new** starts an empty conversation.
- **Push all** (at the bottom of the sidebar, for the current project) asks Claude, as your own prompt, to pull the branch, look at every change, commit them in separate logical commits, and push. It waits for the turn under way to finish.
- Pressing a session of another project opens it in a new Terminal window (`cd <project> && claude --resume <id>`). On systems other than macOS, that command is copied to the clipboard instead.

## Language

The sidebar speaks English, Vietnamese, Japanese, Korean, Chinese, Russian, German, French and Spanish.

Set it in `/config` → `chat-history.language`. The default, `auto`, follows Claude Code's own `language` setting, then the `LC_ALL`, `LC_MESSAGES` and `LANG` environment variables, and falls back to English.

## Data and privacy

The plugin sends nothing over the network and talks to no remote server.

On your machine it:

- reads the session transcripts Claude Code keeps under its config folder (`~/.claude/projects/` or `$CLAUDE_CONFIG_DIR/projects/`), only the first 96 KB and last 64 KB of each file, to find each session's title and project folder;
- keeps the list in the session's plugin state, which is not written anywhere else;
- reads the `LC_ALL`, `LC_MESSAGES` and `LANG` environment variables and Claude Code's `language` setting to choose a language;
- sends a prompt to Claude in the current session when you press **Push all**; Claude then runs `git` as you would ask it to;
- runs `git status` and `git diff` in the project shown, to fill the **Diff** tab, and reads the start of each new file there to count its lines;
- on macOS, runs `osascript` to open a Terminal window when you press a session of another project; elsewhere it copies the command to the clipboard.

## Development

```
claude plugin validate plugins/chat-history
claude plugin test plugins/chat-history
```

## License

Apache-2.0. See [LICENSE](LICENSE).
