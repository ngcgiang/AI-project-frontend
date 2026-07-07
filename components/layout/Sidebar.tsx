"use client";

import { useState } from "react";
import { MessageSquare, SquarePen } from "lucide-react";
import SourcePanel from "@/components/layout/SourcePanel";
import type { AcceptedFile, RejectedFile } from "@/lib/file-validation";
import type { SourceFile } from "@/lib/api-client";

/**
 * Cột trái (Frame 1): logo CC1, nút "Cuộc trò chuyện mới",
 * danh sách LỊCH SỬ TRÒ CHUYỆN, và panel NGUỒN TÀI LIỆU ở đáy.
 */
export default function Sidebar({
  history,
  activeChatId,
  onSelectChat,
  onNewChat,
  files,
  onToggleFile,
  onDeleteFile,
  onAddFile,
  onRejectFiles,
}: {
  history: { id: string; title: string }[];
  activeChatId?: string;
  onSelectChat: (id: string) => void;
  onNewChat: () => void;
  files: SourceFile[];
  onToggleFile: (id: string) => void;
  onDeleteFile: (id: string) => void;
  onAddFile: (accepted: AcceptedFile[]) => void;
  onRejectFiles: (rejected: RejectedFile[]) => void;
}) {
  // Ẩn ảnh logo nếu người dùng chưa copy file vào public/logo.png
  const [logoOk, setLogoOk] = useState(true);

  return (
    <aside className="flex h-full w-72 shrink-0 flex-col border-r border-stone-200 bg-surface">
      <div className="px-4 pb-2 pt-4">
        {logoOk ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src="/logo.png"
            alt="CC1 — Tận tâm vì giá trị bền vững"
            className="h-12 w-auto"
            onError={() => setLogoOk(false)}
          />
        ) : (
          <span className="text-2xl font-extrabold tracking-tight text-cc1">CC1</span>
        )}
      </div>

      <div className="px-4 py-3">
        <button
          type="button"
          onClick={onNewChat}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-cc1 px-4 py-3 text-sm font-medium text-white hover:bg-cc1-dark"
        >
          <SquarePen className="h-4 w-4" /> Cuộc trò chuyện mới
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-4">
        <h2 className="mb-2 mt-2 text-xs font-semibold tracking-wide text-stone-500">
          LỊCH SỬ TRÒ CHUYỆN
        </h2>
        <ul className="space-y-1">
          {history.map((chat) => (
            <li key={chat.id}>
              <button
                type="button"
                onClick={() => onSelectChat(chat.id)}
                className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm ${
                  chat.id === activeChatId
                    ? "bg-cc1-light font-medium text-cc1"
                    : "text-stone-700 hover:bg-stone-100"
                }`}
              >
                <MessageSquare className="h-4 w-4 shrink-0 text-stone-500" />
                <span className="truncate">{chat.title}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <SourcePanel
        files={files}
        onToggle={onToggleFile}
        onDelete={onDeleteFile}
        onAdd={onAddFile}
        onReject={onRejectFiles}
      />
    </aside>
  );
}
