/**
 * API client — TẤT CẢ lời gọi tới API Gateway đi qua file này.
 *
 * Cấu hình qua env NEXT_PUBLIC_API_GATEWAY_URL (vd https://gateway.cc1.vn/api).
 * Chưa khai báo env → mọi hàm ném GatewayNotConfiguredError để UI hiển thị
 * thông báo rõ ràng thay vì fail âm thầm.
 *
 * Mỗi hàm có comment `GATEWAY:` ghi endpoint tương ứng — contract đầy đủ
 * (request/response) xem bảng trong frontend.md.
 */

import { getSession } from "next-auth/react";

/** Base URL của API Gateway; rỗng = chưa cấu hình. */
const GATEWAY_URL = process.env.NEXT_PUBLIC_API_GATEWAY_URL ?? "";

/** Lỗi ném ra khi gọi API mà chưa khai báo NEXT_PUBLIC_API_GATEWAY_URL. */
export class GatewayNotConfiguredError extends Error {
  constructor() {
    super("Chưa cấu hình API Gateway (NEXT_PUBLIC_API_GATEWAY_URL).");
    this.name = "GatewayNotConfiguredError";
  }
}

// ==================== Types (contract với gateway) ====================

/** Trạng thái vòng đời của một job xử lý nền. */
export type JobStatus = "pending" | "processing" | "done" | "error";

/** Kết quả job trả về khi hoàn tất — nhãn riêng + tham chiếu tin nhắn yêu cầu gốc. */
export interface JobResult {
  /** Nhãn hiển thị trên card kết quả, vd "DSHoaDon.xlsx" */
  label: string;
  /** Link tải file kết quả (URL thật hoặc endpoint ký tạm thời từ gateway) */
  downloadUrl: string;
  /** Nội dung bot mô tả kết quả */
  message: string;
  /** id tin nhắn yêu cầu gốc — để card kết quả link ngược về */
  refMessageId: string;
}

/** Job xử lý nền do gateway trả về qua polling GET /jobs/{id}. */
export interface Job {
  id: string;
  status: JobStatus;
  /** Tiến độ 0-100, chỉ có khi status = processing */
  progress?: number;
  result?: JobResult;
  error?: string;
}

/** Một tin nhắn trong hội thoại chat. */
export interface Message {
  id: string;
  role: "user" | "bot";
  content: string;
  /** Danh sách bullet kèm theo (vd tên các file hóa đơn) */
  bullets?: string[];
  /** Chip file đính kèm dưới bubble */
  attachments?: { name: string; kind: FileKind }[];
  /** Kết quả job gắn với tin nhắn này (render JobResultCard) */
  jobResult?: JobResult;
  /** Job đang chạy nền gắn với tin nhắn này (render JobStatusBadge + polling) */
  jobId?: string;
}

/** Loại file nguồn — quyết định icon hiển thị. */
export type FileKind = "pdf" | "xlsx" | "xml";

/** File trong panel Nguồn tài liệu. */
export interface SourceFile {
  id: string;
  name: string;
  kind: FileKind;
  /** Được tick chọn để đưa vào ngữ cảnh chat */
  selected: boolean;
  /** File xử lý lỗi phía server — hiển thị nền đỏ */
  error?: boolean;
}

/** Một cuộc trò chuyện trong sidebar lịch sử. */
export interface Conversation {
  id: string;
  title: string;
}

/** Yêu cầu chờ phê duyệt (trang /approvals). */
export interface ApprovalItem {
  id: string;
  title: string;
  detail: string;
  status: "pending" | "approved" | "rejected";
}

/** Response của POST /chat/messages: bot ack ngay + jobId để polling. */
export interface SendMessageResponse {
  ackText: string;
  jobId: string;
  /** id hội thoại (gateway tạo mới nếu request không gửi conversationId) */
  conversationId: string;
}

// ==================== Helper ====================

/**
 * Fetch tới gateway kèm Bearer token từ session Auth.js.
 * Chỉ gọi được từ CLIENT component (dùng getSession của next-auth/react).
 *
 * @param path - Đường dẫn bắt đầu bằng "/", vd "/documents".
 * @param init - RequestInit tùy chọn (method, body...).
 * @returns Response JSON đã parse (hoặc undefined nếu 204 No Content).
 * @throws {GatewayNotConfiguredError} Khi chưa khai báo env gateway.
 * @throws {Error} Khi gateway trả về status khác 2xx.
 */
async function gatewayFetch<T>(path: string, init?: RequestInit): Promise<T> {
  if (!GATEWAY_URL) throw new GatewayNotConfiguredError();

  const session = await getSession();
  const headers = new Headers(init?.headers);
  if (session?.accessToken) {
    headers.set("Authorization", `Bearer ${session.accessToken}`);
  }

  const res = await fetch(`${GATEWAY_URL}${path}`, { ...init, headers });
  if (!res.ok) {
    throw new Error(`Gateway trả lỗi ${res.status} khi gọi ${path}`);
  }
  // 204 No Content (vd DELETE) không có body để parse
  if (res.status === 204) return undefined as T;
  return res.json();
}

// ==================== Auth ====================

/**
 * Đăng nhập bằng email/mật khẩu qua gateway — được auth.ts gọi SERVER-SIDE
 * trong authorize() nên dùng fetch trực tiếp, không dùng gatewayFetch (chưa có session).
 *
 * GATEWAY: POST /auth/login  { email, password } → { accessToken, user }
 *
 * @returns accessToken + thông tin user, hoặc null nếu sai thông tin đăng nhập.
 * @throws {GatewayNotConfiguredError} Khi chưa khai báo env gateway.
 */
export async function login(
  email: string,
  password: string
): Promise<{ accessToken: string; user: { id: string; name: string; email: string } } | null> {
  if (!GATEWAY_URL) throw new GatewayNotConfiguredError();

  const res = await fetch(`${GATEWAY_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  // 401/403 = sai thông tin đăng nhập — trả null để Auth.js báo CredentialsSignin
  if (res.status === 401 || res.status === 403) return null;
  if (!res.ok) throw new Error(`Gateway trả lỗi ${res.status} khi đăng nhập`);
  return res.json();
}

// ==================== Conversations ====================

/**
 * Lấy danh sách cuộc trò chuyện cho sidebar lịch sử.
 * GATEWAY: GET /conversations → Conversation[]
 */
export async function getConversations(): Promise<Conversation[]> {
  return gatewayFetch<Conversation[]>("/conversations");
}

/**
 * Tạo cuộc trò chuyện mới.
 * GATEWAY: POST /conversations → Conversation
 */
export async function createConversation(): Promise<Conversation> {
  return gatewayFetch<Conversation>("/conversations", { method: "POST" });
}

/**
 * Lấy toàn bộ tin nhắn của một cuộc trò chuyện.
 * GATEWAY: GET /conversations/{id}/messages → Message[]
 */
export async function getMessages(conversationId: string): Promise<Message[]> {
  return gatewayFetch<Message[]>(`/conversations/${conversationId}/messages`);
}

// ==================== Chat ====================

/**
 * Gửi tin nhắn chat lên gateway; gateway trả ack ngay + jobId để polling
 * (ô nhập không bị khóa trong lúc job chạy).
 *
 * GATEWAY: POST /chat/messages  { conversationId?, message, fileIds, refMessageId }
 *          → { ackText, jobId, conversationId }
 *
 * @param message - Nội dung người dùng nhập.
 * @param fileIds - id các file nguồn đang được tick chọn (ngữ cảnh xử lý).
 * @param refMessageId - id tin nhắn user gốc để kết quả job link ngược về.
 * @param conversationId - id hội thoại hiện tại; bỏ trống để gateway tạo mới.
 */
export async function sendMessage(
  message: string,
  fileIds: string[] = [],
  refMessageId = "",
  conversationId?: string
): Promise<SendMessageResponse> {
  return gatewayFetch<SendMessageResponse>("/chat/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ conversationId, message, fileIds, refMessageId }),
  });
}

// ==================== Jobs ====================

/**
 * Lấy trạng thái hiện tại của một job (dùng cho polling useJobPolling).
 * GATEWAY: GET /jobs/{id} → Job
 */
export async function getJob(jobId: string): Promise<Job> {
  return gatewayFetch<Job>(`/jobs/${jobId}`);
}

// ==================== Documents ====================

/**
 * Lấy danh sách file nguồn tài liệu của người dùng.
 * GATEWAY: GET /documents → SourceFile[]
 */
export async function getDocuments(): Promise<SourceFile[]> {
  return gatewayFetch<SourceFile[]>("/documents");
}

/**
 * Upload một file (đã qua verify client-side ≤10MB, PDF/XML — lib/file-validation.ts).
 * Gateway PHẢI verify lại cùng luật, không tin client.
 *
 * GATEWAY: POST /documents  (multipart, field "file") → SourceFile
 */
export async function uploadDocument(file: File): Promise<SourceFile> {
  const form = new FormData();
  form.append("file", file);
  // Không set Content-Type — browser tự thêm boundary cho multipart
  return gatewayFetch<SourceFile>("/documents", { method: "POST", body: form });
}

/**
 * Xóa một file khỏi nguồn tài liệu.
 * GATEWAY: DELETE /documents/{id} → 204
 */
export async function deleteDocument(id: string): Promise<void> {
  await gatewayFetch<void>(`/documents/${id}`, { method: "DELETE" });
}

// ==================== Approvals ====================

/**
 * Lấy danh sách yêu cầu chờ phê duyệt.
 * GATEWAY: GET /approvals → ApprovalItem[]
 */
export async function getApprovals(): Promise<ApprovalItem[]> {
  return gatewayFetch<ApprovalItem[]>("/approvals");
}

/**
 * Xác nhận hoặc từ chối một yêu cầu.
 * GATEWAY: POST /approvals/{id}/approve | /approvals/{id}/reject → ApprovalItem
 */
export async function decideApproval(
  id: string,
  decision: "approve" | "reject"
): Promise<ApprovalItem> {
  return gatewayFetch<ApprovalItem>(`/approvals/${id}/${decision}`, { method: "POST" });
}
