"use client";

import { useMemo, useState } from "react";
import { useApp } from "../providers";
import AppShell from "../components/AppShell";
import Avatar from "../components/Avatar";

function formatDate(iso: string): string {
  const d = new Date(iso + "T00:00:00");
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
}

export default function UpdatesPage() {
  return (
    <AppShell title="Daily Updates">
      <UpdatesInner />
    </AppShell>
  );
}

function UpdatesInner() {
  const { isOwner } = useApp();
  return isOwner ? <OwnerFeed /> : <MemberUpdates />;
}

/* ---------- Team member: log + see own updates ---------- */
function MemberUpdates() {
  const { currentUser, updates, addUpdate } = useApp();
  const [text, setText] = useState("");

  const mine = useMemo(
    () =>
      updates
        .filter((u) => u.memberId === currentUser!.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [updates, currentUser],
  );

  function submit() {
    if (!text.trim()) return;
    addUpdate({ text, date: new Date().toISOString().slice(0, 10) });
    setText("");
  }

  return (
    <>
      <div className="page-head">
        <h1>Daily Updates</h1>
        <p>Log what you got done today. The owner sees it.</p>
      </div>

      <div className="card">
        <div className="field" style={{ marginBottom: 10 }}>
          <label>Today&apos;s update</label>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="What did you do today? Anything blocking you?"
          />
        </div>
        <button className="btn primary" onClick={submit} disabled={!text.trim()}>
          Post update
        </button>
      </div>

      <div className="section-label">Your past updates</div>
      {mine.length === 0 ? (
        <div className="empty">No updates yet. Post your first one above.</div>
      ) : (
        mine.map((u) => (
          <div className="card" key={u.id}>
            <div className="meta-row" style={{ marginTop: 0, marginBottom: 6 }}>
              <span>📅 {formatDate(u.date)}</span>
            </div>
            <div>{u.text}</div>
          </div>
        ))
      )}
    </>
  );
}

/* ---------- Owner: feed of everyone's updates ---------- */
function OwnerFeed() {
  const { updates, memberById } = useApp();

  const sorted = useMemo(
    () => [...updates].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [updates],
  );

  return (
    <>
      <div className="page-head">
        <h1>Daily Updates</h1>
        <p>Latest updates from the whole team.</p>
      </div>

      {sorted.length === 0 ? (
        <div className="empty">No updates posted yet.</div>
      ) : (
        sorted.map((u) => {
          const member = memberById(u.memberId);
          return (
            <div className="card" key={u.id}>
              <div className="card-top">
                <span className="who">
                  <Avatar name={member?.name ?? "?"} />
                  <span>
                    <div style={{ fontWeight: 700 }}>{member?.name ?? "Unknown"}</div>
                    <div style={{ color: "var(--muted)", fontSize: 12 }}>
                      {member?.title} · {formatDate(u.date)}
                    </div>
                  </span>
                </span>
              </div>
              <p className="details" style={{ color: "var(--text)" }}>
                {u.text}
              </p>
            </div>
          );
        })
      )}
    </>
  );
}
