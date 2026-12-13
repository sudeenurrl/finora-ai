# Finora AI

Finora AI is a macOS desktop personal finance experience designed to make money
feel clearer, calmer, and more in your control. It contains a fictional Demo
Mode and a separate, local-account Personal Mode. It does not connect to banks
or external services.

## Project status

**Implemented**

- A responsive, branded welcome screen with account creation, sign-in, and
  account-free Explore Demo options
- A React and TypeScript frontend with an Electron desktop shell
- Accessible account forms with password visibility controls, validation,
  loading feedback, light mode, and reduced-motion support
- Local account registration and sign-in using normalized email addresses and
  scrypt password hashes
- Main-process authentication sessions with login throttling and validated,
  narrowly scoped renderer IPC
- Separate fictional Demo Mode and authenticated Personal Mode
- Personal onboarding for a preferred name, financial priorities, and optional
  paycheck setup
- Local persistence for profile details, priorities, paycheck schedules,
  integer-cent allocations, custom categories, edits, and deletions
- Persistent, user-owned checking, savings, cash, credit-card, and investment
  accounts with manually entered integer-cent balances
- Personal account summaries for assets, liabilities, and net worth, including
  clearly defined overdraft and credit-card overpayment handling
- A Personal Overview account-balance section that distinguishes recorded
  balances from paycheck projections and planned savings
- A serial save queue with saving, saved, and failed states
- Paycheck planning for weekly, biweekly, semimonthly, and monthly schedules,
  including allocation charts, summaries, and over-budget warnings
- A responsive finance dashboard, demo accounts, transactions, savings goals,
  and persistent light/dark theme preference

**Planned**

- Budget management and analytics pages
- An AI Financial Copilot
- Personal transaction history and automatic balance updates

Financial priorities are preferences, not funded savings goals. Paycheck plans
are intentions, not completed transactions or actual account balances.

## Account workflows

- **Create account:** Choose Get started / Create account from the welcome
  screen, enter a preferred name, email, and password, then complete personal
  onboarding. Passwords must be at least 12 characters.
- **Log in:** Returning users sign in with their local email and password and
  go directly to their saved Personal Mode dashboard.
- **Explore Demo:** Open the fictional dashboard without creating or signing
  into an account. Demo records are never written to personal account tables.
- **Log out:** Use the dashboard avatar menu or Settings. Logging out invalidates
  the in-memory Electron session and clears personal data from renderer state;
  saved database records remain.
- **Manage personal accounts:** In Personal Mode, open Accounts to add, edit,
  or delete an account and manually record its current balance. The Personal
  Overview summarizes those records; it never includes paycheck projections
  or planned allocations in actual account balances.
- Accounts exist only on this device. There is no cloud authentication,
  account synchronization, or password-recovery workflow. Closing and
  restarting the app requires signing in again.

Personal profile and paycheck edits are saved automatically. If a database
write fails, Finora shows a save failure instead of reporting success. Onboarding
can be revisited without adding a duplicate paycheck plan or replacing saved
plans unless the user changes them.

## Local storage and authentication architecture

Electron stores the SQLite database at:

```text
app.getPath('userData')/finora.sqlite
```

The location is outside the repository and depends on the operating system and
Electron app identity. On POSIX systems the database file is restricted to
owner read/write permissions.

Database access, password hashing, and account identity remain in Electron's
main process. A small context-isolated preload bridge exposes only account
registration, sign-in, session lookup, logout, and personal-data save
operations plus narrowly scoped personal financial-account create, update,
and delete operations. Account reads are returned only as part of the
authenticated session or the result of an account mutation. IPC handlers
validate the sender frame and input shape. The main
process holds the authenticated account ID and authorizes personal operations
from that session. Renderer-supplied owner IDs are never used for
authorization; a financial-account item ID is accepted only as the target of an
operation already scoped to the authenticated owner. Node integration remains
disabled, context isolation and sandboxing remain enabled, and the renderer is
not given database handles, SQL, password hashes, salts, filesystem access, or
unrestricted IPC.

Passwords are hashed in the main process with Node.js `crypto.scrypt`, a random
16-byte salt, work factors `N=32768`, `r=8`, `p=1`, and a 64-byte derived key.
Verification uses `timingSafeEqual`. Login failures are throttled to five
attempts per normalized email in a 15-minute window. The throttle is
in-memory and resets when the app process exits.

SQLite stores account credentials, profile and priority records, paycheck
plans, integer-cent allocations, and manually maintained personal financial
accounts. A versioned additive migration creates the financial-account table
without changing existing profile, priority, or paycheck information. Each
financial-account record is associated with its local account and has a
unique ID, name, type, signed balance in integer cents, and creation/update
timestamps. Database queries scope account reads and mutations to the
authenticated owner. Account writes use validated, parameterized SQL.

Asset-type balances above zero count as assets; negative balances on checking,
savings, cash, or investment accounts count as liabilities. Positive
credit-card balances count as liabilities, while negative credit-card
balances (overpayments) count as assets. Net worth is assets minus liabilities.
No projected income, planned savings, or budget allocation is included.

No passwords or financial values are logged or sent to external services. The
theme preference is stored separately in localStorage; passwords and financial
records are not.

## Security limitations

**The SQLite database is not encrypted at rest.** Filesystem permissions do
not encrypt the database; anyone or any process with sufficient access to the
user's files may read or copy it. This application does not provide
production-grade financial data protection, hardware-backed key storage,
encrypted backups, secure deletion, cloud recovery, or defense against a
compromised operating-system account or malicious local process. Use fictional
or non-sensitive information if this limitation is not acceptable.

Passwords are needed in renderer memory while the user is entering or
submitting them, and the current-process session remains active until logout
or app exit. A compromised renderer while signed in could access information
currently shown in the UI or invoke operations permitted to that active
account. There is no automatic idle timeout or password reset flow.

Demo Mode uses fictional information only and cannot read or modify personal
records. Personal Mode does not connect to real banks, process card
credentials, or import transactions. Account balances are manually entered
and maintained by the user; transactions and automatic balance changes are
not implemented.

## Technology

- Electron
- React and TypeScript
- Vite
- Tailwind CSS v4
- Motion for React
- Lucide React
- Recharts
- Vitest

## Run the desktop app locally

Requirements: Node.js 20.19+ or 22.12+, and npm.

### Using VS Code

Open the repository root in VS Code, install the frontend dependencies once,
then select **Finora AI: Run and Debug** in the Run and Debug sidebar and press
**F5**. The launch configuration runs `npm run desktop:dev` from `frontend/`,
starts Vite before Electron, and enables frontend hot reload. Stop the debug
session with **Shift+F5**.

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
in an Electron window.

To build the frontend and launch Electron against the built local files:

```sh
npm run build
npm run desktop
```

Quality checks (run from `frontend/`):

```sh
npm run lint
npm run test
npm run build
```

Running the SQLite automated tests requires host Node.js 22.12+ because Node.js
20 does not include `node:sqlite`; the desktop database uses Electron's
bundled Node.js runtime. Packaging and code signing are not part of this
checkpoint.
