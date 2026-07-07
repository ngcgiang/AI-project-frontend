"use client";

import { SendHorizonal } from "lucide-react";
import { useState, type FormEvent } from "react";

/**
 * Ô nhập tin nhắn (KHÔNG khóa khi job đang chạy — non-blocking):
 * input bo tròn + nút gửi, dưới là dòng cảnh báo "AI có thể mắc lỗi...".
 * Prop `draft` cho phép panel Chức năng AI chèn prompt sẵn vào ô nhập.
 */
export default function MessageInput({
  onSend,
  draft,
  onDraftChange,
}: {
  onSend: (text: string) => void;
  draft: string;
  onDraftChange: (text: string) => void;
}) {
  const [error, setError] = useState(false);

  /** Gửi tin khi submit form (Enter hoặc bấm nút); chặn tin rỗng. */
  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) {
      setError(true);
      return;
    }
    setError(false);
    onDraftChange("");
    onSend(text);
  };

  return (
    <div className="border-t border-stone-200 bg-white px-6 pb-3 pt-4">
      <form
        onSubmit={handleSubmit}
        className={`flex items-center gap-2 rounded-xl border bg-white px-4 py-2.5 shadow-sm focus-within:border-cc1 ${
          error ? "border-red-300" : "border-stone-300"
        }`}
      >
        <input
          type="text"
          value={draft}
          onChange={(e) => onDraftChange(e.target.value)}
          placeholder="Nhập tin nhắn..."
          aria-label="Nhập tin nhắn"
          className="flex-1 bg-transparent text-sm outline-none placeholder:text-stone-400"
        />
        <button
          type="submit"
          aria-label="Gửi tin nhắn"
          className="text-cc1 hover:text-cc1-dark"
        >
          <SendHorizonal className="h-5 w-5" />
        </button>
      </form>
      <p className="mt-2 text-center text-xs text-stone-400">
        AI có thể mắc lỗi. Vui lòng kiểm tra lại thông tin.
      </p>
    </div>
  );
}
