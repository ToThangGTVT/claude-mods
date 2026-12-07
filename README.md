# claude-mods

Các mod cá nhân cho Claude Code (bản chạy trong terminal).


<img width="1249" height="840" alt="Screenshot 2026-12-07 at 08 55 14" src="https://github.com/user-attachments/assets/2cd14bf3-a80c-4532-8c81-20ba64780e32" />


| Thư mục | Là gì |
| --- | --- |
| `plugins/chat-history/` | Sidebar "Lịch sử chat": liệt kê tối đa 60 phiên gần nhất của dự án đang mở, bấm một dòng để mở lại phiên đó. Lệnh `/history` mở sidebar. |
| `statusline/statusline.sh` | Status line: model, thư mục, thanh context, thanh giới hạn 5 giờ và 7 ngày (xanh dưới 50%, vàng 50–79%, đỏ từ 80%). |
| `.claude-plugin/marketplace.json` | Biến thư mục này thành một marketplace cục bộ để `claude plugin install` cài từ đây. |

## Cài

```
bash ~/claude-mods/install.sh
```

Script làm ba việc:

1. Gỡ bản cài cũ `chat-history@local-mods` nếu có.
2. Thêm thư mục này làm marketplace `claude-mods` và cài `chat-history` ở cấp user.
3. Đặt `statusLine` trong `~/.claude/settings.json` chạy `statusline/statusline.sh` của dự án này (lưu bản cũ ở `settings.json.bak`).

Sau đó chạy `/reload-plugins` trong Claude Code, hoặc mở lại `claude`.

## Sửa mod

Plugin được đọc thẳng từ thư mục này, không phải bản sao. Sửa `plugins/chat-history/hooks/register.tsx` rồi chạy `/reload-plugins` là có hiệu lực. Status line đọc lại script mỗi lần vẽ, không cần reload.

Kiểm tra mod:

```
claude plugin validate plugins/chat-history
```

## Lưu ý

- Sidebar nằm bên phải khi bật chế độ toàn màn hình (`export CLAUDE_CODE_NO_FLICKER=1` trong `~/.zshrc`). Không bật thì nó nằm trên ô nhập.
- Sidebar tự mở khi terminal rộng từ khoảng 110–144 cột. Hẹp hơn thì gõ `/history`.
- Status line cần `jq`.
