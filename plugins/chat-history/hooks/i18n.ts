// The sidebar's words in each language it speaks.

export type Strings = {
  title: string
  commandDescription: string
  opened: string
  sessions: (n: number) => string
  elsewhere: string
  newSession: string
  empty: string
  current: string
  justNow: string
  minutes: (n: number) => string
  hours: (n: number) => string
  days: (n: number) => string
  date: (day: number, month: number) => string
  noCwd: (project: string) => string
  copied: string
  openedIn: (project: string) => string
  terminalFailed: (why: string) => string
  loadSkipped: (why: string) => string
  loadFailed: (why: string) => string
  projectFailed: string
  /** The button that asks Claude to pull, commit the changes one by one, and push. */
  pushAll: string
  /** The toast once the request is sent. */
  pushSent: string
  /** The prompt the button sends, as the person's own words. */
  pushPrompt: string
  /** The two tabs: past sessions, and the project's uncommitted changes. */
  tabHistory: string
  tabDiff: string
  files: (n: number) => string
  noChanges: string
  notRepo: string
  /** A file git does not track yet. */
  untracked: string
  binary: string
  moreLines: (n: number) => string
}

const en: Strings = {
  title: 'Chat history',
  commandDescription: "Show the chat history sidebar",
  opened: "Showing the chat history sidebar.",
  sessions: n => `${n} session${n === 1 ? '' : 's'}`,
  elsewhere: ' · opens in a new window',
  newSession: '+ new',
  empty: 'No sessions yet.',
  current: 'current',
  justNow: 'just now',
  minutes: n => `${n} min`,
  hours: n => `${n} h`,
  days: n => `${n} d`,
  date: (d, m) =>
    `${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m - 1]} ${d}`,
  noCwd: p => `Don't know the folder of project ${p}.`,
  copied: 'Copied the command that opens the session to the clipboard.',
  openedIn: p => `Opened ${p} in a new Terminal window.`,
  terminalFailed: why => `Couldn't open Terminal: ${why}`,
  loadSkipped: why => `Couldn't open: ${why}`,
  loadFailed: why => `Couldn't open (is Claude mid-turn or showing a dialog?): ${why}`,
  projectFailed: "Couldn't open this project.",
  pushAll: "Push all",
  pushSent: "Asked Claude to commit and push.",
  pushPrompt: `Push all my changes in this project:

1. Pull the current branch from its upstream. If uncommitted changes block the pull, stash them (untracked files too), pull, then pop the stash. If anything conflicts, stop and tell me.
2. Look at every change: staged, unstaged and untracked (\`git status\`, \`git diff\`).
3. Group the changes into logical units and make one commit per unit, staging only that unit's files, each with a clear message in this repository's commit style. Don't commit secrets (.env, credentials, keys) or build output; tell me what you left out.
4. Push the branch (with \`-u origin <branch>\` if it has no upstream).

Finish with the list of commits you made.`,
  tabHistory: 'History',
  tabDiff: 'Diff',
  files: n => `${n} file${n === 1 ? '' : 's'}`,
  noChanges: 'No changes.',
  notRepo: 'Not a git repository.',
  untracked: 'new',
  binary: 'binary',
  moreLines: n => `… ${n} more lines`,
}

const vi: Strings = {
  title: 'Lịch sử chat',
  commandDescription: "Hiện sidebar lịch sử chat",
  opened: "Đã hiện sidebar lịch sử chat.",
  sessions: n => `${n} phiên`,
  elsewhere: ' · mở ở cửa sổ mới',
  newSession: '+ mới',
  empty: 'Chưa có phiên nào.',
  current: 'đang mở',
  justNow: 'vừa xong',
  minutes: n => `${n} phút`,
  hours: n => `${n} giờ`,
  days: n => `${n} ngày`,
  date: (d, m) => `${d}/${m}`,
  noCwd: p => `Không biết thư mục của dự án ${p}.`,
  copied: 'Đã chép lệnh mở phiên vào clipboard.',
  openedIn: p => `Đã mở ${p} trong cửa sổ Terminal mới.`,
  terminalFailed: why => `Không mở được Terminal: ${why}`,
  loadSkipped: why => `Không mở được: ${why}`,
  loadFailed: why => `Không mở được (Claude đang chạy lượt hoặc có hộp thoại?): ${why}`,
  projectFailed: 'Không mở được dự án này.',
  pushAll: "Push tất cả",
  pushSent: "Đã nhờ Claude commit và push.",
  pushPrompt: `Push hết thay đổi trong dự án này giúp tôi:

1. Pull nhánh hiện tại từ upstream. Nếu thay đổi chưa commit chặn việc pull thì stash chúng (cả file untracked), pull, rồi pop stash. Có xung đột thì dừng lại và báo tôi.
2. Xem mọi thay đổi: staged, unstaged và untracked (\`git status\`, \`git diff\`).
3. Gom thay đổi thành từng nhóm hợp lý và commit riêng mỗi nhóm, chỉ stage file của nhóm đó, message rõ ràng theo kiểu commit của repo này. Không commit bí mật (.env, credentials, key) hay file build; báo tôi những gì bạn bỏ qua.
4. Push nhánh (thêm \`-u origin <branch>\` nếu nhánh chưa có upstream).

Cuối cùng liệt kê các commit bạn đã tạo.`,
  tabHistory: 'Lịch sử',
  tabDiff: 'Diff',
  files: n => `${n} tệp`,
  noChanges: 'Không có thay đổi.',
  notRepo: 'Không phải repo git.',
  untracked: 'mới',
  binary: 'nhị phân',
  moreLines: n => `… còn ${n} dòng`,
}

const ja: Strings = {
  title: 'チャット履歴',
  commandDescription: "チャット履歴のサイドバーを表示",
  opened: "チャット履歴のサイドバーを表示しました。",
  sessions: n => `${n} 件`,
  elsewhere: ' · 新しいウィンドウで開く',
  newSession: '+ 新規',
  empty: 'セッションはまだありません。',
  current: '表示中',
  justNow: 'たった今',
  minutes: n => `${n}分`,
  hours: n => `${n}時間`,
  days: n => `${n}日`,
  date: (d, m) => `${m}月${d}日`,
  noCwd: p => `プロジェクト ${p} のフォルダが分かりません。`,
  copied: 'セッションを開くコマンドをクリップボードにコピーしました。',
  openedIn: p => `${p} を新しいターミナルウィンドウで開きました。`,
  terminalFailed: why => `ターミナルを開けませんでした: ${why}`,
  loadSkipped: why => `開けませんでした: ${why}`,
  loadFailed: why => `開けませんでした(Claude が応答中か、ダイアログが開いていませんか?): ${why}`,
  projectFailed: 'このプロジェクトを開けませんでした。',
  pushAll: "すべてプッシュ",
  pushSent: "Claude にコミットとプッシュを依頼しました。",
  pushPrompt: en.pushPrompt,
  tabHistory: '履歴',
  tabDiff: '差分',
  files: n => `${n} ファイル`,
  noChanges: '変更はありません。',
  notRepo: 'git リポジトリではありません。',
  untracked: '新規',
  binary: 'バイナリ',
  moreLines: n => `… 残り ${n} 行`,
}

const ko: Strings = {
  title: '채팅 기록',
  commandDescription: "채팅 기록 사이드바 표시",
  opened: "채팅 기록 사이드바를 표시했습니다.",
  sessions: n => `세션 ${n}개`,
  elsewhere: ' · 새 창에서 열림',
  newSession: '+ 새 세션',
  empty: '아직 세션이 없습니다.',
  current: '현재',
  justNow: '방금',
  minutes: n => `${n}분`,
  hours: n => `${n}시간`,
  days: n => `${n}일`,
  date: (d, m) => `${m}월 ${d}일`,
  noCwd: p => `프로젝트 ${p}의 폴더를 알 수 없습니다.`,
  copied: '세션을 여는 명령을 클립보드에 복사했습니다.',
  openedIn: p => `${p}을(를) 새 터미널 창에서 열었습니다.`,
  terminalFailed: why => `터미널을 열 수 없습니다: ${why}`,
  loadSkipped: why => `열 수 없습니다: ${why}`,
  loadFailed: why => `열 수 없습니다 (Claude가 응답 중이거나 대화 상자가 열려 있나요?): ${why}`,
  projectFailed: '이 프로젝트를 열 수 없습니다.',
  pushAll: "모두 푸시",
  pushSent: "Claude에게 커밋과 푸시를 요청했습니다.",
  pushPrompt: en.pushPrompt,
  tabHistory: '기록',
  tabDiff: '변경',
  files: n => `파일 ${n}개`,
  noChanges: '변경 사항이 없습니다.',
  notRepo: 'git 저장소가 아닙니다.',
  untracked: '새 파일',
  binary: '바이너리',
  moreLines: n => `… ${n}줄 더`,
}

const zh: Strings = {
  title: '聊天记录',
  commandDescription: "显示聊天记录侧边栏",
  opened: "已显示聊天记录侧边栏。",
  sessions: n => `${n} 个会话`,
  elsewhere: ' · 在新窗口中打开',
  newSession: '+ 新建',
  empty: '暂无会话。',
  current: '当前',
  justNow: '刚刚',
  minutes: n => `${n}分钟`,
  hours: n => `${n}小时`,
  days: n => `${n}天`,
  date: (d, m) => `${m}月${d}日`,
  noCwd: p => `不知道项目 ${p} 的文件夹。`,
  copied: '已将打开会话的命令复制到剪贴板。',
  openedIn: p => `已在新的终端窗口中打开 ${p}。`,
  terminalFailed: why => `无法打开终端:${why}`,
  loadSkipped: why => `无法打开:${why}`,
  loadFailed: why => `无法打开(Claude 正在回复或有对话框打开?):${why}`,
  projectFailed: '无法打开此项目。',
  pushAll: "全部推送",
  pushSent: "已请 Claude 提交并推送。",
  pushPrompt: en.pushPrompt,
  tabHistory: '历史',
  tabDiff: '差异',
  files: n => `${n} 个文件`,
  noChanges: '没有更改。',
  notRepo: '不是 git 仓库。',
  untracked: '新',
  binary: '二进制',
  moreLines: n => `… 还有 ${n} 行`,
}

const ru: Strings = {
  title: 'История чатов',
  commandDescription: "Показать панель истории чатов",
  opened: "Панель истории чатов показана.",
  sessions: n => `сессий: ${n}`,
  elsewhere: ' · откроется в новом окне',
  newSession: '+ новая',
  empty: 'Сессий пока нет.',
  current: 'открыта',
  justNow: 'только что',
  minutes: n => `${n} мин`,
  hours: n => `${n} ч`,
  days: n => `${n} дн`,
  date: (d, m) => `${String(d).padStart(2, '0')}.${String(m).padStart(2, '0')}`,
  noCwd: p => `Неизвестна папка проекта ${p}.`,
  copied: 'Команда для открытия сессии скопирована в буфер обмена.',
  openedIn: p => `${p} открыт в новом окне Terminal.`,
  terminalFailed: why => `Не удалось открыть Terminal: ${why}`,
  loadSkipped: why => `Не удалось открыть: ${why}`,
  loadFailed: why => `Не удалось открыть (Claude отвечает или открыт диалог?): ${why}`,
  projectFailed: 'Не удалось открыть этот проект.',
  pushAll: "Отправить всё",
  pushSent: "Claude попросили сделать коммиты и push.",
  pushPrompt: en.pushPrompt,
  tabHistory: 'История',
  tabDiff: 'Diff',
  files: n => `файлов: ${n}`,
  noChanges: 'Изменений нет.',
  notRepo: 'Не git-репозиторий.',
  untracked: 'новый',
  binary: 'бинарный',
  moreLines: n => `… ещё строк: ${n}`,
}

const de: Strings = {
  title: 'Chatverlauf',
  commandDescription: "Seitenleiste mit dem Chatverlauf zeigen",
  opened: "Seitenleiste mit dem Chatverlauf wird angezeigt.",
  sessions: n => `${n} ${n === 1 ? 'Sitzung' : 'Sitzungen'}`,
  elsewhere: ' · öffnet in neuem Fenster',
  newSession: '+ neu',
  empty: 'Noch keine Sitzungen.',
  current: 'aktuell',
  justNow: 'gerade eben',
  minutes: n => `${n} Min.`,
  hours: n => `${n} Std.`,
  days: n => `${n} T.`,
  date: (d, m) => `${d}.${m}.`,
  noCwd: p => `Ordner des Projekts ${p} unbekannt.`,
  copied: 'Befehl zum Öffnen der Sitzung in die Zwischenablage kopiert.',
  openedIn: p => `${p} in neuem Terminal-Fenster geöffnet.`,
  terminalFailed: why => `Terminal konnte nicht geöffnet werden: ${why}`,
  loadSkipped: why => `Konnte nicht geöffnet werden: ${why}`,
  loadFailed: why =>
    `Konnte nicht geöffnet werden (antwortet Claude gerade oder ist ein Dialog offen?): ${why}`,
  projectFailed: 'Dieses Projekt konnte nicht geöffnet werden.',
  pushAll: "Alles pushen",
  pushSent: "Claude wurde gebeten, zu committen und zu pushen.",
  pushPrompt: en.pushPrompt,
  tabHistory: 'Verlauf',
  tabDiff: 'Diff',
  files: n => `${n} ${n === 1 ? 'Datei' : 'Dateien'}`,
  noChanges: 'Keine Änderungen.',
  notRepo: 'Kein Git-Repository.',
  untracked: 'neu',
  binary: 'binär',
  moreLines: n => `… ${n} weitere Zeilen`,
}

const fr: Strings = {
  title: 'Historique des chats',
  commandDescription: "Afficher la barre latérale de l'historique",
  opened: "Barre latérale de l'historique affichée.",
  sessions: n => `${n} session${n > 1 ? 's' : ''}`,
  elsewhere: ' · ouvre une nouvelle fenêtre',
  newSession: '+ nouvelle',
  empty: "Aucune session pour l'instant.",
  current: 'ouverte',
  justNow: "à l'instant",
  minutes: n => `${n} min`,
  hours: n => `${n} h`,
  days: n => `${n} j`,
  date: (d, m) => `${d}/${m}`,
  noCwd: p => `Dossier du projet ${p} inconnu.`,
  copied: 'Commande pour ouvrir la session copiée dans le presse-papiers.',
  openedIn: p => `${p} ouvert dans une nouvelle fenêtre Terminal.`,
  terminalFailed: why => `Impossible d'ouvrir Terminal : ${why}`,
  loadSkipped: why => `Impossible d'ouvrir : ${why}`,
  loadFailed: why =>
    `Impossible d'ouvrir (Claude est-il en train de répondre ou une boîte de dialogue est-elle ouverte ?) : ${why}`,
  projectFailed: "Impossible d'ouvrir ce projet.",
  pushAll: "Tout pousser",
  pushSent: "Claude va committer et pousser.",
  pushPrompt: en.pushPrompt,
  tabHistory: 'Historique',
  tabDiff: 'Diff',
  files: n => `${n} fichier${n > 1 ? 's' : ''}`,
  noChanges: 'Aucune modification.',
  notRepo: 'Pas un dépôt git.',
  untracked: 'nouveau',
  binary: 'binaire',
  moreLines: n => `… ${n} lignes de plus`,
}

const es: Strings = {
  title: 'Historial de chats',
  commandDescription: "Mostrar la barra lateral del historial",
  opened: "Barra lateral del historial mostrada.",
  sessions: n => `${n} ${n === 1 ? 'sesión' : 'sesiones'}`,
  elsewhere: ' · se abre en otra ventana',
  newSession: '+ nueva',
  empty: 'Aún no hay sesiones.',
  current: 'abierta',
  justNow: 'ahora',
  minutes: n => `${n} min`,
  hours: n => `${n} h`,
  days: n => `${n} d`,
  date: (d, m) => `${d}/${m}`,
  noCwd: p => `No se conoce la carpeta del proyecto ${p}.`,
  copied: 'Comando para abrir la sesión copiado al portapapeles.',
  openedIn: p => `${p} abierto en una nueva ventana de Terminal.`,
  terminalFailed: why => `No se pudo abrir Terminal: ${why}`,
  loadSkipped: why => `No se pudo abrir: ${why}`,
  loadFailed: why => `No se pudo abrir (¿Claude está respondiendo o hay un diálogo abierto?): ${why}`,
  projectFailed: 'No se pudo abrir este proyecto.',
  pushAll: "Subir todo",
  pushSent: "Se pidió a Claude hacer commit y push.",
  pushPrompt: en.pushPrompt,
  tabHistory: 'Historial',
  tabDiff: 'Diff',
  files: n => `${n} archivo${n === 1 ? '' : 's'}`,
  noChanges: 'Sin cambios.',
  notRepo: 'No es un repositorio git.',
  untracked: 'nuevo',
  binary: 'binario',
  moreLines: n => `… ${n} líneas más`,
}

export const STRINGS = { en, vi, ja, ko, zh, ru, de, fr, es }
export type Lang = keyof typeof STRINGS

// Names a person may write for a language, as in Claude Code's own `language` setting.
const NAMES: Record<string, Lang> = {
  english: 'en',
  vietnamese: 'vi',
  'tiếng việt': 'vi',
  japanese: 'ja',
  日本語: 'ja',
  korean: 'ko',
  한국어: 'ko',
  chinese: 'zh',
  中文: 'zh',
  简体中文: 'zh',
  繁體中文: 'zh',
  russian: 'ru',
  русский: 'ru',
  german: 'de',
  deutsch: 'de',
  french: 'fr',
  français: 'fr',
  spanish: 'es',
  español: 'es',
}

/** The language a locale tag (`ja_JP.UTF-8`, `zh-Hans`) or a language's name stands for. */
export function matchLang(value: string | undefined): Lang | undefined {
  if (value === undefined) return undefined
  const text = value.trim().toLowerCase()
  if (text.length === 0) return undefined
  const named = NAMES[text]
  if (named !== undefined) return named
  const code = text.split(/[-_.@]/)[0]
  return code !== undefined && code in STRINGS ? (code as Lang) : undefined
}
