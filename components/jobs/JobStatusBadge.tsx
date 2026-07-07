"use client";

import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import type { Job } from "@/lib/api-client";

/**
 * Badge hiển thị trạng thái job chạy nền: đang chờ / đang xử lý (kèm % tiến độ)
 * / hoàn tất / lỗi. Hiển thị inline trong luồng chat khi job chưa xong.
 */
export default function JobStatusBadge({ job }: { job: Job | null }) {
  // Chưa có dữ liệu job (poll lần đầu chưa về) → coi như đang chờ
  const status = job?.status ?? "pending";

  if (status === "done") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-cc1-light px-3 py-1 text-xs font-medium text-cc1">
        <CheckCircle2 className="h-3.5 w-3.5" /> Hoàn tất
      </span>
    );
  }
  if (status === "error") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1 text-xs font-medium text-red-700">
        <AlertCircle className="h-3.5 w-3.5" /> Xử lý thất bại
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-stone-100 px-3 py-1 text-xs font-medium text-stone-600">
      <Loader2 className="h-3.5 w-3.5 animate-spin text-cc1" />
      {status === "processing" && typeof job?.progress === "number"
        ? `Đang xử lý… ${job.progress}%`
        : "Đang xử lý…"}
    </span>
  );
}
