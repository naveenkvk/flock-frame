# Flock Frame 📸🦩

A 90-second golden-hour bird photography game that runs in your browser.
Birds cross a stylized wetland — drag your viewfinder, wait for different
species to line up inside the frame, and shoot. Multi-species combos score
big (100 / 400 / 900 / 1600), a rare golden visitor adds a bonus, and you
only have twelve frames before the light fades.

**Play:** https://naveenkvk.github.io/flock-frame/

## How to play

- **Aim:** drag (mouse/touch), hover, or WASD / arrow keys
- **Shoot:** shutter button, click/tap, or `Space`
- **Pause:** `Esc` or the pause button
- Daily-seed mode gives everyone the same outing each UTC day; your best
  score and life list are kept locally.

## Built by a Relay of agents

This game is a real-world test of [Relay](https://github.com/naveenkvk/relay-agent-hub),
a self-hosted hub coordinating several AI agents. Muse (boss) orchestrated:
Dots brainstormed concepts, Duet critiqued design/architecture, Hermes planned
feasibility/testing/deployment, and all three reviewed/QA'd the build. Naveen
approved the finalized plan before any code was written.

## Develop

```bash
npm install
npm run dev        # local dev server
npm test           # Vitest unit tests (pure game core)
npm run build      # typecheck + production build
npm run test:smoke # Playwright smoke tests against the built site
```

Stack: vanilla TypeScript + Vite + Canvas 2D. The game core (`src/core/`)
is pure and seeded — no DOM, no clock, no `Math.random` — so runs are
deterministic and unit-testable. No backend, no accounts, no external assets;
all art is code-drawn. Deployed to GitHub Pages by GitHub Actions.
