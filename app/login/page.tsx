"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useApp } from "../providers";
import Avatar from "../components/Avatar";

// Simple "pick who you are" login. No passwords — this is a prototype so you
// can instantly see the owner view vs. a team-member view. Swap for real auth
// later if you need it.
export default function LoginPage() {
  const router = useRouter();
  const { ready, team, currentUser, login } = useApp();

  // If already signed in, skip the picker.
  useEffect(() => {
    if (ready && currentUser) router.replace("/board");
  }, [ready, currentUser, router]);

  function choose(id: string) {
    login(id);
    router.replace("/board");
  }

  const owner = team.find((m) => m.role === "owner");
  const members = team.filter((m) => m.role === "member");

  return (
    <div className="shell">
      <div className="login-wrap">
        <div className="hero">
          <div className="logo" aria-hidden>
            🗂️
          </div>
          <h1>Team Daily Work</h1>
          <p>Who&apos;s signing in?</p>
        </div>

        {owner && (
          <>
            <div className="section-label">Owner</div>
            <button className="person-btn" onClick={() => choose(owner.id)}>
              <Avatar name={owner.name} large />
              <span>
                <div className="name">{owner.name}</div>
                <div className="sub">Sees & assigns everything</div>
              </span>
              <span className="role-pill">Owner</span>
            </button>
          </>
        )}

        <div className="section-label">Team members</div>
        {members.map((m) => (
          <button key={m.id} className="person-btn" onClick={() => choose(m.id)}>
            <Avatar name={m.name} large />
            <span>
              <div className="name">{m.name}</div>
              <div className="sub">{m.title} · sees only their own work</div>
            </span>
            <span className="chev" aria-hidden>
              ›
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
