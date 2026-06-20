"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useApp } from "../providers";
import BottomNav from "./BottomNav";

/**
 * Wraps every logged-in screen: waits for state to load, bounces to /login if
 * nobody is signed in, and renders the top bar + bottom nav around the page.
 */
export default function AppShell({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const router = useRouter();
  const { ready, currentUser, logout } = useApp();

  useEffect(() => {
    if (ready && !currentUser) router.replace("/login");
  }, [ready, currentUser, router]);

  if (!ready || !currentUser) {
    return (
      <div className="shell">
        <div className="empty" style={{ marginTop: 80 }}>
          Loading…
        </div>
      </div>
    );
  }

  return (
    <div className="shell">
      <header className="topbar">
        <div>
          <div className="title">{title}</div>
          <div className="who">
            {currentUser.name} · {currentUser.role === "owner" ? "Owner" : currentUser.title}
          </div>
        </div>
        <button
          className="logout"
          onClick={() => {
            logout();
            router.replace("/login");
          }}
        >
          Switch user
        </button>
      </header>

      <main className="content">{children}</main>

      <BottomNav />
    </div>
  );
}
