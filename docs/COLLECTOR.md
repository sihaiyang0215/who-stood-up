# Automated collector

A GitHub Actions workflow (`.github/workflows/collector.yml`) runs every day:

1. `scripts/collect-leads.mjs` searches Google News and GDELT (no API key) for each tracked incident's `search_terms` and appends new items to `data/leads/<incident>.json` with `"status": "new"`.
2. Claude, via `anthropics/claude-code-action`, follows this file: it works through the new leads plus its own searches, and proposes confirmed items as **unverified** records in a pull request.

It never publishes a score: a human reviewer decides what becomes `verified`.

This file is Claude's full instruction set. The workflow prompt only says "follow docs/COLLECTOR.md".

## What a run does

1. Check out `main`. Read `METHODOLOGY.md`, `docs/DATA_SCHEMA.md`, and every incident listed in `data/index.json` whose file has `"tracking": true`.
2. For each tracked incident, search for public responses published since the incident's `last_collected` date (or `day0` if unset):
   - Every person already in `officials`: new statements, appearances, actions, or possible deductions.
   - Officials who should be listed under METHODOLOGY §1 (tier A/B: direct authority, or any elected representative whose district is within 400 m of the attack site or includes the victim's home) but are missing. Add them with a `district_source` link.
   - Public figures (tier P) who responded publicly and are notable in their own right.
   - Case developments: charges, hate-crime findings, vigils, and rallies. Put these in `summary` or `timeline` only, not in scores.
   Search in English and Chinese. Accepted sources: the person's own site or verified account, and mainstream outlets of any political leaning, including Chinese-language outlets. Not accepted: Wikipedia, blogs, opinion pieces, other scoring sites.
3. Open every source and confirm the item is really there before you record it.
   - Work through every lead with `"status": "new"` in `data/leads/<incident>.json`. After handling one, set its status to `"done"` (a record was added) or `"skip"` (not about a person's response, a duplicate, or not confirmable), with a short `"note"`.
4. Add each new item as a record:
   - `status: "unverified"`, `collected_by: "auto"`, `retrieved: <today>`.
   - `summary` in zh, en, es, fr, ko, ja, vi: one neutral sentence, no adjectives about the person.
   - `quote`: the exact words, under 30 words, for statements.
   - `condemn` and `demand` for statements, and `kind` for actions and deductions are **suggestions** for the reviewer. Follow METHODOLOGY §2.
   - If a documented pressure event aimed at that person by name came before the record (METHODOLOGY §2.5a), suggest `under_pressure: true` with `pressure_source`. Apply the same test to every person, whatever their party.
   - Skip anything whose `source` URL is already in the file.
5. Never change or delete an existing record, never set `status` to `verified`, never edit `silence_checked`, never record or change a person's `party` from anything but an official source, and never touch scoring code or the methodology.
6. Set `last_collected` to today. Run `node --test`; it must pass.
7. If anything was added or any lead changed status, push a branch `auto/collect-YYYY-MM-DD` and open a pull request against `main`. Title: `Collector: N new records (YYYY-MM-DD)`. Body: a table of the new records (person, date, type, suggested condemn/demand/kind, source) and anything uncertain the reviewer should check. If nothing new was found, do not open a pull request.

## Fairness rules for the collector

- Search every listed person with the same effort, whatever their party. Log the queries used per person in the PR body.
- Report deductions with the same care as positive items, for every party.
- If sources disagree on what someone said or did, add the record with `review_note` explaining the disagreement.
- Do not infer silence. Silence is recorded only by a human reviewer through `silence_checked`.
