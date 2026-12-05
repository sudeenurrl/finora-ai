# Finora AI

Finora AI is a futuristic macOS desktop personal finance experience designed to
make money feel clearer, calmer, and more in your control. This repository is
the starting point for a public portfolio project and uses fictional data only.

## Project status

**Implemented in this checkpoint**

- A responsive Finora AI welcome screen
- A React and TypeScript frontend scaffolded with Vite
- Tailwind CSS v4 configured through its Vite plugin
- Reduced-motion support for the animated brand mark
- An Electron desktop shell with a secure renderer configuration
- A macOS desktop window with a 1280 × 800 initial size
- An interactive welcome screen and navigable finance workspace
- A fictional financial overview with calculated balances, monthly summaries,
  cash-flow and spending charts, recent transactions, savings goals, and an
  insights preview
- Demo transactions, accounts, and savings goals screens
- Collapsible navigation and persistent light/dark themes
- Separate Demo Mode and Personal Mode; personal mode begins with empty records
- A guided three-step personal onboarding flow, with a separate Explore Demo path
- Optional session-only preferred name and generated avatar initials
- Optional paycheck setup using the same paycheck planner and validated cent calculations
- Session-only financial priority preferences, editable in Personal Mode settings
- Paycheck planning for weekly, biweekly, semimonthly, and monthly schedules
- Integer-cent allocation editing, custom categories, pay-period navigation,
  allocation charts, savings summaries, and over-budget warnings
- Weekly and estimated monthly personal overview projections
- A versioned SQLite account, profile, priority, and paycheck storage foundation

**Planned for future checkpoints**

- Budget management and analytics pages
- An AI Financial Copilot
- Registration and sign-in screens, and connecting explicitly saved Personal Mode data to accounts
- Completed personal transactions and account balance tracking

Demo Mode uses fictional information only. Personal Mode displays only data
entered during the current app session; personal paycheck plans are held in
React state and are cleared when the app closes. Personal names and financial
priorities are also session-only preferences. Reopening onboarding preserves
existing paycheck plans; profile and priority changes are managed in Settings.
Personal Mode's current onboarding and paycheck flows remain session-only and
are not automatically written to the new database. Nothing is sent to an
external service or combined with fictional demo data. Personal Mode does not yet track completed
transactions or account balances. Financial priorities are not funded savings
goals or completed transactions.
This project does not connect to real bank accounts or process credit card
credentials.

## Technology

- Electron
- React and TypeScript
- Vite
- Tailwind CSS v4
- Motion for React
- Lucide React
- Recharts
- Vitest for calculation tests

## Privacy and safety principles

- Demo financial information will be fictional.
- No real banking connections or credit card credentials are used.
- No API keys or secrets are needed to run the frontend in this checkpoint.
- Personal-mode paycheck information remains in memory for the current session.
- Personal profile details and selected priorities remain in memory for the current session.
- Development uses free, open-source tools.

## Local database foundation

The Electron main process initializes a versioned SQLite database at
`app.getPath('userData')/finora.sqlite`, outside the repository. It uses
Electron's built-in `node:sqlite` module; the installed Electron 45.6.1 runtime
was verified to provide Node.js 24.23.0 and `DatabaseSync`. The host Node
version is not used for the running desktop database. On POSIX systems the
database file is restricted to owner read/write permissions.

Schema migration version 1 defines accounts with unique normalized email
addresses and scrypt credential parameters, user profiles and financial
priorities, account-owned paycheck plans, and account-owned allocations.
Monetary values are stored as integer cents. Repository methods validate
inputs, use parameterized SQL, enforce foreign keys and account scoping, and
perform updates transactionally. Passwords are hashed in the Electron main
process using Node.js `crypto.scrypt` with a random 16-byte salt, work factors
`N=32768`, `r=8`, `p=1`, and a 64-byte derived key; verification uses
`timingSafeEqual`. Password hashes are never returned by account lookup
methods.

Database and password services are not exposed to the renderer; there is no
preload bridge or login/registration UI in this checkpoint. The database is
initialized, but existing session-only profile and paycheck state is not
automatically saved. SQLite is **not encrypted at rest**; local database
contents remain readable to processes with access to the user's files. This
foundation does not add bank connections, external APIs, or completed
transactions.

The desktop app can still be developed with Node.js 20.19+ or 22.12+ as
described above because its database runs on Electron's bundled runtime.
Running the SQLite automated tests requires host Node.js 22.12+ because
Node.js 20 does not include `node:sqlite`.

## Run the desktop app locally

Requirements: Node.js 20.19+ or 22.12+, and npm.

### Using VS Code

Open the repository root in VS Code, install the frontend dependencies once,
then select **Finora AI: Run and Debug** in the Run and Debug sidebar and press
**F5**. The launch configuration runs `npm run desktop:dev` from `frontend/`,
starts Vite before Electron, and enables frontend hot reload. Stop the debug
session with **Shift+F5**; this stops the development app and its Vite server.
The Electron shell allows only one running app instance, preventing duplicate
windows if the launch configuration is started again.

```sh
cd frontend
npm install
```

### Using the terminal

```sh
cd ~/Desktop/Finora-AI/frontend
npm install
npm run desktop:dev
```

`npm run desktop:dev` starts Vite on the loopback interface and opens Finora AI
in an Electron window. The development server is stopped when the app exits.

To build the frontend and launch Electron against the built local files without
a development server:

```sh
npm run build
npm run desktop
```

Quality checks:

```sh
npm run lint
npm run build
npm run test
```

The desktop shell loads production assets directly from the local build output,
without a development server. Packaging and code signing are not part of this
checkpoint.
