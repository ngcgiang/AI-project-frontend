import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import MicrosoftEntraID from "next-auth/providers/microsoft-entra-id";

/**
 * Cấu hình Auth.js v5 cho toàn bộ app.
 *
 * Hai cách đăng nhập (KHÔNG cho đăng ký):
 * 1. Credentials — email/mật khẩu. Hiện là MOCK: so khớp với DEMO_EMAIL/DEMO_PASSWORD
 *    trong env. TODO: thay bằng lời gọi API backend thật khi có.
 * 2. Microsoft Entra ID — cần AUTH_MICROSOFT_ENTRA_ID_{ID,SECRET,ISSUER} trong env.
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
       * Xác thực email/mật khẩu người dùng nhập.
       *
       * @param credentials - Cặp email/password từ form login.
       * @returns Thông tin user nếu hợp lệ, null nếu sai (Auth.js sẽ trả lỗi CredentialsSignin).
       */
      async authorize(credentials) {
        const email = credentials?.email as string | undefined;
        const password = credentials?.password as string | undefined;
        if (!email || !password) return null;

        // MOCK: so khớp tài khoản demo từ env. TODO: gọi API backend xác thực thật.
        const demoEmail = process.env.DEMO_EMAIL ?? "demo@cc1.vn";
        const demoPassword = process.env.DEMO_PASSWORD ?? "Cc1@2026";
        if (email.toLowerCase() === demoEmail.toLowerCase() && password === demoPassword) {
          return {
            id: "demo-user",
            name: "Người dùng CC1",
            email: demoEmail,
          };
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
});
