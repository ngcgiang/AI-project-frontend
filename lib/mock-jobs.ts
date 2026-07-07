import type { Job } from "@/lib/api-client";

/**
 * Kho job MOCK dùng chung giữa /api/chat và /api/jobs/[id].
 * Trạng thái job được suy ra từ thời gian trôi qua kể từ lúc tạo:
 * 0-2s pending → 2-6s processing (kèm progress) → >6s done.
 */

interface MockJobRecord {
  id: string;
  createdAt: number;
  refMessageId: string;
}

// Lưu trên globalThis để sống sót qua hot-reload của Next dev server
const globalStore = globalThis as unknown as { __mockJobs?: Map<string, MockJobRecord> };
const jobs: Map<string, MockJobRecord> = (globalStore.__mockJobs ??= new Map());

/** Mốc thời gian (ms) chuyển trạng thái của job mock. */
const PENDING_UNTIL_MS = 2000;
const DONE_AFTER_MS = 6000;

/**
 * Tạo một job mock mới.
 *
 * @param refMessageId - id tin nhắn yêu cầu gốc để kết quả link ngược về.
 * @returns Record job vừa tạo (chỉ chứa id + createdAt).
 */
export function createMockJob(refMessageId: string): MockJobRecord {
  const record: MockJobRecord = {
    id: `job-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: Date.now(),
    refMessageId,
  };
  jobs.set(record.id, record);
  return record;
}

/**
 * Tính trạng thái hiện tại của job theo thời gian trôi qua.
 *
 * @param id - id job cần tra.
 * @returns Job đầy đủ status/progress/result, hoặc null nếu không tồn tại.
 */
export function getMockJob(id: string): Job | null {
  const record = jobs.get(id);
  if (!record) return null;

  const elapsed = Date.now() - record.createdAt;

  if (elapsed < PENDING_UNTIL_MS) {
    return { id, status: "pending" };
  }
  if (elapsed < DONE_AFTER_MS) {
    // Progress tăng tuyến tính từ 0→100 trong khoảng processing
    const progress = Math.round(
      ((elapsed - PENDING_UNTIL_MS) / (DONE_AFTER_MS - PENDING_UNTIL_MS)) * 100
    );
    return { id, status: "processing", progress };
  }
  return {
    id,
    status: "done",
    result: {
      label: "DSHoaDon.xlsx",
      downloadUrl: "#",
      message:
        "Tôi đã xử lý xong danh sách hóa đơn bạn cung cấp. Vui lòng kiểm tra lại thông tin.",
      refMessageId: record.refMessageId,
    },
  };
}
