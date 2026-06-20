import { NextResponse } from "next/server";
import { loadFromSheets, sheetsConfigured } from "@/lib/sheets";

// Server-side data endpoint. The browser calls this on load (see app/providers.tsx).
// Reading on the server keeps the service-account credentials off the client.
//
//   - account.json / SHEET_ID missing -> { configured: false }, app uses the static seed.
//   - configured                      -> { configured: true, team, tasks, updates } from the sheet.

export const runtime = "nodejs";
export const dynamic = "force-dynamic"; // always read the latest from the sheet

export async function GET() {
  if (!sheetsConfigured()) {
    return NextResponse.json({ configured: false });
  }
  try {
    const data = await loadFromSheets();
    return NextResponse.json({ configured: true, ...data });
  } catch (err) {
    // 502 -> the client keeps the seed/localStorage data instead of wiping it.
    return NextResponse.json(
      { configured: true, error: (err as Error).message },
      { status: 502 },
    );
  }
}
