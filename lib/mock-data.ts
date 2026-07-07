import type { Message, SourceFile } from "@/lib/api-client";

/**
 * Dữ liệu mẫu (mock) để test giao diện chat theo Frame 1.
 * Khi nối backend thật thì thay bằng dữ liệu fetch từ API.
 */

/** Lịch sử trò chuyện hiển thị ở sidebar trái. */
export const MOCK_CHAT_HISTORY = [
  { id: "chat-1", title: "Tra cứu quý 3" },
  { id: "chat-2", title: "Báo cáo thuế" },
];

/** Danh sách file trong panel Nguồn tài liệu (HoaDon_04 là file lỗi). */
export const MOCK_SOURCE_FILES: SourceFile[] = [
  { id: "f1", name: "HoaDon_01.pdf", kind: "pdf", selected: true },
  { id: "f2", name: "HoaDon_02.pdf", kind: "pdf", selected: true },
  { id: "f3", name: "HoaDon_03.pdf", kind: "pdf", selected: false },
  { id: "f4", name: "HoaDon_04.pdf", kind: "pdf", selected: false, error: true },
  { id: "f5", name: "DSHoaDon.xlsx", kind: "xlsx", selected: false },
];

/** Kịch bản hội thoại mở đầu đúng theo Frame 1 (kết thúc ở bước chờ Xác nhận). */
export const MOCK_INITIAL_MESSAGES: Message[] = [
  {
    id: "m1",
    role: "bot",
    content:
      "Xin chào, tôi là trợ lý AI của CC1. Nếu cần xử lý file, vui lòng đính kèm file tại mục Nguồn tài liệu ngay cột bên trái để tôi hỗ trợ bạn.",
  },
  {
    id: "m2",
    role: "bot",
    content:
      "Tôi đã nhận được file đính kèm từ bạn. Bạn cần hỗ trợ gì từ các tài liệu đã đính kèm?",
  },
  {
    id: "m3",
    role: "bot",
    content:
      'Bạn cần lập danh sách với các hóa đơn này? Nhắn "Xác nhận" để tôi tiến hành xử lý.',
    bullets: ["HoaDon_01.pdf", "HoaDon_02.pdf"],
  },
];

/** Prompt gợi ý khi bấm card ở panel Chức năng AI. */
export const AI_FUNCTIONS = [
  { id: "invoice-list", label: "Lập danh sách hóa đơn", prompt: "Lập danh sách hóa đơn từ các file đã chọn" },
  { id: "boq-template", label: "Lập template BOQ", prompt: "Lập template BOQ cho dự án" },
  { id: "pdf-scan", label: "Đọc PDF Scan", prompt: "Đọc và trích xuất dữ liệu từ file PDF scan" },
];
