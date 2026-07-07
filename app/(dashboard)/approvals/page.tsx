"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import Header from "@/components/layout/Header";
import ApprovalUI from "@/components/approvals/ApprovalUI";

/** Một yêu cầu đang chờ người dùng duyệt. */
interface ApprovalItem {
  id: string;
  title: string;
  detail: string;
  status: "pending" | "approved" | "rejected";
}

/** Dữ liệu mẫu các yêu cầu chờ duyệt. */
const MOCK_APPROVALS: ApprovalItem[] = [
  {
    id: "a1",
    title: "Lập danh sách hóa đơn",
    detail: "Tổng hợp HoaDon_01.pdf, HoaDon_02.pdf thành DSHoaDon.xlsx",
    status: "pending",
  },
  {
    id: "a2",
    title: "Lập template BOQ",
    detail: "Tạo template BOQ cho dự án VĐ 4",
    status: "pending",
  },
];

/** Trang Phê duyệt: danh sách yêu cầu chờ Xác nhận / Từ chối (mock). */
export default function ApprovalsPage() {
  const [items, setItems] = useState(MOCK_APPROVALS);

  /** Cập nhật trạng thái một yêu cầu sau khi người dùng bấm nút. */
  const setStatus = (id: string, status: ApprovalItem["status"]) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, status } : it)));
  };

  return (
    <div className="flex h-screen flex-col">
      <Header title="Phê duyệt" />
      <main className="flex-1 overflow-y-auto bg-surface px-6 py-6">
        <Link
          href="/"
          className="mb-4 inline-flex items-center gap-1.5 text-sm text-stone-600 hover:text-cc1"
        >
          <ArrowLeft className="h-4 w-4" /> Quay lại chat
        </Link>
        <div className="space-y-4">
          {items.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-stone-200 bg-white p-5"
            >
              <div className="mb-3">
                <h2 className="font-semibold text-stone-900">{item.title}</h2>
                <p className="mt-1 text-sm text-stone-600">{item.detail}</p>
              </div>
              {item.status === "pending" ? (
                <ApprovalUI
                  onConfirm={() => setStatus(item.id, "approved")}
                  onReject={() => setStatus(item.id, "rejected")}
                />
              ) : (
                <span
                  className={`inline-block rounded-full px-3 py-1 text-xs font-medium ${
                    item.status === "approved"
                      ? "bg-cc1-light text-cc1"
                      : "bg-red-50 text-red-700"
                  }`}
                >
                  {item.status === "approved" ? "Đã xác nhận" : "Đã từ chối"}
                </span>
              )}
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
