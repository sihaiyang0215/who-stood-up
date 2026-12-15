# Instructions for agents

Read before changing anything: `METHODOLOGY.md` (scoring rules), `docs/DATA_SCHEMA.md` (data format), `docs/COLLECTOR.md` (daily collector).

## Working here

- The owner talks in Chinese. Docs, code comments, and commit messages are in English.
- Ask before anything public or hard to undo: enabling GitHub Pages, changing scoring rules.
- Tests: `node --test`. Run locally: `python3 -m http.server 8765` in the repo root.
- The daily collector commits to `main` by itself; pull before you push.
