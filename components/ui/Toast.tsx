"use client";

import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";

/**
 * Toast thông báo dùng chung, 2 biến thể theo Frame 1:
 * - "top": nền trắng, icon ✓ xanh, nút đóng — nổi giữa phía trên khung chat.
 * - "bottom": góc dưới bên phải; `tone` quyết định màu:
 *   success = nền xanh đậm + icon ⓘ (mặc định), error = nền đỏ + icon ⚠.
 */
export default function Toast({
  variant,
  message,
  onClose,
  tone = "success",
}: {
  variant: "top" | "bottom";
  message: string;
  onClose?: () => void;
  tone?: "success" | "error";
}) {
  if (variant === "bottom") {
    const isError = tone === "error";
    return (
      <div
        className={`fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-lg px-4 py-3 text-sm text-white shadow-lg ${
          isError ? "bg-red-600" : "bg-cc1"
        }`}
      >
        {isError ? (
          <AlertCircle className="h-4 w-4 shrink-0" />
        ) : (
          <Info className="h-4 w-4 shrink-0" />
        )}
        <span>{message}</span>
      </div>
    );
  }

  return (
    <div className="absolute left-1/2 top-4 z-40 flex w-[min(90%,24rem)] -translate-x-1/2 items-start gap-2 rounded-lg border border-stone-200 bg-white px-4 py-3 text-sm shadow-md">
      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-cc1" />
      <span className="flex-1 text-stone-700">{message}</span>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng thông báo"
          className="text-stone-400 hover:text-stone-600"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
