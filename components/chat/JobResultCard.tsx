"use client";

import { CornerUpLeft, FileSpreadsheet } from "lucide-react";
import type { JobResult } from "@/lib/api-client";

/**
 * Card kết quả của job async: chip file có nhãn riêng (vd DSHoaDon.xlsx)
 * + link "Xem yêu cầu gốc" cuộn ngược về tin nhắn đã tạo ra job.
 */
export default function JobResultCard({ result }: { result: JobResult }) {
  /** Cuộn mượt tới tin nhắn yêu cầu gốc và nháy nền để người dùng nhận ra. */
  const scrollToRef = () => {
    const el = document.getElementById(`msg-${result.refMessageId}`);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    el.classList.add("bg-cc1-light");
    setTimeout(() => el.classList.remove("bg-cc1-light"), 1500);
  };

  return (
    <div className="mt-2 flex flex-wrap items-center gap-2">
      <a
        href={result.downloadUrl}
        download={result.label}
        className="inline-flex items-center gap-2 rounded-lg border border-stone-300 bg-stone-100 px-3 py-2 text-sm font-medium text-stone-800 hover:bg-stone-200"
      >
        <FileSpreadsheet className="h-4 w-4 text-cc1" />
        {result.label}
      </a>
      {result.refMessageId && (
        <button
          type="button"
          onClick={scrollToRef}
          className="inline-flex items-center gap-1 text-xs text-stone-500 underline-offset-2 hover:text-cc1 hover:underline"
        >
          <CornerUpLeft className="h-3.5 w-3.5" /> Xem yêu cầu gốc
        </button>
      )}
    </div>
  );
}
