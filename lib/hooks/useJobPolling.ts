"use client";

import { useEffect, useRef, useState } from "react";
import { getJob, type Job } from "@/lib/api-client";

/** Khoảng cách giữa 2 lần poll (ms). */
const POLL_INTERVAL_MS = 1500;

/**
 * Hook polling trạng thái job qua GET /jobs/{id} (thay cho WebSocket).
 * Poll mỗi 1.5s, tự dừng khi job done/error, khi jobId đổi hoặc component unmount.
 *
 * @param jobId - id job cần theo dõi; truyền null để không poll.
 * @param onDone - Callback gọi ĐÚNG MỘT LẦN khi job kết thúc (done hoặc error).
 * @returns job mới nhất và cờ isPolling.
 */
export function useJobPolling(jobId: string | null, onDone?: (job: Job) => void) {
  const [job, setJob] = useState<Job | null>(null);
  const [isPolling, setIsPolling] = useState(false);
  // Giữ callback trong ref để interval không bị reset mỗi lần parent re-render
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    if (!jobId) {
      setJob(null);
      setIsPolling(false);
      return;
    }

    let cancelled = false;
    setIsPolling(true);

    /** Gọi API lấy job; dừng interval khi job kết thúc hoặc lỗi mạng. */
    const poll = async () => {
      try {
        const latest = await getJob(jobId);
        if (cancelled) return;
        setJob(latest);
        if (latest.status === "done" || latest.status === "error") {
          clearInterval(timer);
          setIsPolling(false);
          onDoneRef.current?.(latest);
        }
      } catch {
        // Lỗi mạng/404: dừng polling để không gọi vô hạn
        if (cancelled) return;
        clearInterval(timer);
        setIsPolling(false);
      }
    };

    const timer = setInterval(poll, POLL_INTERVAL_MS);
    poll(); // gọi ngay lần đầu, không chờ hết interval

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [jobId]);

  return { job, isPolling };
}
