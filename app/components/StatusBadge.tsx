import { TaskStatus } from "@/lib/types";

const CLASS: Record<TaskStatus, string> = {
  "To Do": "todo",
  "In Progress": "progress",
  Done: "done",
};

export default function StatusBadge({ status }: { status: TaskStatus }) {
  return <span className={`badge ${CLASS[status]}`}>{status}</span>;
}
