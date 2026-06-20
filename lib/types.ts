// Core data shapes. These mirror the three tabs of the Google Sheet you'll
// connect later:  "team"  ->  TeamMember,  "work"  ->  Task,  "daily update" -> DailyUpdate.

export type Role = "owner" | "member";

export type TaskStatus = "To Do" | "In Progress" | "Done";

export const TASK_STATUSES: TaskStatus[] = ["To Do", "In Progress", "Done"];

/** A row in the "team" tab. */
export interface TeamMember {
  id: string;
  name: string;
  /** Job/function shown on cards, e.g. "Sales", "Design". */
  title: string;
  /** Full international number, digits only, e.g. "919876543210" (91 = India). */
  phone: string;
  role: Role;
}

/** A row in the "work" tab. */
export interface Task {
  id: string;
  title: string;
  details: string;
  /** TeamMember.id of the person responsible. */
  assigneeId: string;
  status: TaskStatus;
  /** ISO date, "YYYY-MM-DD". */
  dueDate: string;
  /** ISO date the task was created. */
  createdAt: string;
}

/** A row in the "daily update" tab. */
export interface DailyUpdate {
  id: string;
  memberId: string;
  /** ISO date the update is for, "YYYY-MM-DD". */
  date: string;
  text: string;
  /** ISO timestamp it was logged. */
  createdAt: string;
}
