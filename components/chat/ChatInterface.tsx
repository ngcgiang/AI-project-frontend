"use client";

import { useCallback, useEffect, useState } from "react";
import Header from "@/components/layout/Header";
import Sidebar from "@/components/layout/Sidebar";
import FunctionPanel from "@/components/layout/FunctionPanel";
import MessageList from "@/components/chat/MessageList";
import MessageInput from "@/components/chat/MessageInput";
import Toast from "@/components/ui/Toast";
import {
  createConversation,
  deleteDocument,
  getConversations,
  getDocuments,
  getMessages,
  sendMessage,
  uploadDocument,
  GatewayNotConfiguredError,
  type Conversation,
  type Job,
  type Message,
  type SourceFile,
} from "@/lib/api-client";
import type { AcceptedFile, RejectedFile } from "@/lib/file-validation";

/** Sinh id duy nhất cho tin nhắn tạo phía client. */
const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

/** Nội dung + sắc thái của toast góc dưới. */
type BottomToast = { message: string; tone: "success" | "error" };

/** Câu chào mở đầu của bot (UI tĩnh, không phải dữ liệu server). */
const GREETING: Message = {
  id: "greeting",
  role: "bot",
  content:
    "Xin chào, tôi là trợ lý AI của CC1. Nếu cần xử lý file, vui lòng đính kèm file tại mục Nguồn tài liệu ngay cột bên trái để tôi hỗ trợ bạn.",
};

/** Đổi lỗi từ api-client thành thông báo tiếng Việt thân thiện cho người dùng. */
function friendlyError(e: unknown): string {
  if (e instanceof GatewayNotConfiguredError) return e.message;
  return "Không thể kết nối máy chủ. Vui lòng thử lại sau.";
}

/**
 * Màn hình chat chính theo Frame 1 (3 cột):
 * trái = lịch sử + nguồn tài liệu, giữa = hội thoại, phải = chức năng AI.
 *
 * Toàn bộ dữ liệu lấy từ API Gateway qua lib/api-client (không còn mock):
 * gửi tin → gateway trả ack + jobId → JobWatcher polling GET /jobs/{id}
 * → job xong thì thay badge bằng tin kết quả. Việc hiểu người dùng đã
 * "xác nhận" hay chưa do backend/LLM quyết định từ nội dung chat.
 * Ô nhập KHÔNG bị khóa trong lúc job chạy (non-blocking).
 */
export default function ChatInterface() {
  const [messages, setMessages] = useState<Message[]>([GREETING]);
  const [files, setFiles] = useState<SourceFile[]>([]);
  const [history, setHistory] = useState<Conversation[]>([]);
  const [activeChatId, setActiveChatId] = useState<string | undefined>(undefined);
  const [draft, setDraft] = useState("");
  const [topToast, setTopToast] = useState<string | null>(null);
  const [bottomToast, setBottomToast] = useState<BottomToast | null>(null);

  // Toast góc dưới tự ẩn sau 5s
  useEffect(() => {
    if (!bottomToast) return;
    const timer = setTimeout(() => setBottomToast(null), 5000);
    return () => clearTimeout(timer);
  }, [bottomToast]);

  // Load lịch sử trò chuyện + danh sách tài liệu từ gateway khi mở trang.
  // Gateway chưa cấu hình/chưa chạy → giữ danh sách rỗng + toast đỏ (UI vẫn dùng được).
  useEffect(() => {
    (async () => {
      try {
        const [conversations, documents] = await Promise.all([
          getConversations(),
          getDocuments(),
        ]);
        setHistory(conversations);
        setFiles(documents);
      } catch (e) {
        setBottomToast({ message: friendlyError(e), tone: "error" });
      }
    })();
  }, []);

  /**
   * Gửi yêu cầu lên gateway và gắn job chạy nền vào luồng chat.
   *
   * @param text - Nội dung yêu cầu của người dùng.
   * @param refMessageId - id tin nhắn user để kết quả link ngược về.
   */
  const startJob = useCallback(
    async (text: string, refMessageId: string) => {
      try {
        const selectedIds = files.filter((f) => f.selected).map((f) => f.id);
        const { ackText, jobId, conversationId } = await sendMessage(
          text,
          selectedIds,
          refMessageId,
          activeChatId
        );
        // Gateway tạo hội thoại mới nếu chưa có — ghi nhớ để các tin sau cùng thread
        setActiveChatId(conversationId);
        setMessages((prev) => [
          ...prev,
          { id: uid(), role: "bot", content: ackText },
          // Tin "giữ chỗ" cho job: MessageList render JobWatcher + badge polling
          { id: uid(), role: "bot", content: "", jobId },
        ]);
      } catch (e) {
        setMessages((prev) => [
          ...prev,
          { id: uid(), role: "bot", content: friendlyError(e) },
        ]);
      }
    },
    [files, activeChatId]
  );

  /** Người dùng gửi tin nhắn từ ô nhập — chuyển thẳng lên gateway xử lý. */
  const handleSend = useCallback(
    (text: string) => {
      const userMsg: Message = { id: uid(), role: "user", content: text };
      setMessages((prev) => [...prev, userMsg]);
      startJob(text, userMsg.id);
    },
    [startJob]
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

  /** Bắt đầu cuộc trò chuyện mới trên gateway; lỗi thì chỉ reset local. */
  const handleNewChat = useCallback(async () => {
    setMessages([{ ...GREETING, id: uid() }]);
    try {
      const conversation = await createConversation();
      setActiveChatId(conversation.id);
      setHistory((prev) => [conversation, ...prev]);
    } catch {
      // Gateway chưa sẵn sàng: vẫn cho chat — sendMessage sẽ tự tạo conversation
      setActiveChatId(undefined);
    }
  }, []);

  /** Mở lại một cuộc trò chuyện cũ: tải tin nhắn của nó từ gateway. */
  const handleSelectChat = useCallback(async (id: string) => {
    setActiveChatId(id);
    try {
      const loaded = await getMessages(id);
      setMessages(loaded.length > 0 ? loaded : [GREETING]);
    } catch (e) {
      setBottomToast({ message: friendlyError(e), tone: "error" });
    }
  }, []);

  /** Tick/bỏ tick chọn file nguồn (chỉ là ngữ cảnh client, không gọi server). */
  const handleToggleFile = useCallback((id: string) => {
    setFiles((prev) =>
      prev.map((f) => (f.id === id ? { ...f, selected: !f.selected } : f))
    );
  }, []);

  /** Xóa file trên gateway — cập nhật optimistic, lỗi thì khôi phục lại. */
  const handleDeleteFile = useCallback(
    async (id: string) => {
      const snapshot = files;
      setFiles((prev) => prev.filter((f) => f.id !== id));
      try {
        await deleteDocument(id);
      } catch (e) {
        setFiles(snapshot);
        setBottomToast({ message: friendlyError(e), tone: "error" });
      }
    },
    [files]
  );

  /**
   * Upload các file đã qua verify (≤10MB, PDF/XML) lên gateway.
   * Thành công → thêm SourceFile server trả về (tick chọn sẵn) + toast xanh;
   * file nào lỗi → gom lại báo một toast đỏ.
   */
  const handleAddFiles = useCallback(async (accepted: AcceptedFile[]) => {
    const failed: string[] = [];
    for (const item of accepted) {
      try {
        const saved = await uploadDocument(item.file);
        setFiles((prev) => [...prev, { ...saved, selected: true }]);
      } catch {
        failed.push(item.name);
      }
    }
    if (failed.length === 0) {
      setBottomToast({
        message: `Đã tải ${accepted.length} tệp tin thành công.`,
        tone: "success",
      });
    } else {
      setBottomToast({
        message: `Không tải được ${failed.length}/${accepted.length} tệp: ${failed.join(", ")}.`,
        tone: "error",
      });
    }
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
        onSelectChat={handleSelectChat}
        onNewChat={handleNewChat}
        files={files}
        onToggleFile={handleToggleFile}
        onDeleteFile={handleDeleteFile}
        onAddFile={handleAddFiles}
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
