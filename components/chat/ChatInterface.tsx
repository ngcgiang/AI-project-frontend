"use client";

import { useCallback, useEffect, useState } from "react";
import Header from "@/components/layout/Header";
import Sidebar from "@/components/layout/Sidebar";
import FunctionPanel from "@/components/layout/FunctionPanel";
import MessageList from "@/components/chat/MessageList";
import MessageInput from "@/components/chat/MessageInput";
import Toast from "@/components/ui/Toast";
import { sendMessage, type FileKind, type Job, type Message } from "@/lib/api-client";
import type { RejectedFile } from "@/lib/file-validation";
import {
  MOCK_CHAT_HISTORY,
  MOCK_INITIAL_MESSAGES,
  MOCK_SOURCE_FILES,
} from "@/lib/mock-data";

/** Nội dung + sắc thái của toast góc dưới. */
type BottomToast = { message: string; tone: "success" | "error" };

/** Sinh id duy nhất cho tin nhắn/file tạo phía client. */
const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

/**
 * Kiểm tra tin nhắn của người dùng có phải câu xác nhận hay không
 * (MOCK — khi có backend thật thì server sẽ tự hiểu ngữ cảnh hội thoại).
 */
function isConfirmText(text: string): boolean {
  const normalized = text.trim().toLowerCase();
  return ["xác nhận", "xac nhan", "đồng ý", "dong y", "ok", "yes", "có"].some(
    (kw) => normalized === kw || normalized.startsWith(`${kw} `)
  );
}

/**
 * Màn hình chat chính theo Frame 1 (3 cột):
 * trái = lịch sử + nguồn tài liệu, giữa = hội thoại, phải = chức năng AI.
 *
 * Luồng mock 2 bước: người dùng nêu yêu cầu → bot hỏi lại kèm danh sách file
 * → người dùng CHAT "Xác nhận" (không có nút) → gửi /api/chat tạo job nền
 * → JobWatcher polling GET /jobs/{id} → job xong thì thay badge bằng tin kết quả.
 * Ô nhập KHÔNG bị khóa trong lúc job chạy (non-blocking).
 */
export default function ChatInterface() {
  const [messages, setMessages] = useState<Message[]>(MOCK_INITIAL_MESSAGES);
  const [files, setFiles] = useState(MOCK_SOURCE_FILES);
  const [history] = useState(MOCK_CHAT_HISTORY);
  const [activeChatId, setActiveChatId] = useState<string | undefined>(undefined);
  const [draft, setDraft] = useState("");
  const [topToast, setTopToast] = useState<string | null>(null);
  const [bottomToast, setBottomToast] = useState<BottomToast | null>({
    message: "Đã tải 3 tệp tin thành công.",
    tone: "success",
  });
  // Kịch bản mẫu kết thúc ở câu hỏi của bot → đang chờ người dùng chat "Xác nhận"
  const [awaitingConfirm, setAwaitingConfirm] = useState(true);

  // Toast góc dưới tự ẩn sau 5s
  useEffect(() => {
    if (!bottomToast) return;
    const timer = setTimeout(() => setBottomToast(null), 5000);
    return () => clearTimeout(timer);
  }, [bottomToast]);

  /**
   * Gửi yêu cầu lên mock API và gắn job chạy nền vào luồng chat.
   *
   * @param text - Nội dung yêu cầu của người dùng.
   * @param refMessageId - id tin nhắn user để kết quả link ngược về.
   */
  const startJob = useCallback(async (text: string, refMessageId: string) => {
    try {
      const { ackText, jobId } = await sendMessage(
        text,
        [], // fileIds đã chọn — mock chưa dùng đến phía server
        refMessageId
      );
      setMessages((prev) => [
        ...prev,
        { id: uid(), role: "bot", content: ackText },
        // Tin "giữ chỗ" cho job: MessageList render JobWatcher + badge polling
        { id: uid(), role: "bot", content: "", jobId },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: uid(),
          role: "bot",
          content: "Đã có lỗi khi gửi yêu cầu. Vui lòng thử lại.",
        },
      ]);
    }
  }, []);

  /**
   * Người dùng gửi tin nhắn từ ô nhập — luồng xác nhận 2 bước qua CHAT:
   * - Đang chờ xác nhận + tin nhắn là "Xác nhận" → gửi API tạo job xử lý.
   * - Ngược lại → coi là yêu cầu mới: bot hỏi lại kèm danh sách file đã chọn,
   *   chờ người dùng chat "Xác nhận" mới xử lý tiếp (MOCK — server thật sẽ tự quyết).
   */
  const handleSend = useCallback(
    (text: string) => {
      const userMsg: Message = { id: uid(), role: "user", content: text };
      setMessages((prev) => [...prev, userMsg]);

      if (awaitingConfirm && isConfirmText(text)) {
        setAwaitingConfirm(false);
        startJob(text, userMsg.id);
        return;
      }

      // Yêu cầu mới: bot xác nhận lại với danh sách file đang được tick chọn
      const selectedNames = files.filter((f) => f.selected).map((f) => f.name);
      setMessages((prev) => [
        ...prev,
        {
          id: uid(),
          role: "bot",
          content:
            selectedNames.length > 0
              ? 'Bạn cần xử lý với các tài liệu này? Nhắn "Xác nhận" để tôi tiến hành.'
              : 'Bạn chưa chọn tài liệu nào ở mục Nguồn tài liệu. Nhắn "Xác nhận" nếu vẫn muốn tôi xử lý yêu cầu này.',
          bullets: selectedNames.length > 0 ? selectedNames : undefined,
        },
      ]);
      setAwaitingConfirm(true);
    },
    [awaitingConfirm, files, startJob]
  );

  /** Job kết thúc: thay tin giữ chỗ bằng tin kết quả (hoặc báo lỗi). */
  const handleJobDone = useCallback((placeholderId: string, job: Job) => {
    setMessages((prev) =>
      prev.map((m) => {
        if (m.id !== placeholderId) return m;
        if (job.status === "done" && job.result) {
          return {
            ...m,
            jobId: undefined,
            content: job.result.message,
            jobResult: job.result,
          };
        }
        return {
          ...m,
          jobId: undefined,
          content: job.error ?? "Xử lý thất bại. Vui lòng thử lại.",
        };
      })
    );
    if (job.status === "done") {
      setTopToast("Đã xử lý xong file. Vui lòng quay về lịch sử trò chuyện để tiếp tục xử lý.");
    }
  }, []);

  /** Bắt đầu cuộc trò chuyện mới: reset hội thoại về lời chào của bot. */
  const handleNewChat = useCallback(() => {
    setActiveChatId(undefined);
    setAwaitingConfirm(false);
    setMessages([
      {
        id: uid(),
        role: "bot",
        content:
          "Xin chào, tôi là trợ lý AI của CC1. Nếu cần xử lý file, vui lòng đính kèm file tại mục Nguồn tài liệu ngay cột bên trái để tôi hỗ trợ bạn.",
      },
    ]);
  }, []);

  /** Tick/bỏ tick chọn file nguồn. */
  const handleToggleFile = useCallback((id: string) => {
    setFiles((prev) =>
      prev.map((f) => (f.id === id ? { ...f, selected: !f.selected } : f))
    );
  }, []);

  /** Xóa file khỏi danh sách nguồn. */
  const handleDeleteFile = useCallback((id: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== id));
  }, []);

  /**
   * Thêm file mới đã qua verify (mock — chỉ thêm tên vào danh sách) + toast xanh.
   * Chỉ được gọi cho file hợp lệ; verify nằm ở SourcePanel/lib/file-validation.
   */
  const handleAddFile = useCallback((name: string, kind: FileKind) => {
    setFiles((prev) => [...prev, { id: uid(), name, kind, selected: true }]);
    setBottomToast({ message: "Đã tải tệp tin thành công.", tone: "success" });
  }, []);

  /** File bị verify từ chối (sai định dạng / quá 10MB) → toast đỏ tóm tắt. */
  const handleRejectFiles = useCallback((rejected: RejectedFile[]) => {
    setBottomToast({
      message: `Đã bỏ qua ${rejected.length} tệp không hợp lệ (chỉ nhận PDF/XML ≤ 10MB).`,
      tone: "error",
    });
  }, []);

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar
        history={history}
        activeChatId={activeChatId}
        onSelectChat={setActiveChatId}
        onNewChat={handleNewChat}
        files={files}
        onToggleFile={handleToggleFile}
        onDeleteFile={handleDeleteFile}
        onAddFile={handleAddFile}
        onRejectFiles={handleRejectFiles}
      />

      <main className="relative flex min-w-0 flex-1 flex-col bg-white">
        <Header />
        {topToast && (
          <Toast variant="top" message={topToast} onClose={() => setTopToast(null)} />
        )}
        <MessageList messages={messages} onJobDone={handleJobDone} />
        <MessageInput onSend={handleSend} draft={draft} onDraftChange={setDraft} />
      </main>

      <FunctionPanel onSelect={setDraft} />

      {bottomToast && (
        <Toast variant="bottom" tone={bottomToast.tone} message={bottomToast.message} />
      )}
    </div>
  );
}
