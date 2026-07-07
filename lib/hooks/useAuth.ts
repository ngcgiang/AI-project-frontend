"use client";

import { signIn, signOut, useSession } from "next-auth/react";

/**
 * Hook gói useSession của next-auth thành interface gọn cho toàn app.
 *
 * @returns user hiện tại (hoặc null), cờ trạng thái và các hàm signIn/signOut.
 */
export function useAuth() {
  const { data: session, status } = useSession();

  return {
    user: session?.user ?? null,
    isAuthenticated: status === "authenticated",
    isLoading: status === "loading",
    signIn,
    signOut,
  };
}
