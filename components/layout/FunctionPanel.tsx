"use client";

import { LayoutGrid, ReceiptText, ScanText } from "lucide-react";
import { AI_FUNCTIONS } from "@/lib/mock-data";

/** Icon cho từng card chức năng AI. */
const FUNCTION_ICONS: Record<string, typeof ReceiptText> = {
  "invoice-list": ReceiptText,
  "boq-template": LayoutGrid,
  "pdf-scan": ScanText,
};

/**
 * Cột phải "CHỨC NĂNG AI" (Frame 1): lưới card chức năng.
 * Bấm card sẽ chèn prompt tương ứng vào ô nhập tin nhắn.
 */
export default function FunctionPanel({
  onSelect,
}: {
  onSelect: (prompt: string) => void;
}) {
  return (
    <aside className="hidden h-full w-72 shrink-0 border-l border-stone-200 bg-surface px-5 py-5 xl:block">
      <h2 className="mb-4 text-sm font-bold tracking-wide text-stone-800">CHỨC NĂNG AI</h2>
      <div className="grid grid-cols-2 gap-3">
        {AI_FUNCTIONS.map((fn) => {
          const Icon = FUNCTION_ICONS[fn.id] ?? ReceiptText;
          return (
            <button
              key={fn.id}
              type="button"
              onClick={() => onSelect(fn.prompt)}
              className="flex aspect-square flex-col items-center justify-center gap-3 rounded-xl border border-stone-200 bg-white p-3 text-center shadow-sm hover:border-cc1 hover:shadow"
            >
              <Icon className="h-7 w-7 text-stone-700" />
              <span className="text-xs font-medium leading-snug text-stone-700">{fn.label}</span>
            </button>
          );
        })}
      </div>
    </aside>
  );
}
