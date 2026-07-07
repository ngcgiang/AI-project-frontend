import { NextResponse } from "next/server";
import { createMockJob } from "@/lib/mock-jobs";

/**
 * MOCK: nhận tin nhắn chat, tạo job xử lý nền và trả ack ngay lập tức.
 * Client sẽ polling GET /api/jobs/{jobId} để lấy kết quả — ô nhập không bị khóa.
 *
 * Body: { message: string, fileIds?: string[], refMessageId?: string }
 * Response: { ackText, jobId }
 */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  if (!message) {
    return NextResponse.json({ error: "Thiếu nội dung tin nhắn" }, { status: 400 });
  }

  const job = createMockJob(body?.refMessageId ?? "");

  return NextResponse.json({
    ackText:
      "Tôi đã nhận được yêu cầu và đang tiến hành xử lý. Tôi sẽ gửi thông báo đến bạn ngay khi hoàn tất. Bạn vui lòng chờ trong giây lát.",
    jobId: job.id,
  });
}
