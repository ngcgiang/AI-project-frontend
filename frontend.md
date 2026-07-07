# Hướng dẫn tiếp cận source code CC1 Chat Frontend

Tài liệu này giúp bạn (hoặc AI agent khác) hiểu nhanh kiến trúc, luồng dữ liệu và quy ước của project trước khi sửa/mở rộng code. Muốn biết đoạn nào đang mock và cách thay bằng backend thật → xem [frontend-mock.md](frontend-mock.md).

## 1. Stack & lý do chọn

| Thành phần | Version | Vai trò |
|---|---|---|
| Next.js (App Router) | 15.5.20 | Routing, server components, API routes, middleware |
| React | 19.2.7 | UI |
| Auth.js (next-auth) | 5.0.0-beta.31 | Đăng nhập Credentials + Microsoft Entra ID |
| Tailwind CSS | 4.3.2 | Styling qua `@theme` trong `app/globals.css` |
| lucide-react | 1.23.0 | Icon |
| TypeScript | 5.9.3 | Toàn bộ code là `.ts`/`.tsx`, không có file `.js` nguồn |

Không dùng state management library (Redux/Zustand) — toàn bộ state chat sống trong `useState` của `ChatInterface`, vì scope hiện tại (1 conversation, mock data) chưa cần đến global store. Khi nối backend thật và có nhiều nguồn dữ liệu (nhiều cuộc hội thoại, cache), cân nhắc React Query/SWR thay vì tự viết fetch + state tay.

## 2. Bản đồ thư mục — đọc theo thứ tự này

```
auth.ts                  # 1. Cấu hình đăng nhập — ĐỌC ĐẦU TIÊN nếu đụng tới auth
middleware.ts             # 2. Chặn route theo session — chạy TRƯỚC mọi page
app/
├── layout.tsx            # 3. Root layout: bọc SessionProvider
├── globals.css           # Bảng màu CC1 (--color-cc1, --color-bubble...)
├── (auth)/login/         # Route group KHÔNG đi qua middleware nếu đã có session
├── (dashboard)/           # 4. Route group được middleware bảo vệ
│   ├── layout.tsx         #    Guard session phía server (redirect nếu chưa login)
│   ├── page.tsx           #    = "/" → render <ChatInterface />
│   ├── documents/page.tsx
│   └── approvals/page.tsx
└── api/
    ├── auth/[...nextauth]/route.ts   # re-export handlers từ auth.ts
    ├── chat/route.ts                 # MOCK — xem frontend-mock.md §2.1
    └── jobs/[id]/route.ts            # MOCK — xem frontend-mock.md §2.2
components/
├── chat/          # 5. TIM của app — đọc ChatInterface.tsx trước
├── jobs/          # JobStatusBadge — hiển thị trạng thái job đang chạy
├── approvals/     # ApprovalUI — CHỈ dùng ở trang /approvals, KHÔNG dùng trong chat
├── layout/        # Sidebar, SourcePanel, FunctionPanel, Header — khung 3 cột
└── ui/            # Toast — component dùng chung, không chứa logic nghiệp vụ
lib/
├── api-client.ts     # 6. TẤT CẢ type + hàm gọi mạng đều khai báo ở đây
├── file-validation.ts # Lớp verify file upload (≤10MB, PDF/XML) — dùng chung client + (sau này) backend
├── mock-data.ts      # Dữ liệu mẫu (lịch sử chat, file nguồn, tin nhắn mở đầu)
├── mock-jobs.ts      # Kho job mock dùng chung giữa 2 route /api/chat và /api/jobs
└── hooks/
    ├── useAuth.ts        # Wrap useSession — luôn dùng hook này, không gọi useSession trực tiếp
    └── useJobPolling.ts  # Polling job — luôn dùng hook này khi cần theo dõi 1 job
```

**Quy tắc định vị file nhanh:** UI thuần (không state) → `components/ui`. Có state riêng nhưng dùng lại được ở nhiều trang → `components/<domain>`. Chỉ dùng ở 1 trang → khai báo ngay trong `page.tsx` đó (xem `MOCK_APPROVALS` trong `approvals/page.tsx`).

## 3. Luồng dữ liệu chat — sơ đồ tổng quan

```
ChatInterface (state: messages, files, draft, awaitingConfirm)
   │
   ├─ Sidebar ── SourcePanel        (props xuống, callback lên: toggle/delete/add file)
   ├─ Header                        (đọc useAuth() độc lập, không nhận props)
   ├─ MessageList                   (render messages; job đang chạy → JobWatcher nội bộ)
   │     └─ JobWatcher → useJobPolling(jobId) → GET /api/jobs/{id} mỗi 1.5s
   │           └─ khi done/error → callback onJobDone(messageId, job) chạy NGƯỢC lên ChatInterface
   ├─ MessageInput                  (controlled bởi draft/onDraftChange — để FunctionPanel chèn được prompt)
   └─ FunctionPanel                 (bấm card → onSelect(prompt) → setDraft(prompt))
```

**Điểm quan trọng khi sửa code ở đây:**
- `messages` là **nguồn sự thật duy nhất**. Một tin nhắn có `jobId` mà chưa có `jobResult` thì `MessageList` tự động render `JobWatcher` (badge polling) thay vì bubble thường — xem điều kiện đầu hàm `.map()` trong [MessageList.tsx](components/chat/MessageList.tsx).
- Xác nhận là **tin nhắn**, không phải nút. Cờ `awaitingConfirm` + hàm `isConfirmText()` trong `ChatInterface.tsx` là state machine 2 bước (mock). Khi nối LLM thật, xóa cả hai — server sẽ tự hiểu ngữ cảnh.
- Callback luôn đi **props xuống, event lên** (unidirectional): `ChatInterface` giữ state, con chỉ nhận data + gọi callback, không tự ý gọi API. Ngoại lệ: `Header` tự gọi `useAuth()` vì đăng xuất là hành động độc lập với luồng chat.

## 4. Auth — 2 lớp bảo vệ

1. **`middleware.ts`** (Edge runtime, chạy trước mọi request trừ static/api): dùng `auth()` làm middleware, redirect `/login` nếu chưa có session, redirect `/` nếu đã login mà vào `/login`.
2. **`app/(dashboard)/layout.tsx`** (Server Component): gọi lại `auth()` phía server, `redirect("/login")` nếu không có session — phòng trường hợp middleware bị bypass hoặc cache.

Cả 2 đều đọc từ `auth()` export trong [auth.ts](auth.ts) — không tạo thêm cách check session khác. Muốn lấy session ở client component → dùng `useAuth()` (wrap `useSession`), không import `next-auth/react` trực tiếp trong component nghiệp vụ.

**Bẫy đã gặp khi build/chạy thật (`next start`):**
- Thiếu `trustHost: true` trong `NextAuth()` → lỗi `UntrustedHost` khiến `auth()` trả sai, làm redirect bị đảo ngược.
- Provider `MicrosoftEntraID` thiếu `issuer` → lỗi `InvalidEndpoints` làm hỏng **mọi** lời gọi `auth()` toàn app. Vì vậy provider chỉ được đăng ký khi đủ cả 3 biến env (xem `auth.ts`).
- Nếu sau này sửa `auth.ts`, luôn test lại bằng `npm run build && npm start` (không chỉ `npm run dev`) — vài lỗi Auth.js chỉ lộ ra ở production mode.

## 5. Quy ước code cần giữ khi thêm tính năng

- **Comment tiếng Việt, giải thích "tại sao"** không lặp lại code (theo skill `comment` của repo). Mọi hàm nghiệp vụ (không phải component thuần trivial) nên có 1 dòng docstring JSDoc phía trên.
- **Pin version cứng** trong `package.json` — không `^`/`~`. Xem `dependency-versions` skill trước khi thêm package mới.
- **Type dùng chung khai báo trong `lib/api-client.ts`** (`Message`, `Job`, `SourceFile`, `FileKind`...) — component import từ đó, không tự định nghĩa type trùng lặp.
- **Màu sắc dùng token trong `app/globals.css`** (`bg-cc1`, `text-cc1`, `bg-cc1-light`, `bg-bubble`, `bg-surface`) thay vì hex trực tiếp trong className, để đổi theme chỉ sửa 1 chỗ.
- **`"use client"` chỉ khi cần** — `app/(dashboard)/layout.tsx` là Server Component (gọi `auth()` trực tiếp); các trang con dùng state/hook thì mới đánh dấu client.

## 6. Việc cần làm khi mở rộng — vài kịch bản thường gặp

| Muốn làm gì | Sửa ở đâu |
|---|---|
| Đổi luật verify file (giới hạn size, định dạng nhận) | `lib/file-validation.ts` — sửa hằng `MAX_FILE_SIZE_BYTES`/`ACCEPTED_EXTENSIONS`/`ACCEPTED_MIME_TYPES` (1 chỗ, client + backend dùng chung) |
| Thêm loại file mới (vd `.docx`) | `FileKind` trong `lib/api-client.ts` + `ACCEPTED_EXTENSIONS`/`ACCEPTED_MIME_TYPES` trong `lib/file-validation.ts` + `FileIcon`/`AttachmentIcon` ở `SourcePanel.tsx` và `MessageList.tsx` |
| Thêm 1 card chức năng AI mới | `AI_FUNCTIONS` trong `lib/mock-data.ts` + map icon trong `FUNCTION_ICONS` (`FunctionPanel.tsx`) |
| Đổi cách tính trạng thái job mock (thời gian, %) | `PENDING_UNTIL_MS`/`DONE_AFTER_MS` trong `lib/mock-jobs.ts` |
| Nối API thật cho chat | Sửa `sendMessage()`/`getJob()` trong `lib/api-client.ts`, xóa `app/api/chat`, `app/api/jobs`, `lib/mock-jobs.ts` — xem checklist đầy đủ ở `frontend-mock.md` §8 |
| Thêm trang mới cần đăng nhập | Đặt trong `app/(dashboard)/` — tự động được `middleware.ts` + layout guard bảo vệ, không cần tự viết check session |
| Đổi bảng màu thương hiệu | Chỉ sửa `@theme` trong `app/globals.css` |

## 7. Lệnh hay dùng

```bash
npm run dev      # dev server, hot reload
npm run build    # build production — BẮT BUỘC chạy trước khi verify thay đổi liên quan auth/middleware
npm start        # chạy bản build — một số lỗi Auth.js chỉ lộ ở đây, không lộ ở dev
```

## 8. Tài liệu liên quan

- [frontend-mock.md](frontend-mock.md) — danh sách đầy đủ mock + checklist nối backend thật.
- [README.md](README.md) — hướng dẫn chạy nhanh, biến môi trường.
