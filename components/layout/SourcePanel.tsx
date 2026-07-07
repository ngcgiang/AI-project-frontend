"use client";

import { useRef, useState } from "react";
import { AlertCircle, FileCode2, FileSpreadsheet, FileText, Plus, Trash2 } from "lucide-react";
import {
  ACCEPT_ATTR,
  validateFiles,
  type AcceptedFile,
  type RejectedFile,
} from "@/lib/file-validation";
import type { FileKind, SourceFile } from "@/lib/api-client";

/** Icon theo loại file: PDF đỏ, bảng tính xanh, XML xám. */
function FileIcon({ kind }: { kind: FileKind }) {
  if (kind === "pdf") return <FileText className="h-4 w-4 shrink-0 text-red-600" />;
  if (kind === "xlsx") return <FileSpreadsheet className="h-4 w-4 shrink-0 text-cc1" />;
  return <FileCode2 className="h-4 w-4 shrink-0 text-stone-500" />;
}

/**
 * Panel "NGUỒN TÀI LIỆU" ở đáy sidebar trái (Frame 1):
 * danh sách file kèm nút xóa, icon loại file, checkbox chọn đưa vào ngữ cảnh;
 * file lỗi hiển thị nền đỏ; nút "⊕ Thêm file" mở hộp thoại chọn file.
 *
 * File chọn được VERIFY (≤10MB, chỉ PDF/XML) qua lib/file-validation trước khi
 * thêm: file hợp lệ gọi onAdd (kèm File gốc để upload lên gateway),
 * file bị từ chối liệt kê inline + báo lên onReject.
 */
export default function SourcePanel({
  files,
  onToggle,
  onDelete,
  onAdd,
  onReject,
}: {
  files: SourceFile[];
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onAdd: (accepted: AcceptedFile[]) => void;
  onReject: (rejected: RejectedFile[]) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  // Danh sách file bị từ chối ở lần chọn gần nhất — hiển thị inline, reset mỗi lần chọn mới
  const [rejected, setRejected] = useState<RejectedFile[]>([]);

  return (
    <div className="border-t border-stone-200 px-3 pb-3 pt-3">
      <div className="mb-2 flex items-center justify-between px-1">
        <h2 className="text-xs font-semibold tracking-wide text-stone-500">NGUỒN TÀI LIỆU</h2>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex items-center gap-1 text-sm font-medium text-stone-700 hover:text-cc1"
        >
          <Plus className="h-4 w-4" /> Thêm file
        </button>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={ACCEPT_ATTR}
          className="hidden"
          onChange={(e) => {
            // Verify trước khi thêm: chỉ nhận PDF/XML ≤ 10MB
            const { accepted, rejected: bad } = validateFiles(Array.from(e.target.files ?? []));
            if (accepted.length > 0) onAdd(accepted);
            setRejected(bad);
            if (bad.length > 0) onReject(bad);
            e.target.value = "";
          }}
        />
      </div>

      {/* Danh sách file bị từ chối ở lần chọn gần nhất */}
      {rejected.length > 0 && (
        <ul className="mb-2 space-y-1 rounded-lg bg-red-50 px-2.5 py-2 text-xs text-red-700">
          {rejected.map((r) => (
            <li key={r.name} className="flex items-start gap-1.5">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                <span className="font-medium">{r.name}</span> — {r.reason}
              </span>
            </li>
          ))}
        </ul>
      )}

      <ul className="max-h-64 space-y-2 overflow-y-auto">
        {files.map((file) => (
          <li
            key={file.id}
            className={`flex items-center gap-2 rounded-lg border px-2.5 py-2.5 text-sm ${
              file.error
                ? "border-red-200 bg-red-50 text-red-700"
                : "border-stone-200 bg-white text-stone-700"
            }`}
          >
            <button
              type="button"
              aria-label={`Xóa ${file.name}`}
              onClick={() => onDelete(file.id)}
              className="text-red-500 hover:text-red-700"
            >
              <Trash2 className="h-4 w-4" />
            </button>
            <FileIcon kind={file.kind} />
            <span className="flex-1 truncate">{file.name}</span>
            {!file.error && (
              <input
                type="checkbox"
                aria-label={`Chọn ${file.name}`}
                checked={file.selected}
                onChange={() => onToggle(file.id)}
                className="h-4 w-4 accent-cc1"
              />
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
