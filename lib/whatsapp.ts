// Helpers for building pre-filled WhatsApp "click to chat" links.
// Format: https://wa.me/<number>?text=<url-encoded message>
// The number must be the full international number, digits only (no +, spaces or -).

import { Task, TeamMember } from "@/lib/types";

/** Build a wa.me link that opens a chat with `phone`, pre-filled with `message`. */
export function buildWhatsAppLink(phone: string, message: string): string {
  const digits = (phone || "").replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

function prettyDate(iso: string): string {
  // "2026-06-21" -> "21 Jun"
  const d = new Date(iso + "T00:00:00");
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

/** Owner -> assignee: a nudge asking for a status update on a task. */
export function nudgeAssigneeMessage(task: Task, assignee: TeamMember): string {
  return (
    `Hi ${assignee.name.split(" ")[0]}, quick nudge on your task:\n` +
    `"${task.title}" (due ${prettyDate(task.dueDate)}).\n` +
    `Current status: ${task.status}. Can you share an update?`
  );
}

/** Member -> owner: send a quick update about a task. */
export function reportToOwnerMessage(task: Task, owner: TeamMember | undefined): string {
  const hi = owner ? `Hi ${owner.name.split(" ")[0]}, ` : "Hi, ";
  return `${hi}update on "${task.title}":\n`;
}

/** Owner -> member: a plain hello (used on the Manage Team screen). */
export function sayHelloMessage(member: TeamMember): string {
  return `Hi ${member.name.split(" ")[0]}, `;
}
