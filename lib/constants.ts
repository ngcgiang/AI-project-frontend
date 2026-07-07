/**
 * Config UI tĩnh của app (không phải mock — đây là danh sách tính năng cố định).
 */

/** Card chức năng ở panel "CHỨC NĂNG AI"; prompt được chèn vào ô nhập khi bấm. */
export const AI_FUNCTIONS = [
  { id: "invoice-list", label: "Lập danh sách hóa đơn", prompt: "Lập danh sách hóa đơn từ các file đã chọn" },
  { id: "boq-template", label: "Lập template BOQ", prompt: "Lập template BOQ cho dự án" },
  { id: "pdf-scan", label: "Đọc PDF Scan", prompt: "Đọc và trích xuất dữ liệu từ file PDF scan" },
] as const;
