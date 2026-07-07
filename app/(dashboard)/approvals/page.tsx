"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2 } from "lucide-react";
import Header from "@/components/layout/Header";
import ApprovalUI from "@/components/approvals/ApprovalUI";
import { decideApproval, getApprovals, type ApprovalItem } from "@/lib/api-client";

/** Trang Phê duyệt: danh sách yêu cầu từ API Gateway (GET /approvals). */
export default function ApprovalsPage() {
  const [items, setItems] = useState<ApprovalItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        setItems(await getApprovals());
      } catch (e) {
        setError(e instanceof Error ? e.message : "Không tải được danh sách phê duyệt.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  /** Gửi quyết định lên gateway rồi cập nhật item theo response. */
  const decide = async (id: string, decision: "approve" | "reject") => {
    try {
      const updated = await decideApproval(id, decision);
      setItems((prev) => prev.map((it) => (it.id === id ? updated : it)));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không gửi được quyết định.");
    }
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

        {loading ? (
          <div className="flex items-center gap-2 rounded-xl border border-stone-200 bg-white p-6 text-sm text-stone-500">
            <Loader2 className="h-4 w-4 animate-spin" /> Đang tải danh sách phê duyệt…
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
            {error}
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-xl border border-stone-200 bg-white p-6 text-sm text-stone-500">
            Không có yêu cầu nào đang chờ phê duyệt.
          </div>
        ) : (
          <div className="space-y-4">
            {items.map((item) => (
              <div key={item.id} className="rounded-xl border border-stone-200 bg-white p-5">
                <div className="mb-3">
                  <h2 className="font-semibold text-stone-900">{item.title}</h2>
                  <p className="mt-1 text-sm text-stone-600">{item.detail}</p>
                </div>
                {item.status === "pending" ? (
                  <ApprovalUI
                    onConfirm={() => decide(item.id, "approve")}
                    onReject={() => decide(item.id, "reject")}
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
        )}
      </main>
    </div>
  );
}
