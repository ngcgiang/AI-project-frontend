"use client";

import { Bell, LogOut, User } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/lib/hooks/useAuth";

/**
 * Thanh header khung chat: tiêu đề "CC1 Chat", chuông thông báo (chấm đỏ)
 * và avatar người dùng — bấm avatar mở menu đăng xuất.
 */
export default function Header({ title = "CC1 Chat" }: { title?: string }) {
  const { user, signOut } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="flex items-center justify-between border-b border-stone-200 bg-white px-6 py-3">
      <h1 className="text-lg font-bold text-stone-900">{title}</h1>
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label="Thông báo"
          className="relative rounded-full p-2 text-stone-600 hover:bg-stone-100"
        >
          <Bell className="h-5 w-5" />
          {/* Chấm đỏ báo có thông báo mới */}
          <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-red-500" />
        </button>
        <div className="relative">
          <button
            type="button"
            aria-label="Tài khoản"
            onClick={() => setMenuOpen((open) => !open)}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-stone-100 text-stone-600 hover:bg-stone-200"
          >
            <User className="h-4 w-4" />
          </button>
          {menuOpen && (
            <div className="absolute right-0 top-11 z-50 w-56 rounded-lg border border-stone-200 bg-white py-2 shadow-lg">
              <p className="truncate px-4 py-1.5 text-sm font-medium text-stone-800">
                {user?.name ?? "Người dùng"}
              </p>
              <p className="truncate px-4 pb-1.5 text-xs text-stone-500">{user?.email}</p>
              <hr className="my-1 border-stone-100" />
              <button
                type="button"
                onClick={() => signOut({ callbackUrl: "/login" })}
                className="flex w-full items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50"
              >
                <LogOut className="h-4 w-4" /> Đăng xuất
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
