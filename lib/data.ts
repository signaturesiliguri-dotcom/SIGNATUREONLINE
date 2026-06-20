import { DailyUpdate, Task, TeamMember } from "@/lib/types";

// ---------------------------------------------------------------------------
// STATIC SEED DATA
//
// This is placeholder data so you can click around the app before wiring up
// Google Sheets. Each array below maps 1:1 to a tab in your sheet:
//
//   seedTeam     ->  "team"          tab
//   seedTasks    ->  "work"          tab
//   seedUpdates  ->  "daily update"  tab
//
// WHEN YOU CONNECT THE SHEET (later):
//   Replace these constants with functions that fetch rows from the Google
//   Sheet (via the Sheets API or a published-CSV endpoint) and map them into
//   the TeamMember / Task / DailyUpdate shapes from lib/types.ts. Nothing in
//   the UI imports the sheet directly — it all goes through this file and the
//   app's state, so the swap stays contained here.
// ---------------------------------------------------------------------------

// Replace the phone numbers with real WhatsApp numbers (country code + number,
// digits only). These are dummy values.
export const seedTeam: TeamMember[] = [
  { id: "u-owner", name: "You (Owner)", title: "Owner / Manager", phone: "919999900000", role: "owner" },
  { id: "u-asha", name: "Asha Rao", title: "Sales", phone: "919876543210", role: "member" },
  { id: "u-vivek", name: "Vivek Nair", title: "Design", phone: "919812345678", role: "member" },
  { id: "u-priya", name: "Priya Shah", title: "Operations", phone: "919900112233", role: "member" },
];

export const seedTasks: Task[] = [
  {
    id: "t-1001",
    title: "Call back the 3 new leads",
    details: "Follow up with leads from yesterday's enquiry form. Note budget + timeline.",
    assigneeId: "u-asha",
    status: "In Progress",
    dueDate: "2026-06-20",
    createdAt: "2026-06-19",
  },
  {
    id: "t-1002",
    title: "Finalise the festive banner",
    details: "Two size variants — Instagram post + WhatsApp status. Brand colours.",
    assigneeId: "u-vivek",
    status: "To Do",
    dueDate: "2026-06-21",
    createdAt: "2026-06-19",
  },
  {
    id: "t-1003",
    title: "Reconcile yesterday's cash sheet",
    details: "Match cash collected against the bills. Flag any mismatch.",
    assigneeId: "u-priya",
    status: "Done",
    dueDate: "2026-06-19",
    createdAt: "2026-06-18",
  },
  {
    id: "t-1004",
    title: "Send quotation to Mehta Traders",
    details: "Use the standard template. CC the owner.",
    assigneeId: "u-asha",
    status: "To Do",
    dueDate: "2026-06-22",
    createdAt: "2026-06-20",
  },
];

export const seedUpdates: DailyUpdate[] = [
  {
    id: "d-9001",
    memberId: "u-asha",
    date: "2026-06-19",
    text: "Spoke to 4 leads, 2 are hot. Sending quotations tomorrow.",
    createdAt: "2026-06-19T17:30:00.000Z",
  },
  {
    id: "d-9002",
    memberId: "u-priya",
    date: "2026-06-19",
    text: "Cash sheet reconciled, all matched. Restocked packaging material.",
    createdAt: "2026-06-19T18:05:00.000Z",
  },
  {
    id: "d-9003",
    memberId: "u-vivek",
    date: "2026-06-19",
    text: "Banner first draft done, waiting on final copy from Asha.",
    createdAt: "2026-06-19T18:20:00.000Z",
  },
];
