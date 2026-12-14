# Instructions for agents

Read `docs/DECISIONS.md` before changing anything: it records every decision the owner made and why, plus open questions.
Then, as needed: `METHODOLOGY.md` (scoring rules), `docs/DATA_SCHEMA.md` (data format), `docs/COLLECTOR.md` (daily collector).

## Keep the decision log current

Whenever the owner decides something (a rule, a process, a setting, what to keep or drop, or an alternative they rejected), add an entry at the top of `docs/DECISIONS.md` in the same commit as the change, or in its own commit if nothing else changes. Include the reason in the owner's words where possible. Never rewrite old entries; when a decision is reversed, add a new one that names the one it replaces. When an open question is settled, move it into an entry.

## Working here

- The owner talks in Chinese. Docs, code comments, and commit messages are in English.
- Ask before anything public or hard to undo: enabling GitHub Pages, changing scoring rules, marking records `verified`.
- Tests: `node --test`. Run locally: `python3 -m http.server 8765` in the repo root.
- The daily collector commits to `main` by itself; pull before you push.
