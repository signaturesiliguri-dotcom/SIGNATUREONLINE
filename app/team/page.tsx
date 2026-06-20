"use client";

import { useState } from "react";
import { useApp } from "../providers";
import AppShell from "../components/AppShell";
import Avatar from "../components/Avatar";
import WhatsAppButton from "../components/WhatsAppButton";
import { sayHelloMessage } from "@/lib/whatsapp";

export default function TeamPage() {
  return (
    <AppShell title="Manage Team">
      <TeamInner />
    </AppShell>
  );
}

function TeamInner() {
  const { isOwner, team, tasks } = useApp();

  // Team management is owner-only.
  if (!isOwner) {
    return (
      <>
        <div className="page-head">
          <h1>Manage Team</h1>
        </div>
        <div className="notice">Only the owner can manage the team.</div>
      </>
    );
  }

  const members = team.filter((m) => m.role === "member");

  function openTasks(memberId: string) {
    return tasks.filter((t) => t.assigneeId === memberId && t.status !== "Done").length;
  }

  return (
    <>
      <div className="page-head">
        <h1>Manage Team</h1>
        <p>Add people and reach them on WhatsApp.</p>
      </div>

      <AddMemberForm />

      <div className="section-label">
        Team members ({members.length})
      </div>

      {members.length === 0 ? (
        <div className="empty">No team members yet. Add the first one above.</div>
      ) : (
        members.map((m) => (
          <div className="card" key={m.id}>
            <div className="card-top">
              <span className="who">
                <Avatar name={m.name} large />
                <span>
                  <div className="name" style={{ fontWeight: 700 }}>
                    {m.name}
                  </div>
                  <div className="sub" style={{ color: "var(--muted)", fontSize: 12.5 }}>
                    {m.title} · +{m.phone}
                  </div>
                </span>
              </span>
            </div>

            <div className="meta-row">
              <span>📋 {openTasks(m.id)} open task(s)</span>
            </div>

            <div className="btn-row">
              <WhatsAppButton phone={m.phone} message={sayHelloMessage(m)} label="Message" small />
            </div>
          </div>
        ))
      )}
    </>
  );
}

function AddMemberForm() {
  const { addMember } = useApp();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [title, setTitle] = useState("");
  const [phone, setPhone] = useState("");

  function submit() {
    if (!name.trim() || !phone.replace(/\D/g, "")) return;
    addMember({ name, title: title.trim() || "Team", phone });
    setName("");
    setTitle("");
    setPhone("");
    setOpen(false);
  }

  if (!open) {
    return (
      <button className="btn primary" onClick={() => setOpen(true)}>
        ＋ Add team member
      </button>
    );
  }

  return (
    <div className="card">
      <div className="section-label" style={{ marginTop: 0 }}>
        New team member
      </div>

      <div className="field">
        <label>Name</label>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" autoFocus />
      </div>

      <div className="field">
        <label>Role / function</label>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Sales" />
      </div>

      <div className="field">
        <label>WhatsApp number (with country code)</label>
        <input
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="e.g. 919876543210"
          inputMode="numeric"
        />
      </div>

      <div className="btn-row">
        <button className="btn ghost" onClick={() => setOpen(false)}>
          Cancel
        </button>
        <button
          className="btn primary"
          onClick={submit}
          disabled={!name.trim() || !phone.replace(/\D/g, "")}
        >
          Add member
        </button>
      </div>
    </div>
  );
}
