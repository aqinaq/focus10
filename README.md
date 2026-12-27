# Focus10

English · [Қазақша](README.kk.md)

[![CI](https://github.com/aqinaq/focus10/actions/workflows/ci.yml/badge.svg)](https://github.com/aqinaq/focus10/actions/workflows/ci.yml)

Tasks, a one-click timer, a daily plan and weekly reports for freelancers who
bill their own time.

**[Open the live demo](https://focus10-ten.vercel.app/app)**. No sign-up: you
get a private guest workspace with three weeks of sample data, which you can
clear with one click or keep by creating an account.

![Focus10 dashboard with a running timer and today's plan](public/app-dashboard.png)

**Stack:** React 19, Vite, Tailwind CSS 4, Express 5, Postgres, Playwright.
Deployed on Vercel with Supabase.

## What it does

- **Timer:** start it from any task. Starting a second one stops the first.
- **Daily plan:** say how much time you have today, and it picks what to work on
  from deadlines, priorities and the work remaining.
- **Reports:** a weekly chart, a split by project, and patterns from the last 28
  days, such as your busiest hours. With too little data, it says so.
- **CSV export** that opens cleanly in Excel.
- **Kazakh and English** throughout, including API errors and CSV headers.

## Engineering decisions

**One running timer, enforced by the database.** Two tabs can press start at the
same moment. A partial unique index makes a second running timer impossible, and
a per-user advisory lock queues simultaneous requests so neither fails.
[timer.js](server/routes/timer.js)

**The planner is pure functions.** It has no database access and takes the date
as input, so any day can be tested. Each task's remaining work is spread over the
days left, so a large task never has to fit into one evening.
[planner.js](server/lib/planner.js)

**Guests become users without copying data.** A guest is a real user row, and
signing up fills in the name, email and password on it. Sample rows are flagged,
so clearing them leaves your own work alone.
[auth.js](server/routes/auth.js), [demo.js](server/lib/demo.js)

**Tests use real Postgres.** API tests connect over TCP to PGlite, which is
Postgres compiled to WebAssembly, so constraints and locks behave as they do in
production. Browser tests start their own in-memory database and never read
`.env`'s.

**Security.** Passwords are hashed with scrypt. Sessions are stored in the
database and can be revoked. Reset links work once, and only their hash is stored.

### Known limits

- The rate limiter counts in memory, so on Vercel the limit applies per function
  instance. A strict limit would need a shared store.
- Days and weeks use one configured timezone (`APP_TZ`), not each user's own.

## Run it locally

You need Node 22.12 or newer. No Postgres installation is required.

```bash
npm install
cp .env.example .env
```

In `.env`, set:

```
DATABASE_URL=postgres://postgres@127.0.0.1:55432/postgres
PG_POOL_MAX=1
```

Then, in two terminals:

```bash
npm run db:local   # local Postgres
npm run dev        # http://localhost:5180
```

The app creates its tables on first start.

| Command | What it does |
|---|---|
| `npm test` | Unit and API tests |
| `npm run test:e2e` | Browser tests (stop `npm run dev` first) |
| `npm run lint` | Lint |
| `npm run build` | Production build |
| `npm run screenshots` | Regenerate the product images from the running app |

The [Kazakh README](README.kk.md) has the full API reference, deployment guide
and design notes.
