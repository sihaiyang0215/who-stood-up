# Who Stood Up

谁为我们发声 · Quién Dio la Cara · Qui S'est Levé · 누가 나섰나 · 誰が立ち上がったか · Ai Đã Lên Tiếng

A static site that tracks what politicians and public figures **said and did** after serious violent attacks on Asian Americans, scored by one set of party-blind rules.

- Politicians are listed mechanically by jurisdiction, whatever their party.
- Vague sympathy scores far less than clearly condemning the attacker and demanding accountability.
- The more power someone has over the case, the less credit they get for words alone.
- Politicians and public figures share one 100-point scale, so they can be ranked separately or together.
- UI and data in Chinese, English, Spanish, French, Korean, Japanese, and Vietnamese.
- Click a person to open a side panel with every report about them, key quotes, and source links.

Scoring rules: [METHODOLOGY.md](METHODOLOGY.md). Data format: [docs/DATA_SCHEMA.md](docs/DATA_SCHEMA.md).

## Project layout

```
index.html               page shell
assets/score.js          scoring engine (pure, also runs in Node)
assets/i18n.js           UI strings and role names for zh / en / es / fr / ko / ja / vi
assets/app.js            rendering: tabs, language switch, photos, record details
assets/style.css
assets/photos/           locally hosted photos
data/index.json          list of incident ids; the first is the default
data/incidents/<id>.json one file per incident
test/score.test.js       engine tests
```

No build step and no dependencies.

## Run locally

```bash
python3 -m http.server 8000
```

Open http://localhost:8000. Switch incident with `?i=<id>` and language with `?lang=zh|en|es|fr|ko|ja|vi`.

## Tests

```bash
node --test
```

## Add an incident

1. Create `data/incidents/<id>.json` following [docs/DATA_SCHEMA.md](docs/DATA_SCHEMA.md).
2. Add the id to `data/index.json`.
3. Every record needs a source URL. Every record except a `"claim"` is scored.
4. Run the tests and check the page locally before opening a pull request.

## Add a language

Add a code to `LANGS` in `assets/i18n.js`, add a block to `UI`, and add the language to every entry in `ROLES`.
Text in data files is a `{ "zh": ..., "en": ..., ... }` object; missing languages fall back to English.

## Daily collector

`.github/workflows/collector.yml` runs every day at 15:00 UTC, and on demand from the Actions tab ("Run workflow").
It collects news leads without any key, uses the Claude API (Anthropic) to draft records whose quotes are checked word for word against the article, and commits them straight to `main` (no pull request). The run's report is on its Actions summary page.
Details: [docs/COLLECTOR.md](docs/COLLECTOR.md).

One-time setup:

1. Create an API key in the Claude Console (https://platform.claude.com, Settings → API keys) and add credit under Billing. Articles are sent as a Message Batch, billed per token at half the normal rate; each run's report shows the tokens used.
2. Settings → Secrets and variables → Actions → New repository secret: name `ANTHROPIC_API_KEY`, value the key.
   Or: `gh secret set ANTHROPIC_API_KEY --repo who-stood-up/who-stood-up.github.io` (it prompts for the value).
3. Settings → Actions → General → Workflow permissions: "Read and write permissions" (the workflow pushes to `main`, so `main` must not require pull requests).

Optional: set the repository variable `CLAUDE_MODEL` to change the model (default `claude-opus-5-5`; `claude-sonnet-5-5` or `claude-haiku-5-5` cost less).
Without a key, the workflow still collects leads.

Run locally:

```
node scripts/collect-leads.mjs --days 7
npm ci
ANTHROPIC_API_KEY=... node scripts/draft-records.mjs --max 5 --report drafted.md
```

## Deploy

GitHub Pages: Settings → Pages → Deploy from a branch → `main` / root.
