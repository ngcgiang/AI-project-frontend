import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import MicrosoftEntraID from "next-auth/providers/microsoft-entra-id";
import { login } from "@/lib/api-client";

/**
 * Cấu hình Auth.js v5 cho toàn bộ app.
 *
 * Hai cách đăng nhập (KHÔNG cho đăng ký):
 * 1. Credentials — email/mật khẩu, xác thực qua API Gateway POST /auth/login.
 *    Khi CHƯA cấu hình NEXT_PUBLIC_API_GATEWAY_URL → fallback tài khoản demo
 *    từ env để dev UI (xem authorize bên dưới).
 * 2. Microsoft Entra ID — cần AUTH_MICROSOFT_ENTRA_ID_{ID,SECRET,ISSUER} trong env.
 *
 * accessToken gateway trả về được giữ trong JWT (callback jwt) và expose ra
 * session (callback session) để lib/api-client gắn vào header Authorization.
 */
export const { handlers, auth, signIn, signOut } = NextAuth({
  // Tin host từ header (bắt buộc khi self-host/`next start`, tránh lỗi UntrustedHost)
  trustHost: true,
  providers: [
    Credentials({
      name: "Email và mật khẩu",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Mật khẩu", type: "password" },
      },
      /**
       * Xác thực email/mật khẩu qua API Gateway.
       *
       * @param credentials - Cặp email/password từ form login.
       * @returns User (kèm accessToken) nếu hợp lệ, null nếu sai thông tin.
       */
      async authorize(credentials) {
        const email = credentials?.email as string | undefined;
        const password = credentials?.password as string | undefined;
        if (!email || !password) return null;

        // GATEWAY: POST /auth/login — đường chính khi gateway đã cấu hình
        if (process.env.NEXT_PUBLIC_API_GATEWAY_URL) {
          const result = await login(email, password);
          if (!result) return null;
          return {
            id: result.user.id,
            name: result.user.name,
            email: result.user.email,
            accessToken: result.accessToken,
          };
        }

        // FALLBACK DEV — chỉ chạy khi CHƯA khai báo NEXT_PUBLIC_API_GATEWAY_URL,
        // để vẫn vào được UI lúc backend chưa sẵn sàng. Xóa khi gateway ổn định.
        const demoEmail = process.env.DEMO_EMAIL ?? "demo@cc1.vn";
        const demoPassword = process.env.DEMO_PASSWORD ?? "Cc1@2026";
        if (email.toLowerCase() === demoEmail.toLowerCase() && password === demoPassword) {
          return { id: "demo-user", name: "Người dùng CC1", email: demoEmail };
        }
        return null;
      },
    }),
    // Chỉ đăng ký provider Entra khi env đã cấu hình đủ — provider thiếu issuer
    // sẽ gây lỗi InvalidEndpoints làm hỏng MỌI lời gọi auth() (kể cả middleware)
    ...(process.env.AUTH_MICROSOFT_ENTRA_ID_ID &&
    process.env.AUTH_MICROSOFT_ENTRA_ID_SECRET &&
    process.env.AUTH_MICROSOFT_ENTRA_ID_ISSUER
      ? [
          MicrosoftEntraID({
            clientId: process.env.AUTH_MICROSOFT_ENTRA_ID_ID,
            clientSecret: process.env.AUTH_MICROSOFT_ENTRA_ID_SECRET,
            issuer: process.env.AUTH_MICROSOFT_ENTRA_ID_ISSUER,
          }),
        ]
      : []),
  ],
  pages: {
    // Dùng trang login tự dựng thay cho trang mặc định của Auth.js
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
  },
  callbacks: {
    /** Giữ accessToken của gateway vào JWT ngay sau khi đăng nhập thành công. */
    async jwt({ token, user }) {
      if (user?.accessToken) token.accessToken = user.accessToken;
      return token;
    },
    /** Expose accessToken ra session để client (api-client) dùng gọi gateway. */
    async session({ session, token }) {
      session.accessToken = token.accessToken;
      return session;
    },
  },
});
