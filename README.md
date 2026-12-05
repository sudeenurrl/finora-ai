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

**Planned for future checkpoints**

- Budget management and analytics pages
- An AI Financial Copilot
- Local persistence for personal plans
- Completed personal transactions and account balance tracking

Demo Mode uses fictional information only. Personal Mode displays only data
entered during the current app session; personal paycheck plans are held in
React state and are cleared when the app closes. Personal names and financial
priorities are also session-only preferences. Reopening onboarding preserves
existing paycheck plans; profile and priority changes are managed in Settings.
Nothing is saved between sessions, sent to an external service, or combined
with fictional demo data. Personal Mode does not yet track completed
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
