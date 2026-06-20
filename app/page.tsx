"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useApp } from "./providers";

export default function Home() {
  const router = useRouter();
  const { ready, currentUser } = useApp();

  useEffect(() => {
    if (!ready) return;
    router.replace(currentUser ? "/board" : "/login");
  }, [ready, currentUser, router]);

  return (
    <div className="shell">
      <div className="empty" style={{ marginTop: 80 }}>
        Loading…
      </div>
    </div>
  );
}
