"use client";

import { CheckCircle2, Info, X } from "lucide-react";

/**
 * Toast thông báo dùng chung, 2 biến thể theo Frame 1:
 * - "top": nền trắng, icon ✓ xanh, nút đóng — nổi giữa phía trên khung chat.
 * - "bottom": nền xanh đậm chữ trắng, icon ⓘ — góc dưới bên phải.
 */
export default function Toast({
  variant,
  message,
  onClose,
}: {
  variant: "top" | "bottom";
  message: string;
  onClose?: () => void;
}) {
  if (variant === "bottom") {
    return (
      <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-lg bg-cc1 px-4 py-3 text-sm text-white shadow-lg">
        <Info className="h-4 w-4 shrink-0" />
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
