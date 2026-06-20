# Team Daily Work

A simple, mobile-friendly Next.js app to assign and manage your team's daily work.

- **Owner** sees and assigns everything.
- **Team members** see only their own work.
- **Follow-ups happen on WhatsApp** via pre-filled chat links (a button on every task).
- Data currently comes from **static placeholder data** so you can click around. It's
  structured to map onto a **Google Sheet with three tabs** (`work`, `team`, `daily update`)
  when you're ready to connect it.

## Screens

| Screen | Owner | Team member |
| --- | --- | --- |
| **Work Board** | All tasks; assign new tasks; nudge the assignee on WhatsApp | Only their own tasks; send the owner an update on WhatsApp |
| **Manage Team** | Add members; message anyone on WhatsApp | (Hidden — owner only) |
| **Daily Updates** | Feed of everyone's updates | Log today's update; see their own history |

## Running it

You need **Node.js 20+** installed (it's not currently on this machine).
Download it from <https://nodejs.org> (the LTS build), then in this folder:

```bash
npm install
npm run dev
```

Open <http://localhost:3000>. On the login screen, pick **You (Owner)** to see the owner
view, or pick a team member to see the restricted view. Use **Switch user** (top-right) to
jump between people.

> The app is built mobile-first. To preview it as a phone, open your browser's dev tools
> and toggle the device/responsive view.

### If `npm install` complains about the Next.js version

`package.json` pins `"next": "15.5.19"`. If that exact patch isn't available on npm, change
it to `"~15.5.0"` (latest 15.5.x) and run `npm install` again.

## How the data is wired

The app is connected to a **Google Sheet via a service account** (read **and** write). Nothing
in the UI talks to the sheet directly — it all flows through a small server-side layer:

- **`lib/sheets.ts`** — the only file that talks to Google Sheets. Authenticates with the
  service-account key, reads the three tabs, maps rows into the typed shapes, and appends /
  updates rows. This is the single swap point.
- **`app/api/data/route.ts`** — `GET` returns all data from the sheet (server-side, so the
  credentials never reach the browser). Falls back to `{ configured: false }` if the sheet
  isn't set up, in which case the app uses the static seed in `lib/data.ts`.
- **`app/api/team` · `app/api/tasks` · `app/api/updates`** — `POST`/`PATCH` routes that write
  new members, tasks, status changes, and daily updates back to the sheet.
- **`app/providers.tsx`** — on load it reads `/api/data`; the sheet becomes the source of
  truth. UI actions update instantly (optimistic) and write through to the sheet in the
  background.
- **`lib/types.ts`** — the row shapes; **`lib/data.ts`** — the offline static seed (used only
  when the sheet isn't configured).

### Configuration (already done on this machine)

1. **`account.json`** (service-account key) sits in the project root — **gitignored**, never commit it.
2. The sheet is shared with the service account's `client_email` as **Editor**.
3. **`.env.local`** holds `SHEET_ID` (the long id from the sheet URL). See `.env.local.example`.

Remove `account.json` (or unset `SHEET_ID`) to fall back to static seed data.

### Tab columns (case-insensitive headers; extra columns ignored)

| Tab | Columns |
| --- | --- |
| `TEAM` | `id, name, title, phone, role` &nbsp;(`role` = `owner` or `member`) |
| `WORK` | `id, title, details, assigneeId, status, dueDate, createdAt` |
| `DAILY UPDATE` | `id, memberId, date, text, createdAt` |

> **Note on writes:** UI changes are saved to the sheet in the background. They are *not*
> rolled back in the UI if the sheet write fails (failures are logged to the browser console).
> Reads are always live from the sheet on the next load.

## WhatsApp links

Buttons use the official click-to-chat format: `https://wa.me/<number>?text=<message>`.
Numbers must be the **full international number, digits only** (e.g. `919876543210`). Edit the
`phone` column in the **TEAM** tab of your sheet to set real numbers. The helpers live in
`lib/whatsapp.ts`.

## Tech

- Next.js 15 (App Router) + React 19 + TypeScript
- Plain CSS (no UI framework) — see `app/globals.css`
- Client-side state via React Context (`app/providers.tsx`)
