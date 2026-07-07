import type { Metadata } from "next";
import { SessionProvider } from "next-auth/react";
import "./globals.css";

export const metadata: Metadata = {
  title: "CC1 Chat",
  description: "Trợ lý AI của CC1 — Tận tâm vì giá trị bền vững",
};

/**
 * Root layout: bọc toàn app trong SessionProvider của next-auth
 * để các client component dùng được useSession/useAuth.
 */
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi">
      <body>
        <SessionProvider>{children}</SessionProvider>
      </body>
    </html>
  );
}
