# CC1 Chat — Frontend

Giao diện Next.js 15 (App Router) cho trợ lý AI của CC1: đăng nhập (email/mật khẩu + Microsoft Entra ID, không có đăng ký) và màn hình chat 3 cột với luồng job chạy nền (polling, ô nhập không bị khóa).

## Chạy dự án

```bash
npm install
npm run dev   # http://localhost:3000
```

**Logo:** copy file logo CC1 vào `public/logo.png` (code đã tham chiếu sẵn; chưa có file thì hiển thị chữ "CC1" thay thế).

## Đăng nhập

- **Tài khoản demo (mock):** `demo@cc1.vn` / `Cc1@2026` — đổi qua `DEMO_EMAIL`, `DEMO_PASSWORD` trong `.env.local`. TODO: thay bằng API backend thật trong `auth.ts`.
- **Microsoft Entra ID:** điền đủ 3 biến `AUTH_MICROSOFT_ENTRA_ID_ID/SECRET/ISSUER` trong `.env.local` (lấy từ Azure Portal → App registrations) — provider chỉ được bật khi đủ cả 3; chưa cấu hình thì bấm nút Microsoft sẽ ra trang lỗi.
- Tạo file env: `cp .env.local.example .env.local` và sinh `AUTH_SECRET` bằng `npx auth secret`.

## Mock để test chat

- Luồng xác nhận qua CHAT: bot hỏi lại yêu cầu → người dùng nhắn **"Xác nhận"** thì job mới chạy (không có nút xác nhận).
- `POST /api/chat` — trả ack + `jobId` ngay lập tức.
- `GET /api/jobs/{id}` — trạng thái theo thời gian: 0–2s `pending` → 2–6s `processing` (kèm `%`) → sau 6s `done` kèm kết quả `DSHoaDon.xlsx`.
- `lib/hooks/useJobPolling.ts` poll mỗi 1.5s (thay cho WebSocket).
- Dữ liệu sidebar/hội thoại mẫu: `lib/mock-data.ts`.

**Chi tiết toàn bộ mock + cách thay thế khi nối backend thật: xem [frontend-mock.md](frontend-mock.md).**

## Cấu trúc chính

```
app/
├── (auth)/login/              # trang đăng nhập
├── (dashboard)/               # chat chính + documents/ + approvals/ (guard session)
└── api/                       # auth NextAuth + mock chat/jobs
components/
├── chat/                      # ChatInterface, MessageList, MessageInput, JobResultCard
├── jobs/JobStatusBadge.tsx
├── approvals/ApprovalUI.tsx
├── layout/                    # Sidebar, SourcePanel, FunctionPanel, Header
└── ui/Toast.tsx
lib/
├── api-client.ts              # fetch wrapper + types
├── mock-data.ts / mock-jobs.ts
└── hooks/                     # useAuth, useJobPolling
auth.ts / middleware.ts        # Auth.js v5 + route guard
```
