import { redirect } from "next/navigation";
import { auth } from "@/auth";

/**
 * Layout nhóm (dashboard): guard session phía server —
 * chưa đăng nhập thì redirect về /login (lớp chặn thứ 2 sau middleware).
 */
export default async function DashboardLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const session = await auth();
  if (!session) redirect("/login");

  return <>{children}</>;
}
