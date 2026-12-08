# claude-mods

Các mod cá nhân cho Claude Code (bản chạy trong terminal).


<img width="1249" height="840" alt="Screenshot 2026-12-07 at 08 55 14" src="https://github.com/user-attachments/assets/2cd14bf3-a80c-4532-8c81-20ba64780e32" />


| Thư mục | Là gì |
| --- | --- |
| `plugins/chat-history/` | Sidebar "Lịch sử chat": liệt kê tối đa 60 phiên gần nhất của một dự án (đổi dự án bằng ‹ ›), bấm một dòng để mở lại phiên đó. Nút **Push tất cả** nhờ Claude pull về, xem thay đổi, commit từng nhóm thay đổi thành commit riêng rồi push. Bấm × để ẩn sidebar, gõ `/history-tab` để hiện lại. Có 9 ngôn ngữ (en, vi, ja, ko, zh, ru, de, fr, es): chọn ở `/config` → `chat-history.language`; `auto` theo cài đặt `language` của Claude Code, rồi `LC_ALL` / `LC_MESSAGES` / `LANG`. |
| `statusline/statusline.sh` | Status line: model, tên dự án (nền màu riêng theo tên), thanh context, thanh giới hạn 5 giờ và 7 ngày (xanh dưới 50%, vàng 50–79%, đỏ từ 80%). |
| `.claude-plugin/marketplace.json` | Biến thư mục này thành một marketplace cục bộ để `claude plugin install` cài từ đây. |

## Cài

```
bash ~/claude-mods/install.sh
```

Script tự tìm mọi thư mục cấu hình Claude trên máy và cài vào từng cái, nên dùng được cả máy chỉ có `~/.claude` lẫn máy có nhiều môi trường (`~/.claude-work`, `~/.claude-personal`…). Nó tìm:

- `$CLAUDE_CONFIG_DIR`, nếu biến này trỏ tới thư mục có thật.
- `~/.claude` và mọi `~/.claude-*` có `history.jsonl`, `projects/` hoặc `plugins/`. Thư mục của tool khác (ví dụ `~/.claude-mem`) bị bỏ qua.
- Không thấy thư mục nào thì dùng `~/.claude`.

Muốn chỉ cài vào vài thư mục thì truyền tên chúng:

```
bash ~/claude-mods/install.sh ~/.claude-work
```

Với mỗi thư mục, script:

1. Gỡ bản cài cũ `chat-history@local-mods` nếu có.
2. Thêm thư mục này làm marketplace `claude-mods` và cài `chat-history` ở cấp user.
3. Đặt `statusLine` trong `settings.json` chạy `statusline/statusline.sh` của dự án này. Bản cũ được lưu thành `settings.json.bak.<ngày-giờ>`, mỗi lần chạy một bản riêng. Nếu `settings.json` không phải JSON hợp lệ thì để nguyên và báo lỗi.

Sau đó chạy `/reload-plugins` trong Claude Code, hoặc mở lại `claude`.

## Sửa mod

Plugin được đọc thẳng từ thư mục này, không phải bản sao. Sửa `plugins/chat-history/hooks/register.tsx` rồi chạy `/reload-plugins` là có hiệu lực. Status line đọc lại script mỗi lần vẽ, không cần reload.

Kiểm tra mod:

```
claude plugin validate plugins/chat-history
claude plugin test plugins/chat-history
```

## Lưu ý

- Sidebar nằm bên phải khi bật chế độ toàn màn hình (`export CLAUDE_CODE_NO_FLICKER=1` trong `~/.zshrc`). Không bật thì nó nằm trên ô nhập.
- Sidebar tự mở khi terminal rộng từ khoảng 110–144 cột; hẹp hơn thì gõ `/history-tab`.
- Status line cần `jq`.
