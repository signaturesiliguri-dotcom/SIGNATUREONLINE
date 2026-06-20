"use client";

// App-wide state for the static prototype.
//
// Everything the screens read/write goes through this context. It seeds from
// the static data in lib/data.ts and persists to localStorage so that adding a
// member / task / update survives page navigation and refreshes.
//
// When you connect Google Sheets, this is the layer to change: replace the
// seed-and-localStorage logic with reads/writes against your sheet. The screens
// won't need to change because they only ever talk to this context.

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { DailyUpdate, Role, Task, TaskStatus, TeamMember } from "@/lib/types";
import { seedTasks, seedTeam, seedUpdates } from "@/lib/data";

interface AppState {
  /** True once persisted state has loaded on the client (avoids hydration mismatch). */
  ready: boolean;
  currentUserId: string | null;
  currentUser: TeamMember | null;
  isOwner: boolean;
  owner: TeamMember | undefined;
  team: TeamMember[];
  tasks: Task[];
  updates: DailyUpdate[];

  login: (id: string) => void;
  logout: () => void;

  addMember: (input: { name: string; title: string; phone: string }) => void;
  addTask: (input: { title: string; details: string; assigneeId: string; dueDate: string }) => void;
  setTaskStatus: (taskId: string, status: TaskStatus) => void;
  addUpdate: (input: { text: string; date: string }) => void;

  memberById: (id: string) => TeamMember | undefined;
}

const AppContext = createContext<AppState | null>(null);

const STORAGE_KEY = "tdw_state_v1";

interface PersistedShape {
  team: TeamMember[];
  tasks: Task[];
  updates: DailyUpdate[];
  currentUserId: string | null;
}

function uid(prefix: string): string {
  const rand =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}-${rand}`;
}

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

// Fire-and-forget write-through to the Google Sheet. The UI updates optimistically;
// this persists the same change to the sheet in the background and logs on failure.
function syncToSheet(path: string, method: "POST" | "PATCH", body: unknown): void {
  void fetch(path, {
    method,
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  })
    .then(async (res) => {
      if (!res.ok) {
        const detail = await res.text().catch(() => "");
        console.error(`Sheet sync failed (${method} ${path}): ${res.status} ${detail}`);
      }
    })
    .catch((err) => console.error(`Sheet sync failed (${method} ${path})`, err));
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [team, setTeam] = useState<TeamMember[]>(seedTeam);
  const [tasks, setTasks] = useState<Task[]>(seedTasks);
  const [updates, setUpdates] = useState<DailyUpdate[]>(seedUpdates);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  // True once /api/data confirms a live Google Sheet — gates write-through.
  const [sheetsLive, setSheetsLive] = useState(false);

  // Load state once, on the client:
  //   1. restore anything in localStorage (keeps you signed in; works with the
  //      static seed data and offline), then
  //   2. if a Google Sheet is connected, let it override the data. The endpoint
  //      lives at /api/data and reads from lib/sheets.ts — see .env.local.example.
  //      The sheet is the source of truth for reads; if it's not configured or
  //      the fetch fails, we keep the seed/localStorage data.
  useEffect(() => {
    let cancelled = false;

    async function init() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as PersistedShape;
          if (parsed.team?.length) setTeam(parsed.team);
          if (parsed.tasks) setTasks(parsed.tasks);
          if (parsed.updates) setUpdates(parsed.updates);
          if (parsed.currentUserId) setCurrentUserId(parsed.currentUserId);
        }
      } catch {
        // ignore corrupt storage
      }

      try {
        const res = await fetch("/api/data", { cache: "no-store" });
        if (res.ok) {
          const data = (await res.json()) as {
            configured?: boolean;
            team?: TeamMember[];
            tasks?: Task[];
            updates?: DailyUpdate[];
          };
          if (!cancelled && data.configured && data.team && data.tasks && data.updates) {
            setSheetsLive(true);
            setTeam(data.team);
            setTasks(data.tasks);
            setUpdates(data.updates);
          }
        }
      } catch {
        // no sheet connected / offline — keep seed + localStorage data
      }

      if (!cancelled) setReady(true);
    }

    init();
    return () => {
      cancelled = true;
    };
  }, []);

  // Persist whenever anything changes (after initial load).
  useEffect(() => {
    if (!ready) return;
    const payload: PersistedShape = { team, tasks, updates, currentUserId };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore quota errors
    }
  }, [ready, team, tasks, updates, currentUserId]);

  const memberById = useCallback(
    (id: string) => team.find((m) => m.id === id),
    [team],
  );

  const login = useCallback((id: string) => setCurrentUserId(id), []);
  const logout = useCallback(() => setCurrentUserId(null), []);

  const addMember: AppState["addMember"] = useCallback(
    (input) => {
      const member: TeamMember = {
        id: uid("u"),
        name: input.name.trim(),
        title: input.title.trim(),
        phone: input.phone.replace(/\D/g, ""),
        role: "member" as Role,
      };
      setTeam((prev) => [...prev, member]);
      if (sheetsLive) syncToSheet("/api/team", "POST", member);
    },
    [sheetsLive],
  );

  const addTask: AppState["addTask"] = useCallback(
    (input) => {
      const task: Task = {
        id: uid("t"),
        title: input.title.trim(),
        details: input.details.trim(),
        assigneeId: input.assigneeId,
        status: "To Do",
        dueDate: input.dueDate || todayISO(),
        createdAt: todayISO(),
      };
      setTasks((prev) => [task, ...prev]);
      if (sheetsLive) syncToSheet("/api/tasks", "POST", task);
    },
    [sheetsLive],
  );

  const setTaskStatus: AppState["setTaskStatus"] = useCallback(
    (taskId, status) => {
      setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, status } : t)));
      if (sheetsLive) syncToSheet("/api/tasks", "PATCH", { id: taskId, status });
    },
    [sheetsLive],
  );

  const addUpdate: AppState["addUpdate"] = useCallback(
    (input) => {
      if (!currentUserId) return;
      const update: DailyUpdate = {
        id: uid("d"),
        memberId: currentUserId,
        date: input.date || todayISO(),
        text: input.text.trim(),
        createdAt: new Date().toISOString(),
      };
      setUpdates((prev) => [update, ...prev]);
      if (sheetsLive) syncToSheet("/api/updates", "POST", update);
    },
    [currentUserId, sheetsLive],
  );

  const value = useMemo<AppState>(() => {
    const currentUser = team.find((m) => m.id === currentUserId) ?? null;
    return {
      ready,
      currentUserId,
      currentUser,
      isOwner: currentUser?.role === "owner",
      owner: team.find((m) => m.role === "owner"),
      team,
      tasks,
      updates,
      login,
      logout,
      addMember,
      addTask,
      setTaskStatus,
      addUpdate,
      memberById,
    };
  }, [
    ready,
    currentUserId,
    team,
    tasks,
    updates,
    login,
    logout,
    addMember,
    addTask,
    setTaskStatus,
    addUpdate,
    memberById,
  ]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppState {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside <AppProvider>");
  return ctx;
}
