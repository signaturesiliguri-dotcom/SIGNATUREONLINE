import { NextResponse } from "next/server";
import { appendMember, sheetsConfigured } from "@/lib/sheets";
import { TeamMember } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// POST /api/team — append a team member row to the TEAM tab.
export async function POST(req: Request) {
  if (!sheetsConfigured()) {
    return NextResponse.json({ ok: false, error: "Sheet not configured" }, { status: 400 });
  }
  try {
    const member = (await req.json()) as TeamMember;
    await appendMember(member);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ ok: false, error: (e as Error).message }, { status: 500 });
  }
}
