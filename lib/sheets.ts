// ---------------------------------------------------------------------------
// GOOGLE SHEETS integration (read + write) via a service account.
//
// This is the swap point — all sheet access lives here and only runs on the
// server (imported by the route handlers in app/api/*). Credentials come from
// account.json in the project root; the spreadsheet id from SHEET_ID (.env.local)
// with a fallback below.
//
// The service account email (client_email in account.json) must have Editor
// access to the sheet. Tabs and their columns:
//   TEAM          id, name, title, phone, role         (role = "owner" | "member")
//   WORK          id, title, details, assigneeId, status, dueDate, createdAt
//   DAILY UPDATE  id, memberId, date, text, createdAt
// ---------------------------------------------------------------------------

import fs from "fs";
import path from "path";
import { google, sheets_v4 } from "googleapis";
import { DailyUpdate, Task, TaskStatus, TeamMember } from "@/lib/types";

const SPREADSHEET_ID =
  process.env.SHEET_ID || "1lMVxU9EBo3ttpj2jN7XURjZvA4-No8U6ALyt2qKmLhE";
const KEY_FILE = path.join(process.cwd(), "account.json");
const SCOPES = ["https://www.googleapis.com/auth/spreadsheets"];

const TAB = { team: "TEAM", work: "WORK", updates: "DAILY UPDATE" } as const;

/** True only when both a spreadsheet id and the service-account key are present. */
export function sheetsConfigured(): boolean {
  return Boolean(SPREADSHEET_ID) && fs.existsSync(KEY_FILE);
}

let _client: sheets_v4.Sheets | null = null;
function sheetsClient(): sheets_v4.Sheets {
  if (_client) return _client;
  const auth = new google.auth.GoogleAuth({ keyFile: KEY_FILE, scopes: SCOPES });
  _client = google.sheets({ version: "v4", auth });
  return _client;
}

// ---- row <-> object helpers ------------------------------------------------

function rowsToObjects(rows?: unknown[][]): Record<string, string>[] {
  if (!rows || rows.length === 0) return [];
  const headers = (rows[0] as unknown[]).map((h) => String(h ?? "").trim().toLowerCase());
  return rows
    .slice(1)
    .filter((r) => (r as unknown[]).some((c) => String(c ?? "").trim() !== ""))
    .map((r) => {
      const obj: Record<string, string> = {};
      headers.forEach((h, i) => {
        obj[h] = String((r as unknown[])[i] ?? "").trim();
      });
      return obj;
    });
}

function pick(row: Record<string, string>, ...keys: string[]): string {
  for (const k of keys) {
    const v = row[k.toLowerCase()];
    if (v !== undefined && v !== "") return v;
  }
  return "";
}

const onlyDigits = (s: string) => (s || "").replace(/\D/g, "");

function normalizeStatus(s: string): TaskStatus {
  const v = s.trim().toLowerCase();
  if (v.startsWith("done") || v === "complete" || v === "completed") return "Done";
  if (v.startsWith("in") || v === "doing" || v === "wip") return "In Progress";
  return "To Do";
}

function mapTeam(rows: Record<string, string>[]): TeamMember[] {
  return rows
    .filter((r) => pick(r, "name"))
    .map((r, i) => ({
      id: pick(r, "id") || `u-${i + 1}`,
      name: pick(r, "name"),
      title: pick(r, "title", "function") || "Team",
      phone: onlyDigits(pick(r, "phone", "whatsapp", "number")),
      role: pick(r, "role").toLowerCase() === "owner" ? "owner" : "member",
    }));
}

function mapTasks(rows: Record<string, string>[]): Task[] {
  return rows
    .filter((r) => pick(r, "title"))
    .map((r, i) => ({
      id: pick(r, "id") || `t-${i + 1}`,
      title: pick(r, "title"),
      details: pick(r, "details", "description"),
      assigneeId: pick(r, "assigneeid", "assignee", "assignee_id"),
      status: normalizeStatus(pick(r, "status")),
      dueDate: pick(r, "duedate", "due", "due_date"),
      createdAt: pick(r, "createdat", "created", "created_at") || pick(r, "duedate", "due"),
    }));
}

function mapUpdates(rows: Record<string, string>[]): DailyUpdate[] {
  return rows
    .filter((r) => pick(r, "text", "update"))
    .map((r, i) => {
      const date = pick(r, "date");
      return {
        id: pick(r, "id") || `d-${i + 1}`,
        memberId: pick(r, "memberid", "member", "member_id", "assigneeid"),
        date,
        text: pick(r, "text", "update"),
        createdAt:
          pick(r, "createdat", "created", "created_at") ||
          (date ? `${date}T00:00:00.000Z` : new Date().toISOString()),
      };
    });
}

// ---- reads -----------------------------------------------------------------

async function readTab(tab: string): Promise<Record<string, string>[]> {
  const res = await sheetsClient().spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: `'${tab}'!A1:Z`,
  });
  return rowsToObjects(res.data.values as unknown[][] | undefined);
}

/** Read all three tabs and map them into the app's typed models. */
export async function loadFromSheets(): Promise<{
  team: TeamMember[];
  tasks: Task[];
  updates: DailyUpdate[];
}> {
  const [teamRows, taskRows, updateRows] = await Promise.all([
    readTab(TAB.team),
    readTab(TAB.work),
    readTab(TAB.updates),
  ]);
  return {
    team: mapTeam(teamRows),
    tasks: mapTasks(taskRows),
    updates: mapUpdates(updateRows),
  };
}

// ---- writes ----------------------------------------------------------------

async function getHeaders(tab: string): Promise<string[]> {
  const res = await sheetsClient().spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: `'${tab}'!1:1`,
  });
  const row = (res.data.values?.[0] as unknown[] | undefined) ?? [];
  return row.map((h) => String(h ?? "").trim());
}

/** Build a row array aligned to the sheet's header order (case-insensitive). */
function rowFromRecord(headers: string[], record: Record<string, unknown>): string[] {
  const keys = Object.keys(record);
  return headers.map((h) => {
    const key = keys.find((k) => k.toLowerCase() === h.toLowerCase());
    return key != null ? String(record[key] ?? "") : "";
  });
}

async function appendRecord(tab: string, record: Record<string, unknown>): Promise<void> {
  const headers = await getHeaders(tab);
  const values = [rowFromRecord(headers, record)];
  await sheetsClient().spreadsheets.values.append({
    spreadsheetId: SPREADSHEET_ID,
    range: `'${tab}'!A1`,
    valueInputOption: "RAW",
    insertDataOption: "INSERT_ROWS",
    requestBody: { values },
  });
}

export const appendMember = (m: TeamMember) =>
  appendRecord(TAB.team, m as unknown as Record<string, unknown>);
export const appendTask = (t: Task) =>
  appendRecord(TAB.work, t as unknown as Record<string, unknown>);
export const appendUpdate = (u: DailyUpdate) =>
  appendRecord(TAB.updates, u as unknown as Record<string, unknown>);

/** 0-based column index -> A1 letter (0 -> A, 26 -> AA). */
function colLetter(index0: number): string {
  let n = index0 + 1;
  let s = "";
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

/** Find the WORK row for `id` and overwrite its status cell. Returns false if not found. */
export async function updateTaskStatus(id: string, status: TaskStatus): Promise<boolean> {
  const headers = await getHeaders(TAB.work);
  const idCol = headers.findIndex((h) => h.toLowerCase() === "id");
  const statusCol = headers.findIndex((h) => h.toLowerCase() === "status");
  if (idCol === -1 || statusCol === -1) {
    throw new Error("WORK tab is missing an 'id' or 'status' column");
  }

  const idLetter = colLetter(idCol);
  const res = await sheetsClient().spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: `'${TAB.work}'!${idLetter}2:${idLetter}`,
  });
  const ids = (res.data.values as unknown[][] | undefined)?.map((r) => String(r[0] ?? "")) ?? [];
  const idx = ids.findIndex((v) => v === id);
  if (idx === -1) return false;

  const rowNumber = idx + 2; // +1 for header row, +1 because the range started at row 2
  await sheetsClient().spreadsheets.values.update({
    spreadsheetId: SPREADSHEET_ID,
    range: `'${TAB.work}'!${colLetter(statusCol)}${rowNumber}`,
    valueInputOption: "RAW",
    requestBody: { values: [[status]] },
  });
  return true;
}
