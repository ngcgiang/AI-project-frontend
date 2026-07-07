import { NextResponse } from "next/server";
import { auth } from "@/auth";

/**
 * Middleware bảo vệ route: chưa đăng nhập thì đẩy về /login,
 * đã đăng nhập mà vào /login thì đẩy về trang chat chính.
 */
export default auth((req) => {
  const isLoggedIn = Boolean(req.auth);
  const isLoginPage = req.nextUrl.pathname.startsWith("/login");

  if (!isLoggedIn && !isLoginPage) {
    return NextResponse.redirect(new URL("/login", req.nextUrl));
  }
  if (isLoggedIn && isLoginPage) {
    return NextResponse.redirect(new URL("/", req.nextUrl));
  }
  return NextResponse.next();
});

export const config = {
  // Bỏ qua API routes, static files và ảnh — chỉ chặn các page
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|logo.png).*)"],
};
