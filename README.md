# CC1 Chat — Frontend

Giao diện Next.js 15 (App Router) cho trợ lý AI của CC1: đăng nhập (email/mật khẩu + Microsoft Entra ID, không có đăng ký) và màn hình chat 3 cột với luồng job chạy nền (polling, ô nhập không bị khóa). Toàn bộ dữ liệu lấy từ **API Gateway** — không còn mock trong code.

## Chạy dự án

```bash
npm install
npm run dev   # http://localhost:3000
```

**Logo:** copy file logo CC1 vào `public/logo.png` (code đã tham chiếu sẵn; chưa có file thì hiển thị chữ "CC1" thay thế).

## Kết nối API Gateway

- Khai báo `NEXT_PUBLIC_API_GATEWAY_URL` trong `.env.local` rồi **build lại** — mọi lời gọi (chat, jobs, documents, approvals, login) đi thẳng từ browser tới gateway kèm `Authorization: Bearer <accessToken>`.
- Để trống biến này: app vẫn chạy để dev UI — login dùng tài khoản demo, các màn hình dữ liệu báo "Chưa cấu hình API Gateway".
- **Contract endpoint đầy đủ + checklist tích hợp: xem [frontend-mock.md](frontend-mock.md).**

## Đăng nhập

- **Qua gateway:** `POST /auth/login` (khi đã khai báo `NEXT_PUBLIC_API_GATEWAY_URL`).
- **Fallback dev (khi CHƯA có gateway):** tài khoản demo từ `DEMO_EMAIL`/`DEMO_PASSWORD` trong `.env.local` — xóa khối `FALLBACK DEV` trong `auth.ts` khi gateway ổn định.
- **Microsoft Entra ID:** điền đủ 3 biến `AUTH_MICROSOFT_ENTRA_ID_ID/SECRET/ISSUER` trong `.env.local` (lấy từ Azure Portal → App registrations) — provider chỉ được bật khi đủ cả 3; chưa cấu hình thì bấm nút Microsoft sẽ ra trang lỗi.
- Tạo file env: `cp .env.local.example .env.local` và sinh `AUTH_SECRET` bằng `npx auth secret`.

## Cấu trúc chính

```
app/
├── (auth)/login/              # trang đăng nhập
├── (dashboard)/               # chat chính + documents/ + approvals/ (guard session)
└── api/auth/                  # route NextAuth (route API duy nhất)
components/
├── chat/                      # ChatInterface, MessageList, MessageInput, JobResultCard
├── jobs/JobStatusBadge.tsx
├── approvals/ApprovalUI.tsx
├── layout/                    # Sidebar, SourcePanel, FunctionPanel, Header
└── ui/Toast.tsx
lib/
├── api-client.ts              # mọi lời gọi gateway + types (comment GATEWAY: <endpoint>)
├── file-validation.ts         # verify upload ≤10MB, PDF/XML
├── constants.ts               # config UI tĩnh (card Chức năng AI)
└── hooks/                     # useAuth, useJobPolling
types/next-auth.d.ts           # thêm accessToken vào Session/JWT
auth.ts / middleware.ts        # Auth.js v5 + route guard
```
