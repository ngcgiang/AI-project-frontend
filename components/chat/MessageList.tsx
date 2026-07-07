"use client";

import { useEffect, useRef } from "react";
import { Bot, FileCode2, FileSpreadsheet, FileText, User } from "lucide-react";
import JobResultCard from "@/components/chat/JobResultCard";
import JobStatusBadge from "@/components/jobs/JobStatusBadge";
import { useJobPolling } from "@/lib/hooks/useJobPolling";
import type { FileKind, Job, Message } from "@/lib/api-client";

/** Icon chip file đính kèm theo loại file. */
function AttachmentIcon({ kind }: { kind: FileKind }) {
  if (kind === "pdf") return <FileText className="h-4 w-4 text-red-600" />;
  if (kind === "xlsx") return <FileSpreadsheet className="h-4 w-4 text-cc1" />;
  return <FileCode2 className="h-4 w-4 text-stone-500" />;
}

/**
 * Theo dõi một job đang chạy nền: poll trạng thái và hiển thị JobStatusBadge.
 * Khi job kết thúc thì báo lên ChatInterface qua onDone để thay bằng tin kết quả.
 */
function JobWatcher({ jobId, onDone }: { jobId: string; onDone: (job: Job) => void }) {
  const { job } = useJobPolling(jobId, onDone);
  return (
    <div className="pl-11">
      <JobStatusBadge job={job} />
    </div>
  );
}

/**
 * Danh sách tin nhắn hội thoại: bubble bot bên trái (nền xám, avatar xanh),
 * bubble user bên phải (nền xanh đậm), bullet list, chip file đính kèm
 * và card kết quả job. Tự cuộn xuống cuối khi có tin mới.
 */
export default function MessageList({
  messages,
  onJobDone,
}: {
  messages: Message[];
  onJobDone: (messageId: string, job: Job) => void;
}) {
  const bottomRef = useRef<HTMLDivElement>(null);

  // Cuộn xuống cuối mỗi khi số tin nhắn thay đổi
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  return (
    <div className="flex-1 space-y-5 overflow-y-auto px-6 py-6">
      {messages.map((msg) => {
        // Tin đang chờ job chạy nền → hiển thị badge polling thay cho bubble
        if (msg.jobId && !msg.jobResult) {
          return (
            <JobWatcher
              key={msg.id}
              jobId={msg.jobId}
              onDone={(job) => onJobDone(msg.id, job)}
            />
          );
        }

        if (msg.role === "user") {
          return (
            <div key={msg.id} id={`msg-${msg.id}`} className="flex justify-end gap-2 rounded-xl transition-colors">
              <div className="max-w-[75%] rounded-xl bg-cc1 px-4 py-3 text-sm text-white">
                {msg.content}
              </div>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-stone-100 text-stone-500">
                <User className="h-4 w-4" />
              </span>
            </div>
          );
        }

        return (
          <div key={msg.id} id={`msg-${msg.id}`} className="rounded-xl transition-colors">
            <div className="flex gap-2">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-cc1 text-white">
                <Bot className="h-5 w-5" />
              </span>
              <div className="max-w-[75%]">
                <div className="rounded-xl border border-stone-200 bg-bubble px-4 py-3 text-sm text-stone-800">
                  <p>{msg.content}</p>
                  {msg.bullets && (
                    <ul className="mt-2 list-disc space-y-1 pl-5">
                      {msg.bullets.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  )}
                </div>
                {msg.attachments && msg.attachments.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {msg.attachments.map((att) => (
                      <span
                        key={att.name}
                        className="inline-flex items-center gap-2 rounded-lg border border-stone-300 bg-stone-100 px-3 py-2 text-sm text-stone-800"
                      >
                        <AttachmentIcon kind={att.kind} />
                        {att.name}
                      </span>
                    ))}
                  </div>
                )}
                {msg.jobResult && <JobResultCard result={msg.jobResult} />}
              </div>
            </div>
          </div>
        );
      })}
      <div ref={bottomRef} />
    </div>
  );
}
