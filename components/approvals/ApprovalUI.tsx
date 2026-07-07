"use client";

import { User } from "lucide-react";

/**
 * Khối xác nhận trong luồng chat (Frame 1): nút "Xác nhận" xanh đậm
 * căn phải cạnh avatar người dùng. Có thể kèm nút "Từ chối" (trang approvals).
 */
export default function ApprovalUI({
  onConfirm,
  onReject,
  confirmLabel = "Xác nhận",
}: {
  onConfirm: () => void;
  onReject?: () => void;
  confirmLabel?: string;
}) {
  return (
    <div className="flex items-center justify-end gap-2">
      {onReject && (
        <button
          type="button"
          onClick={onReject}
          className="rounded-lg border border-stone-300 px-5 py-2.5 text-sm font-medium text-stone-600 hover:bg-stone-50"
        >
          Từ chối
        </button>
      )}
      <button
        type="button"
        onClick={onConfirm}
        className="rounded-lg bg-cc1 px-5 py-2.5 text-sm font-medium text-white hover:bg-cc1-dark"
      >
        {confirmLabel}
      </button>
      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-stone-100 text-stone-500">
        <User className="h-4 w-4" />
      </span>
    </div>
  );
}
