# Trạng thái tích hợp API Gateway

> Tài liệu này trước đây liệt kê các mock của frontend. **Toàn bộ mock đã được gỡ**
> (route `/api/chat`, `/api/jobs`, `lib/mock-jobs.ts`, `lib/mock-data.ts`, máy trạng thái
> xác nhận client-side). Code hiện ở trạng thái **sẵn sàng cắm API Gateway** — mọi lời
> gọi đi qua [lib/api-client.ts](lib/api-client.ts), mỗi hàm có comment `GATEWAY:` ghi endpoint.

## 1. Cách bật kết nối gateway

1. Khai báo trong `.env.local`:
   ```bash
   NEXT_PUBLIC_API_GATEWAY_URL=https://gateway.cc1.vn/api   # không có "/" cuối
   ```
2. Build lại (`npm run build`) — biến `NEXT_PUBLIC_*` được nhúng lúc build.
3. Gateway cần bật **CORS** cho origin của frontend (browser gọi thẳng gateway,
   không proxy qua Next.js) và chấp nhận header `Authorization: Bearer <accessToken>`.

Khi env **để trống**: mọi hàm trong api-client ném `GatewayNotConfiguredError`
→ UI hiển thị "Chưa cấu hình API Gateway" (toast đỏ / khối lỗi), app không crash.

## 2. Contract endpoint gateway cần cung cấp

| Endpoint | Request | Response | Nơi gọi |
|---|---|---|---|
| `POST /auth/login` | `{ email, password }` | `{ accessToken, user: { id, name, email } }`; 401/403 nếu sai | `auth.ts` (server-side) |
| `GET /conversations` | — | `Conversation[]` | ChatInterface (sidebar lịch sử) |
| `POST /conversations` | `{}` | `Conversation` | nút "Cuộc trò chuyện mới" |
| `GET /conversations/{id}/messages` | — | `Message[]` | bấm vào lịch sử |
| `POST /chat/messages` | `{ conversationId?, message, fileIds, refMessageId }` | `{ ackText, jobId, conversationId }` | gửi tin nhắn |
| `GET /jobs/{id}` | — | `Job` | `useJobPolling` (poll 1.5s tới done/error) |
| `GET /documents` | — | `SourceFile[]` | panel Nguồn tài liệu + trang /documents |
| `POST /documents` | multipart field `file` | `SourceFile` | nút "⊕ Thêm file" |
| `DELETE /documents/{id}` | — | 204 | nút thùng rác |
| `GET /approvals` | — | `ApprovalItem[]` | trang /approvals |
| `POST /approvals/{id}/approve` \| `/reject` | — | `ApprovalItem` (đã cập nhật status) | trang /approvals |

Shape đầy đủ của `Message`/`Job`/`SourceFile`/`Conversation`/`ApprovalItem`:
xem phần Types trong [lib/api-client.ts](lib/api-client.ts).

**Lưu ý cho backend:**
- `POST /chat/messages` phải trả về **ngay** (ack + jobId), xử lý nặng chạy nền —
  frontend polling `GET /jobs/{id}`, ô nhập không khóa.
- Job `done` cần `result.refMessageId` = `refMessageId` của request để card kết quả
  link ngược về tin nhắn yêu cầu gốc.
- Upload: **verify lại phía server** (≤10MB, chỉ PDF/XML) — client đã verify qua
  [lib/file-validation.ts](lib/file-validation.ts) nhưng không được tin client.
  Dùng cùng hằng số trong file đó làm chuẩn.
- Việc hiểu người dùng "Xác nhận" trong hội thoại là trách nhiệm của backend/LLM
  (client đã gỡ hết logic đoán ý định).

## 3. Những gì còn lại KHÔNG phải dữ liệu thật (chấp nhận được)

| Mục | File | Ghi chú |
|---|---|---|
| **Login demo fallback** | [auth.ts](auth.ts) — comment `FALLBACK DEV` | CHỈ chạy khi `NEXT_PUBLIC_API_GATEWAY_URL` trống; tài khoản từ `DEMO_EMAIL`/`DEMO_PASSWORD`. Xóa khối này khi gateway auth ổn định. |
| Câu chào của bot | `GREETING` trong [components/chat/ChatInterface.tsx](components/chat/ChatInterface.tsx) | UI tĩnh, không phải dữ liệu server. |
| Card "Chức năng AI" | `AI_FUNCTIONS` trong [lib/constants.ts](lib/constants.ts) | Config tính năng cố định, bấm chỉ chèn prompt vào ô nhập. |
| Chuông thông báo | [components/layout/Header.tsx](components/layout/Header.tsx) | Chấm đỏ trang trí — chưa nối API notifications (làm sau khi gateway có endpoint). |
| `downloadUrl` kết quả job | do gateway trả trong `Job.result` | Frontend chỉ render link — gateway chịu trách nhiệm URL thật/ký tạm. |

## 4. Checklist còn lại khi gateway lên sóng

1. [ ] Điền `NEXT_PUBLIC_API_GATEWAY_URL` + build lại; test login qua `POST /auth/login`.
2. [ ] Xóa khối `FALLBACK DEV` trong `auth.ts` + 2 biến `DEMO_*` khỏi env.
3. [ ] Điền env Entra ID thật (3 biến `AUTH_MICROSOFT_ENTRA_ID_*`) nếu dùng SSO.
4. [ ] Sinh `AUTH_SECRET` ngẫu nhiên khi deploy (`npx auth secret`).
5. [ ] Nối API notifications cho chuông trên Header (chưa có trong contract).
6. [ ] Cân nhắc refresh token / xử lý 401 từ gateway (hiện 401 sau login chỉ báo lỗi chung).
