"use client";

import { useRef } from "react";
import { FileCode2, FileSpreadsheet, FileText, Plus, Trash2 } from "lucide-react";
import type { FileKind, SourceFile } from "@/lib/api-client";

/** Icon theo loại file: PDF đỏ, bảng tính xanh, XML xám. */
function FileIcon({ kind }: { kind: FileKind }) {
  if (kind === "pdf") return <FileText className="h-4 w-4 shrink-0 text-red-600" />;
  if (kind === "xlsx") return <FileSpreadsheet className="h-4 w-4 shrink-0 text-cc1" />;
  return <FileCode2 className="h-4 w-4 shrink-0 text-stone-500" />;
}

/** Suy ra loại file từ đuôi tên file khi người dùng thêm file mới. */
function kindFromName(name: string): FileKind {
  const ext = name.split(".").pop()?.toLowerCase();
  if (ext === "xlsx" || ext === "xls" || ext === "csv") return "xlsx";
  if (ext === "xml") return "xml";
  return "pdf";
}

/**
 * Panel "NGUỒN TÀI LIỆU" ở đáy sidebar trái (Frame 1):
 * danh sách file kèm nút xóa, icon loại file, checkbox chọn đưa vào ngữ cảnh;
 * file lỗi hiển thị nền đỏ; nút "⊕ Thêm file" mở hộp thoại chọn file (mock).
 */
export default function SourcePanel({
  files,
  onToggle,
  onDelete,
  onAdd,
}: {
  files: SourceFile[];
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onAdd: (name: string, kind: FileKind) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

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
          className="hidden"
          onChange={(e) => {
            // MOCK: chỉ lấy tên file đưa vào danh sách, chưa upload thật
            for (const f of Array.from(e.target.files ?? [])) {
              onAdd(f.name, kindFromName(f.name));
            }
            e.target.value = "";
          }}
        />
      </div>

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
