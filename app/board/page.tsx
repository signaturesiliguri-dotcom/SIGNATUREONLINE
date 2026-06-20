"use client";

import { useMemo, useState } from "react";
import { useApp } from "../providers";
import AppShell from "../components/AppShell";
import Avatar from "../components/Avatar";
import StatusBadge from "../components/StatusBadge";
import WhatsAppButton from "../components/WhatsAppButton";
import { TASK_STATUSES, Task, TaskStatus } from "@/lib/types";
import { nudgeAssigneeMessage, reportToOwnerMessage } from "@/lib/whatsapp";

function formatDue(iso: string): string {
  const d = new Date(iso + "T00:00:00");
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
}

export default function BoardPage() {
  return (
    <AppShell title="Work Board">
      <BoardInner />
    </AppShell>
  );
}

function BoardInner() {
  const { isOwner, currentUser, tasks } = useApp();

  // Owner sees all work; a team member sees only tasks assigned to them.
  const visibleTasks = useMemo(() => {
    if (isOwner) return tasks;
    return tasks.filter((t) => t.assigneeId === currentUser!.id);
  }, [isOwner, tasks, currentUser]);

  return (
    <>
      <div className="page-head">
        <h1>Work Board</h1>
        <p>{isOwner ? "Everyone's tasks. Assign and nudge from here." : "Your tasks for the day."}</p>
      </div>

      {isOwner && <AddTaskForm />}

      {visibleTasks.length === 0 ? (
        <div className="empty">
          <div className="big" aria-hidden>
            🎉
          </div>
          {isOwner ? "No tasks yet. Add one above." : "Nothing assigned to you right now."}
        </div>
      ) : (
        visibleTasks.map((task) => <TaskCard key={task.id} task={task} />)
      )}
    </>
  );
}

function TaskCard({ task }: { task: Task }) {
  const { isOwner, memberById, owner, setTaskStatus } = useApp();
  const assignee = memberById(task.assigneeId);

  return (
    <div className="card">
      <div className="card-top">
        <h3>{task.title}</h3>
        <StatusBadge status={task.status} />
      </div>

      {task.details && <p className="details">{task.details}</p>}

      <div className="meta-row">
        {isOwner && assignee && (
          <span className="who">
            <Avatar name={assignee.name} /> {assignee.name}
          </span>
        )}
        <span>📅 Due {formatDue(task.dueDate)}</span>
      </div>

      <div className="btn-row">
        <select
          className="status-select"
          value={task.status}
          onChange={(e) => setTaskStatus(task.id, e.target.value as TaskStatus)}
          aria-label="Change status"
        >
          {TASK_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        {/* Owner nudges the assignee; a member reports up to the owner. */}
        {isOwner ? (
          assignee ? (
            <WhatsAppButton
              phone={assignee.phone}
              message={nudgeAssigneeMessage(task, assignee)}
              label="Nudge"
              small
            />
          ) : null
        ) : (
          <WhatsAppButton
            phone={owner?.phone ?? ""}
            message={reportToOwnerMessage(task, owner)}
            label="Update owner"
            small
          />
        )}
      </div>
    </div>
  );
}

function AddTaskForm() {
  const { team, addTask } = useApp();
  const members = team.filter((m) => m.role === "member");

  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [details, setDetails] = useState("");
  const [assigneeId, setAssigneeId] = useState(members[0]?.id ?? "");
  const [dueDate, setDueDate] = useState(() => new Date().toISOString().slice(0, 10));

  function submit() {
    if (!title.trim() || !assigneeId) return;
    addTask({ title, details, assigneeId, dueDate });
    setTitle("");
    setDetails("");
    setDueDate(new Date().toISOString().slice(0, 10));
    setOpen(false);
  }

  if (!open) {
    return (
      <button className="btn primary" onClick={() => setOpen(true)} style={{ marginBottom: 16 }}>
        ＋ Assign a task
      </button>
    );
  }

  return (
    <div className="card">
      <div className="section-label" style={{ marginTop: 0 }}>
        New task
      </div>

      <div className="field">
        <label>Task</label>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Call back the new leads"
          autoFocus
        />
      </div>

      <div className="field">
        <label>Details (optional)</label>
        <textarea
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          placeholder="Any context the person needs…"
        />
      </div>

      <div className="field">
        <label>Assign to</label>
        <select value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)}>
          {members.length === 0 && <option value="">No team members yet</option>}
          {members.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name} — {m.title}
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <label>Due date</label>
        <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
      </div>

      <div className="btn-row">
        <button className="btn ghost" onClick={() => setOpen(false)}>
          Cancel
        </button>
        <button className="btn primary" onClick={submit} disabled={!title.trim() || !assigneeId}>
          Add task
        </button>
      </div>
    </div>
  );
}
