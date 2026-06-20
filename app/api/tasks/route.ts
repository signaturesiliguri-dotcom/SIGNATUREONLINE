import { NextResponse } from "next/server";
import { appendTask, sheetsConfigured, updateTaskStatus } from "@/lib/sheets";
import { Task, TaskStatus } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// POST /api/tasks — append a new task row to the WORK tab.
export async function POST(req: Request) {
  if (!sheetsConfigured()) {
    return NextResponse.json({ ok: false, error: "Sheet not configured" }, { status: 400 });
  }
  try {
    const task = (await req.json()) as Task;
    await appendTask(task);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ ok: false, error: (e as Error).message }, { status: 500 });
  }
}

// PATCH /api/tasks — update a task's status in place ({ id, status }).
export async function PATCH(req: Request) {
  if (!sheetsConfigured()) {
    return NextResponse.json({ ok: false, error: "Sheet not configured" }, { status: 400 });
  }
  try {
    const { id, status } = (await req.json()) as { id: string; status: TaskStatus };
    const found = await updateTaskStatus(id, status);
    return NextResponse.json({ ok: found });
  } catch (e) {
    return NextResponse.json({ ok: false, error: (e as Error).message }, { status: 500 });
  }
}
