/**
 * Lớp verify file upload — khai báo luật MỘT CHỖ để dùng chung.
 * Hiện chạy client-side trong SourcePanel; khi có backend thật, API route
 * nên import lại các hằng + validateFile này để enforce cùng luật (không tin client).
 *
 * Luật: mỗi file ≤ 10MB, chỉ nhận PDF và XML.
 */

import type { FileKind } from "@/lib/api-client";

/** Kích thước tối đa mỗi file: 10MB (đổi ở đây nếu cần nới/siết). */
export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;

/** Nhãn kích thước tối đa để hiển thị cho người dùng. */
export const MAX_FILE_SIZE_LABEL = "10MB";

/** Các đuôi file được chấp nhận (lowercase, không có dấu chấm). */
export const ACCEPTED_EXTENSIONS = ["pdf", "xml"] as const;

/** Các MIME type hợp lệ tương ứng (dùng cho thuộc tính accept của input). */
export const ACCEPTED_MIME_TYPES = [
  "application/pdf",
  "text/xml",
  "application/xml",
] as const;

/**
 * Giá trị cho thuộc tính `accept` của <input type="file">.
 * Chỉ lọc MỀM ở hộp thoại OS — vẫn phải validate lại vì người dùng có thể
 * chọn "All files". Gộp cả đuôi lẫn MIME để tương thích nhiều trình duyệt/OS.
 */
export const ACCEPT_ATTR = ".pdf,.xml,application/pdf,text/xml,application/xml";

/** Kết quả kiểm tra một file: hợp lệ kèm kind, hoặc bị từ chối kèm lý do. */
export type FileCheck =
  | { ok: true; kind: Extract<FileKind, "pdf" | "xml"> }
  | { ok: false; reason: string };

/** Lấy đuôi file (lowercase, không dấu chấm) từ tên file. */
function extensionOf(name: string): string {
  const parts = name.split(".");
  return parts.length > 1 ? parts.pop()!.toLowerCase() : "";
}

/** Định dạng số byte thành chuỗi MB gọn (vd "12.4 MB"). */
function formatMB(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Kiểm tra một file có hợp lệ để upload hay không.
 *
 * Ưu tiên kiểm theo ĐUÔI TÊN file vì MIME của .xml không ổn định giữa các OS
 * (có thể là text/xml, application/xml hoặc rỗng). Kiểm định dạng trước, size sau.
 *
 * @param file - File người dùng chọn.
 * @returns `{ ok: true, kind }` nếu hợp lệ; `{ ok: false, reason }` nếu bị từ chối.
 */
export function validateFile(file: File): FileCheck {
  const ext = extensionOf(file.name);
  if (!(ACCEPTED_EXTENSIONS as readonly string[]).includes(ext)) {
    return { ok: false, reason: "Sai định dạng (chỉ nhận PDF, XML)" };
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      ok: false,
      reason: `Vượt quá ${MAX_FILE_SIZE_LABEL} (${formatMB(file.size)})`,
    };
  }
  return { ok: true, kind: ext as Extract<FileKind, "pdf" | "xml"> };
}

/** File hợp lệ sau khi verify — kèm File gốc để upload lên gateway. */
export interface AcceptedFile {
  file: File;
  name: string;
  kind: Extract<FileKind, "pdf" | "xml">;
}

/** File bị từ chối kèm lý do để hiển thị. */
export interface RejectedFile {
  name: string;
  reason: string;
}

/**
 * Verify một loạt file, tách thành nhóm hợp lệ và bị từ chối.
 *
 * @param files - Danh sách file từ input (FileList đã chuyển sang mảng).
 * @returns `{ accepted, rejected }` — accepted để thêm vào danh sách nguồn,
 *   rejected để hiển thị lỗi.
 */
export function validateFiles(files: File[]): {
  accepted: AcceptedFile[];
  rejected: RejectedFile[];
} {
  const accepted: AcceptedFile[] = [];
  const rejected: RejectedFile[] = [];

  for (const file of files) {
    const check = validateFile(file);
    if (check.ok) {
      accepted.push({ file, name: file.name, kind: check.kind });
    } else {
      rejected.push({ name: file.name, reason: check.reason });
    }
  }

  return { accepted, rejected };
}
