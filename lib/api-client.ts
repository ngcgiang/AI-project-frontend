/**
 * API client — fetch wrapper cho toàn bộ lời gọi từ frontend.
 * Hiện trỏ tới các mock route nội bộ (/api/chat, /api/jobs/[id]);
 * khi có backend thật chỉ cần đổi BASE_URL và giữ nguyên interface.
 */

/** Trạng thái vòng đời của một job xử lý nền. */
export type JobStatus = "pending" | "processing" | "done" | "error";

/** Kết quả job trả về khi hoàn tất — nhãn riêng + tham chiếu tin nhắn yêu cầu gốc. */
export interface JobResult {
  /** Nhãn hiển thị trên card kết quả, vd "DSHoaDon.xlsx" */
  label: string;
  /** Link tải file kết quả (mock: "#") */
  downloadUrl: string;
  /** Nội dung bot mô tả kết quả */
  message: string;
  /** id tin nhắn yêu cầu gốc — để card kết quả link ngược về */
  refMessageId: string;
}

/** Job xử lý nền do backend trả về qua polling. */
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
  /** File xử lý lỗi — hiển thị nền đỏ */
  error?: boolean;
}

/** Response của POST /api/chat: bot ack ngay + jobId để polling. */
export interface SendMessageResponse {
  ackText: string;
  jobId: string;
}

/**
 * Gửi tin nhắn chat lên server (mock).
 *
 * @param message - Nội dung người dùng nhập.
 * @param fileIds - id các file nguồn đang được tick chọn.
 * @param refMessageId - id tin nhắn user gốc để kết quả job link ngược về.
 * @returns Ack text hiển thị ngay + jobId để bắt đầu polling.
 * @throws {Error} Khi server trả về status khác 2xx.
 */
export async function sendMessage(
  message: string,
  fileIds: string[] = [],
  refMessageId = ""
): Promise<SendMessageResponse> {
  const res = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, fileIds, refMessageId }),
  });
  if (!res.ok) throw new Error(`Gửi tin nhắn thất bại (HTTP ${res.status})`);
  return res.json();
}

/**
 * Lấy trạng thái hiện tại của một job (dùng cho polling).
 *
 * @param jobId - id job do sendMessage trả về.
 * @returns Job kèm status/progress/result.
 * @throws {Error} Khi job không tồn tại hoặc server lỗi.
 */
export async function getJob(jobId: string): Promise<Job> {
  const res = await fetch(`/api/jobs/${jobId}`);
  if (!res.ok) throw new Error(`Không lấy được job ${jobId} (HTTP ${res.status})`);
  return res.json();
}
