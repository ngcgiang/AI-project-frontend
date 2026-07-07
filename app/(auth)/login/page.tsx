"use client";

import { useState, type FormEvent } from "react";
import { signIn } from "next-auth/react";
import { Loader2 } from "lucide-react";

/** Icon 4 ô vuông của Microsoft (inline SVG, đúng màu thương hiệu). */
function MicrosoftIcon() {
  return (
    <svg viewBox="0 0 21 21" className="h-4 w-4" aria-hidden>
      <rect x="1" y="1" width="9" height="9" fill="#f25022" />
      <rect x="11" y="1" width="9" height="9" fill="#7fba00" />
      <rect x="1" y="11" width="9" height="9" fill="#00a4ef" />
      <rect x="11" y="11" width="9" height="9" fill="#ffb900" />
    </svg>
  );
}

/**
 * Trang đăng nhập: form email/mật khẩu (Credentials) + nút Microsoft Entra ID.
 * KHÔNG có chức năng đăng ký tài khoản.
 */
export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  /**
   * Đăng nhập bằng email/mật khẩu qua provider Credentials.
   * Dùng redirect:false để tự hiển thị lỗi, thành công thì chuyển về trang chat.
   */
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await signIn("credentials", { email, password, redirect: false });
      if (res?.error) {
        setError("Email hoặc mật khẩu không đúng. Vui lòng thử lại.");
        return;
      }
      // Dùng location.href (thay vì router.push) để middleware đọc session cookie mới
      window.location.href = "/";
    } catch {
      setError("Không thể kết nối máy chủ. Vui lòng thử lại sau.");
    } finally {
      setLoading(false);
    }
  };

  /** Đăng nhập qua Microsoft Entra ID (OAuth redirect). */
  const handleMicrosoft = () => {
    signIn("microsoft-entra-id", { redirectTo: "/" });
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface px-4">
      <div className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-8 shadow-sm">
        <div className="mb-6 flex flex-col items-center gap-3">
          {/* Logo CC1 — copy file vào public/logo.png để hiển thị */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="CC1" className="h-14 w-auto" />
          <div className="text-center">
            <h1 className="text-xl font-bold text-stone-900">Đăng nhập CC1 Chat</h1>
            <p className="mt-1 text-sm text-stone-500">
              Trợ lý AI của CC1 — Tận tâm vì giá trị bền vững
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-stone-700">
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ban@cc1.vn"
              className="w-full rounded-lg border border-stone-300 px-3.5 py-2.5 text-sm outline-none focus:border-cc1 focus:ring-2 focus:ring-cc1/20"
            />
          </div>
          <div>
            <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-stone-700">
              Mật khẩu
            </label>
            <input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-lg border border-stone-300 px-3.5 py-2.5 text-sm outline-none focus:border-cc1 focus:ring-2 focus:ring-cc1/20"
            />
          </div>

          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-cc1 px-4 py-2.5 text-sm font-medium text-white hover:bg-cc1-dark disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            Đăng nhập
          </button>
        </form>

        <div className="my-5 flex items-center gap-3 text-xs text-stone-400">
          <span className="h-px flex-1 bg-stone-200" />
          hoặc
          <span className="h-px flex-1 bg-stone-200" />
        </div>

        <button
          type="button"
          onClick={handleMicrosoft}
          className="flex w-full items-center justify-center gap-2.5 rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-sm font-medium text-stone-700 hover:bg-stone-50"
        >
          <MicrosoftIcon />
          Đăng nhập với Microsoft
        </button>
      </div>
    </div>
  );
}
