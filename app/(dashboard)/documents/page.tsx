"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import Header from "@/components/layout/Header";
import { MOCK_SOURCE_FILES } from "@/lib/mock-data";

/** Nhãn hiển thị cho từng loại file. */
const KIND_LABELS: Record<string, string> = {
  pdf: "PDF",
  xlsx: "Bảng tính",
  xml: "XML",
};

/** Trang Tài liệu: bảng danh sách file nguồn đã tải lên (mock). */
export default function DocumentsPage() {
  return (
    <div className="flex h-screen flex-col">
      <Header title="Tài liệu" />
      <main className="flex-1 overflow-y-auto bg-surface px-6 py-6">
        <Link
          href="/"
          className="mb-4 inline-flex items-center gap-1.5 text-sm text-stone-600 hover:text-cc1"
        >
          <ArrowLeft className="h-4 w-4" /> Quay lại chat
        </Link>
        <div className="overflow-hidden rounded-xl border border-stone-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-stone-200 bg-stone-50 text-xs uppercase tracking-wide text-stone-500">
              <tr>
                <th className="px-4 py-3">Tên file</th>
                <th className="px-4 py-3">Loại</th>
                <th className="px-4 py-3">Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              {MOCK_SOURCE_FILES.map((file) => (
                <tr key={file.id} className="border-b border-stone-100 last:border-0">
                  <td className="px-4 py-3 font-medium text-stone-800">{file.name}</td>
                  <td className="px-4 py-3 text-stone-600">{KIND_LABELS[file.kind]}</td>
                  <td className="px-4 py-3">
                    {file.error ? (
                      <span className="rounded-full bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700">
                        Lỗi xử lý
                      </span>
                    ) : (
                      <span className="rounded-full bg-cc1-light px-2.5 py-1 text-xs font-medium text-cc1">
                        Sẵn sàng
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}
