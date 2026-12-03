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

**Planned for future checkpoints**

- Personal financial dashboards and analytics
- Virtual accounts and transaction views
- Budgets and savings goals
- Light and dark themes
- An AI Financial Copilot

These features are not implemented yet. This project does not connect to real
bank accounts or process credit card credentials.

## Technology

- Electron
- React and TypeScript
- Vite
- Tailwind CSS
- Motion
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

This starts Vite and opens Finora AI in an Electron window. The development
server is bound to the local machine and is stopped when the desktop app exits.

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

The desktop shell is configured for local development and direct loading of the
built frontend. Packaging and code signing are not part of this checkpoint.
