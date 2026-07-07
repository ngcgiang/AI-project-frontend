import { NextResponse } from "next/server";
import { getMockJob } from "@/lib/mock-jobs";

/**
 * MOCK: trả trạng thái job theo id — endpoint được useJobPolling gọi định kỳ.
 * pending → processing (progress %) → done (kèm result DSHoaDon.xlsx).
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const job = getMockJob(id);
  if (!job) {
    return NextResponse.json({ error: "Job không tồn tại" }, { status: 404 });
  }
  return NextResponse.json(job);
}
