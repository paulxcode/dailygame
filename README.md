<div align="center">

<img src="public/icon-192.png" width="96" height="96" alt="DailyGame icon" />

<h1>DailyGame</h1>

<p><strong>Turn your goals into a daily quest.</strong></p>

<p>A habit tracker built like an arcade cabinet: one shared daily quest, XP, streaks,<br />
leagues, boss fights and a task library.</p>

[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=white)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com)
[![Electron](https://img.shields.io/badge/Electron-45-47848F?style=for-the-badge&logo=electron&logoColor=white)](https://www.electronjs.org)
[![License](https://img.shields.io/badge/License-MIT-yellow?style=for-the-badge)](LICENSE)

</div>

---

## Screenshots

<!-- Replace the PNG files in docs/screenshots/ with your own captures. -->

| Today | Dashboard |
| :---: | :---: |
| <img width="480" src="docs/screenshots/today.png?v=2" alt="Today screen" /> | <img width="480" src="docs/screenshots/dashboard.png?v=2" alt="Dashboard screen" /> |
| Your tasks, the daily quest, XP, streak and daily target. | Season progress, level, streak, weekly boss, league and a 7-day XP chart. |

| Profile | History |
| :---: | :---: |
| <img width="480" src="docs/screenshots/profile.png?v=2" alt="Profile screen" /> | <img width="480" src="docs/screenshots/history.png?v=2" alt="History screen" /> |
| Player card, badges, career stats and goals. | Totals, streak records and a 365-day completion heatmap. |

## Features

- **Today** — your tasks, a global daily quest, XP and streak, plus "skip today" escapes that cost nothing and earn nothing.
- **Dashboard** — level, league, boss fight, challenges and achievements.
- **Profile** — display name, goals, notifications and themes across five surfaces and eight accents.
- **History** — lifetime stats and a 365-day completion heatmap.
- **Desktop** — tray icon, native reminders and optional start-with-Windows.
- **Offline** — completions queue in `localStorage` and replay when the connection returns.

## Tech stack

| Layer | Tech |
| --- | --- |
| UI | React 19, Vite, Tailwind CSS |
| Backend | Supabase auth, Postgres, row-level security and RPCs |
| Desktop | Electron and electron-builder |
| Tests | Vitest for units, Playwright for the smoke test |

## Quick start

Requirements: Node 22+ and npm, plus a Supabase project. There is no bundled backend.

```bash
npm install
cp .env.example .env   # fill in the Supabase values
npm run dev            # http://127.0.0.1:5173
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the Vite dev server |
| `npm test` | Run the Vitest unit tests |
| `npm run build` | Typecheck and build for production |
| `npm run electron:dev` | Open the desktop shell |
| `npm run dist` | Package the Windows installer |

## Environment

`.env` is never committed.

| Variable | Purpose |
| --- | --- |
| `VITE_SUPABASE_URL` | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Supabase anon key, protected by RLS |
| `VITE_TURNSTILE_SITE_KEY` | Optional Cloudflare Turnstile site key |

## Database

`supabase/schema.sql` is the single idempotent migration and is safe to run repeatedly in
the Supabase SQL editor. It creates the tables, RLS policies and the RPCs the client
prefers: `complete_task`, `uncomplete_task`, `recompute_streak`, `claim_achievements`,
`league_board`, `vote_library`, `join_challenge`, `challenge_board` and `delete_account`.

The client degrades gracefully when an RPC is missing, so the app boots before the SQL is
applied. Streaks, shields, leagues, challenges and account deletion need it.

For the captcha to protect signup, set its secret in Supabase under Authentication →
Settings → Bot protection.

## Before other people sign up

These four things live in the Supabase dashboard, not in this repo:

1. **Run `supabase/schema.sql`** — without it, profiles and tasks cannot be saved.
2. **Authentication → URL Configuration** — set Site URL to wherever the app is served and
   add `http://127.0.0.1:5173` plus any deployed origin to the redirect allowlist.
   Password-reset and email-confirmation links fall back to Site URL otherwise.
3. **Custom SMTP** — the built-in sender is rate limited and often lands in spam, so real
   signups will fail without it.
4. **Turnstile secret** — optional, see above.

## Desktop

`electron/main.js` opens a fixed 688×800 window with a themed title bar on Windows, a tray
icon and reminder notifications. `npm run dist` packages an installer into `release/`.

Installer notes:

- The build is **unsigned**, so Windows SmartScreen shows a warning until it is signed with
  an Authenticode certificate (`CSC_LINK` / `CSC_KEY_PASSWORD`).
- The installer is **not auto-updating**.
- Supabase values are baked in at build time: whoever builds the installer chooses the
  backend every user of that installer talks to.

## License

[MIT](LICENSE)
