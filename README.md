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

**Planned for future checkpoints**

- Budget management and analytics pages
- An AI Financial Copilot
- Real financial integrations are not planned for this fictional demo

The planned features above are not implemented yet. Every overview amount,
account, transaction, chart, goal, and insight in the current app is fictional
demo data. This project does not connect to real bank accounts or process
credit card credentials.

## Technology

- Electron
- React and TypeScript
- Vite
- Tailwind CSS v4
- Motion for React
- Lucide React
- Recharts

## Privacy and safety principles

- Demo financial information will be fictional.
- No real banking connections or credit card credentials are used.
- No API keys or secrets are needed to run the frontend in this checkpoint.
- Development uses free, open-source tools.

## Run the desktop app locally

Requirements: Node.js 20.19+ or 22.12+, and npm.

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
```

The desktop shell loads production assets directly from the local build output,
without a development server. Packaging and code signing are not part of this
checkpoint.
