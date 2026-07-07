// Route handler NextAuth — chỉ re-export handlers đã cấu hình trong auth.ts
import { handlers } from "@/auth";

export const { GET, POST } = handlers;
