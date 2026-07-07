# Danh sách MOCK trong frontend & hướng thay thế khi làm thật

Tài liệu này liệt kê **tất cả các đoạn mock** đang chạy trong project, vị trí file, cách chúng hoạt động, và việc cần làm khi nối backend thật. Nguyên tắc chung: mọi lời gọi mạng đều đi qua [lib/api-client.ts](lib/api-client.ts) — khi có backend thật, đây là điểm sửa chính; các component không cần đổi.

## 1. Đăng nhập

### 1.1. Email/mật khẩu (Credentials) — MOCK
- **File:** [auth.ts](auth.ts), hàm `authorize()` của provider `Credentials`.
- **Đang mock:** so khớp cứng với env `DEMO_EMAIL` / `DEMO_PASSWORD` (mặc định `demo@cc1.vn` / `Cc1@2026`, khai báo trong `.env.local`). Không gọi server nào cả.
- **Khi làm thật:** trong `authorize()`, gọi API đăng nhập của backend (vd `POST {BACKEND}/auth/login` với email/password), nhận về user + token; trả object user (kèm token nếu cần) để Auth.js đưa vào JWT. Nên thêm callback `jwt`/`session` trong `NextAuth()` để gắn `accessToken` vào session, rồi `api-client` đọc token đó gắn vào header `Authorization`.

### 1.2. Microsoft Entra ID — THẬT nhưng đang tắt theo điều kiện env
- **File:** [auth.ts](auth.ts) — provider `MicrosoftEntraID` chỉ được đăng ký khi **đủ cả 3 biến** `AUTH_MICROSOFT_ENTRA_ID_ID`, `AUTH_MICROSOFT_ENTRA_ID_SECRET`, `AUTH_MICROSOFT_ENTRA_ID_ISSUER` trong `.env.local`.
- **Lý do:** provider thiếu `issuer` sẽ ném lỗi `InvalidEndpoints` làm hỏng **mọi** lời gọi `auth()` (kể cả middleware → sai redirect toàn app).
- **Khi làm thật:** đăng ký app trên Azure Portal → App registrations, điền 3 biến env (issuer dạng `https://login.microsoftonline.com/<tenant-id>/v2.0`), khai báo Redirect URI `{origin}/api/auth/callback/microsoft-entra-id`. Không cần sửa code.
- **Lưu ý:** nút "Đăng nhập với Microsoft" ở [app/(auth)/login/page.tsx](app/(auth)/login/page.tsx) luôn hiển thị; khi chưa cấu hình env, bấm vào sẽ ra trang lỗi của Auth.js.

## 2. API chat & job (toàn bộ là mock nội bộ Next.js)

### 2.1. `POST /api/chat` — MOCK
- **File:** [app/api/chat/route.ts](app/api/chat/route.ts)
- **Đang mock:** nhận `{ message, fileIds, refMessageId }`, **bỏ qua nội dung**, luôn tạo 1 job mới và trả ngay `{ ackText: "Tôi đã nhận được yêu cầu...", jobId }`.
- **Khi làm thật:** xóa route này; sửa `sendMessage()` trong [lib/api-client.ts](lib/api-client.ts) trỏ về endpoint backend thật (vd `POST {BACKEND}/chat/messages`). Giữ nguyên contract `{ ackText, jobId }` thì UI không phải đổi.

### 2.2. `GET /api/jobs/{id}` — MOCK
- **Files:** [app/api/jobs/[id]/route.ts](app/api/jobs/[id]/route.ts) + [lib/mock-jobs.ts](lib/mock-jobs.ts)
- **Đang mock:** trạng thái job suy ra từ **thời gian trôi qua** kể từ lúc tạo: 0–2s `pending` → 2–6s `processing` (progress 0→100% tuyến tính) → sau 6s `done` với kết quả cứng `DSHoaDon.xlsx` (`downloadUrl: "#"`). Job lưu trong `Map` trên `globalThis` (mất khi restart server).
- **Khi làm thật:** xóa cả 2 file; sửa `getJob()` trong `api-client.ts` trỏ về `GET {BACKEND}/jobs/{id}`. Backend cần trả đúng shape `Job` ([lib/api-client.ts](lib/api-client.ts)): `{ id, status: pending|processing|done|error, progress?, result?: { label, downloadUrl, message, refMessageId }, error? }`.

### 2.3. Polling — cơ chế THẬT, giữ nguyên
- **File:** [lib/hooks/useJobPolling.ts](lib/hooks/useJobPolling.ts) — poll mỗi **1.5s** (hằng `POLL_INTERVAL_MS`), tự dừng khi `done`/`error`/unmount. Đây là thiết kế chủ đích (polling thay WebSocket), khi làm thật chỉ cân nhắc chỉnh interval hoặc thêm backoff khi lỗi mạng (hiện tại gặp lỗi là **dừng hẳn**, không retry).

## 3. Luồng hội thoại trong ChatInterface

### 3.1. Xác nhận bằng CHAT (không có nút) — MOCK
- **File:** [components/chat/ChatInterface.tsx](components/chat/ChatInterface.tsx)
- **Đang mock:** máy trạng thái 2 bước phía client:
  1. Người dùng nhắn yêu cầu bất kỳ → bot hỏi lại kèm bullet danh sách file đang tick chọn, đặt cờ `awaitingConfirm = true`.
  2. Người dùng nhắn câu khớp `isConfirmText()` (từ khóa: "xác nhận", "đồng ý", "ok", "yes", "có"...) → mới gọi `POST /api/chat` tạo job.
- Kịch bản mở đầu ([lib/mock-data.ts](lib/mock-data.ts) — `MOCK_INITIAL_MESSAGES`) kết thúc ở câu hỏi của bot nên `awaitingConfirm` khởi tạo `true`: mở app nhắn "Xác nhận" là chạy job ngay.
- **Khi làm thật:** xóa `isConfirmText()` + cờ `awaitingConfirm` — việc hiểu người dùng đã xác nhận hay chưa là của backend/LLM. Client chỉ cần: gửi mọi tin nhắn lên server, render câu trả lời; nếu response có `jobId` thì gắn tin giữ chỗ + polling như hiện tại.

### 3.2. Tin nhắn khởi tạo, lịch sử trò chuyện — MOCK
- **File:** [lib/mock-data.ts](lib/mock-data.ts)
- `MOCK_INITIAL_MESSAGES`: 3 tin chào/kịch bản Frame 1. Thật: load tin nhắn của conversation từ backend.
- `MOCK_CHAT_HISTORY` ("Tra cứu quý 3", "Báo cáo thuế"): danh sách tĩnh; bấm vào chỉ đổi highlight, **không load hội thoại**. Thật: `GET /conversations` cho sidebar, `GET /conversations/{id}/messages` khi bấm; nút "Cuộc trò chuyện mới" gọi `POST /conversations`.

## 4. Nguồn tài liệu (file)

- **Files:** [components/layout/SourcePanel.tsx](components/layout/SourcePanel.tsx), [lib/file-validation.ts](lib/file-validation.ts), `handleAddFile/handleRejectFiles/handleDeleteFile/handleToggleFile` trong [components/chat/ChatInterface.tsx](components/chat/ChatInterface.tsx), dữ liệu `MOCK_SOURCE_FILES` trong [lib/mock-data.ts](lib/mock-data.ts).
- **Đang mock:**
  - Danh sách file khởi tạo là dữ liệu tĩnh (HoaDon_01→04, DSHoaDon.xlsx; HoaDon_04 gắn cờ `error: true` để demo trạng thái lỗi nền đỏ).
  - "⊕ Thêm file" chỉ đọc **tên file** từ hộp thoại rồi thêm vào state — **không upload byte nào**.
  - Xóa/tick chọn chỉ đổi state cục bộ; `fileIds` được truyền vào `sendMessage()` nhưng mock server bỏ qua.
- **Verify file (THẬT, client-side):** file chọn được kiểm qua [lib/file-validation.ts](lib/file-validation.ts) trước khi thêm — **≤ 10MB** và **chỉ PDF/XML** (`validateFile`/`validateFiles`). File hợp lệ vào danh sách + toast xanh; file bị từ chối liệt kê inline dưới nút "Thêm file" + toast đỏ. Input có `accept={ACCEPT_ATTR}` để lọc mềm ở hộp thoại OS.
- **Khi làm thật:**
  - Upload qua `POST {BACKEND}/documents` (multipart), hiển thị tiến độ; xóa gọi `DELETE /documents/{id}`; danh sách load từ `GET /documents`; cờ `error` lấy từ trạng thái xử lý phía server; `fileIds` tick chọn gửi kèm tin nhắn để backend biết ngữ cảnh.
  - **BẮT BUỘC verify lại phía backend cùng luật** (≤10MB, PDF/XML) — không tin client. Nên import lại các hằng + `validateFile` từ `lib/file-validation.ts` vào API route/backend để dùng chung một nguồn luật; đổi giới hạn chỉ sửa hằng trong file đó.

## 5. Thông báo (toast, chuông)

- **Toast góc dưới phải** "Đã tải 3 tệp tin thành công.": hiển thị cứng khi mở trang chat (state khởi tạo trong `ChatInterface`), tự ẩn sau 5s; thêm file mới cũng bật lại. Thật: chỉ bật sau khi upload thành công thật.
- **Toast trên giữa** "Đã xử lý xong file...": bật khi job mock chuyển `done`. Cơ chế giữ nguyên khi làm thật.
- **Chuông + chấm đỏ** ([components/layout/Header.tsx](components/layout/Header.tsx)): thuần trang trí, không có danh sách thông báo. Thật: nối API notifications.

## 6. Kết quả job & tải file

- **File:** [components/chat/JobResultCard.tsx](components/chat/JobResultCard.tsx)
- **Đang mock:** chip `DSHoaDon.xlsx` có `downloadUrl: "#"` (bấm không tải gì); link "Xem yêu cầu gốc" cuộn về tin nhắn gốc là chức năng thật, giữ nguyên.
- **Khi làm thật:** backend trả `downloadUrl` là URL file thật (hoặc endpoint ký tạm thời) trong `Job.result`.

## 7. Trang phụ

- **[app/(dashboard)/documents/page.tsx](app/(dashboard)/documents/page.tsx):** bảng đọc thẳng `MOCK_SOURCE_FILES`. Thật: fetch `GET /documents`.
- **[app/(dashboard)/approvals/page.tsx](app/(dashboard)/approvals/page.tsx):** danh sách `MOCK_APPROVALS` khai báo ngay trong file, Xác nhận/Từ chối chỉ đổi state cục bộ (dùng component [components/approvals/ApprovalUI.tsx](components/approvals/ApprovalUI.tsx) — component này KHÔNG còn xuất hiện trong luồng chat). Thật: `GET /approvals`, `POST /approvals/{id}/approve|reject`.

## 8. Checklist khi nối backend thật

1. [ ] `auth.ts`: thay `authorize()` mock bằng gọi API login; thêm callback `jwt`/`session` gắn `accessToken`.
2. [ ] Điền env Entra ID thật (3 biến) — không cần sửa code.
3. [ ] `lib/api-client.ts`: thêm `BASE_URL` backend + header `Authorization`; trỏ `sendMessage()`/`getJob()` về endpoint thật.
4. [ ] Xóa `app/api/chat/`, `app/api/jobs/`, `lib/mock-jobs.ts`.
5. [ ] Xóa `isConfirmText()` + `awaitingConfirm` trong `ChatInterface` (server quyết định luồng xác nhận).
6. [ ] Thay `lib/mock-data.ts` bằng fetch: conversations, messages, documents.
7. [ ] Upload file thật trong `SourcePanel`/`handleAddFile` (multipart + tiến độ).
8. [ ] Verify file phía backend dùng lại `lib/file-validation.ts` (≤10MB, PDF/XML) — không tin client.
9. [ ] Nối notifications cho chuông + toast upload.
10. [ ] Kiểm tra lại `AUTH_SECRET` sinh ngẫu nhiên khi deploy (`npx auth secret`).
