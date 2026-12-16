# Automated collector

A GitHub Actions workflow (`.github/workflows/collector.yml`) runs twice a day, at about 10:17 and 22:17 Eastern (11:17 and 23:17 during daylight saving; GitHub may start scheduled runs some minutes late), and on demand from the Actions tab.
Records it adds count toward scores as soon as they land on `main` (METHODOLOGY §3.2); there is no manual review step.

## What a run does

1. **Leads** (`scripts/collect-leads.mjs`, no key). For each incident with `"tracking": true`, it searches Google News (English, Traditional and Simplified Chinese), Bing News and GDELT for the incident's `search_terms` (GDELT: one combined query, retried for up to about 10 minutes when it is rate-limited), skips anything already recorded, and appends new items to `data/leads/<incident>.json` with `"status": "new"` and the listed people named in the headline (`mentions`).
2. **Drafts** (`scripts/draft-records.mjs`, needs `ANTHROPIC_API_KEY`; model from `CLAUDE_MODEL`, default `claude-opus-5-5`).
   - Google News links are redirects a script cannot follow. Those leads become `"manual"`, and the ones that name a listed person go into the run report for a person to open.
   - For leads with a direct link (Bing News, GDELT), it reads the article and asks Claude what people said or did according to it, with METHODOLOGY §2.1–2.6 in the prompt. At most 40 articles a run; leads naming listed people first.
   - The articles go to Claude as one Message Batch (half the price of single requests). The run waits up to 30 minutes for it. If it is not done by then, its leads stay `queued`, the batch is kept in `data/leads/_batches.json`, and the next run collects the results (reading each article again to check quotes). A batch takes at most 24 hours; requests that expire or fail on the server go back to `new`.
   - A draft is kept only if:
     - the person is on the list;
     - the type and grades are valid;
     - for a statement, the quote appears **word for word** in the article.
     Anything else is listed in the run report as rejected. Legal developments the article reports (arrests, charges, rulings with the judge named, pleas, custody decisions, court dates) go into the case `timeline` automatically, unless an entry with the same date already exists; those are listed in the report for a person to check. Responses by people who are not listed go into the report as suggestions, with role and, for elected officials, state and district (`NY-11`, `NYC-43`), and are never added automatically.
   - Each kept draft becomes a record with `status: "unverified"`, `collected_by: "auto"`, today's `retrieved`, a summary in all seven languages, and a `review_note` naming the model and its reason for the grade.
   - It never sets `under_pressure` (that needs a `pressure_source` a person must check). When the article mentions prior pressure, the `review_note` says so.
   - It sets the lead to `done` or `skip` with a note, and sets the incident's `last_collected`.
3. **Check and commit.** `node --test` must pass. If `data/` changed, the workflow commits `data/` straight to `main` (rebasing first if `main` moved) with a link to the run. There is no pull request. The run's summary page (Actions → the run) has tables of the drafts, new people, manual leads, rejected drafts, and all new leads.

## Checking collector commits

- Optional: there is no required review. To spot-check, find new drafts with `git log --author=who-stood-up-collector`, or filter records by `collected_by: "auto"` and `status: "unverified"`. The run link in each commit message leads to its report.
- Open each source. Check the quote, the date, and the grade against METHODOLOGY §2.1. The model's grades are suggestions.
- Set `under_pressure` and `pressure_source` where a documented pressure event came first. Apply the same test to every person, whatever their party.
- Open the manual Google News leads that name listed people, and add records by hand where they show a response.
- Fix or delete a bad draft with a normal commit on `main`. Since the leads file is committed too, the next run will not draft the same items again.

## Limits

- Only what news articles report is found. Statements made only on social media reach the collector when outlets quote them, or when a person adds them.
- Paywalled or blocked articles are marked `skip` ("could not read article").
- API use is billed per token at the batch rate (half price); the run report shows the tokens used. Records from a slow batch appear at the next run, about 12 hours later.
- The model can misread who said what. That is why quotes are checked word for word and bad records can be fixed or deleted with a normal commit.
- Silence is never inferred. It is recorded only by a person through `silence_checked`.

## Social media

X and Truth Social cannot be read by the collector: X search needs a signed-in account or the paid API, and Truth Social blocks scripts. The collector finds social posts only when news reports quote them, helped by search terms such as `"Jacky Liang" posted` and `"Jacky Liang" "Truth Social"`. Posts nobody reported have to be added by hand. A single X post can be checked by script through `https://api.fxtwitter.com/status/<id>`.
