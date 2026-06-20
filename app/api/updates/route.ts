import { NextResponse } from "next/server";
import { appendUpdate, sheetsConfigured } from "@/lib/sheets";
import { DailyUpdate } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// POST /api/updates — append a daily update row to the DAILY UPDATE tab.
export async function POST(req: Request) {
  if (!sheetsConfigured()) {
    return NextResponse.json({ ok: false, error: "Sheet not configured" }, { status: 400 });
  }
  try {
    const update = (await req.json()) as DailyUpdate;
    await appendUpdate(update);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ ok: false, error: (e as Error).message }, { status: 500 });
  }
}
