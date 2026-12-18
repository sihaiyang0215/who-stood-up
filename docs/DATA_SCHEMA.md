# Data schema

One JSON file per incident in `data/incidents/`. See `jacky-liang-2026.json` for a complete file.

## Localized text

Any field marked *text* is either a plain string or an object keyed by language:

```json
{ "zh": "…", "en": "…", "es": "…", "fr": "…" }
```

Missing languages fall back to `en`, then to the first value.

## Incident

| Field | Type | Notes |
|---|---|---|
| `id` | string | Same as the file name. |
| `example` | bool | `true` shows the "fictional data" banner. Never set on real incidents. |
| `title`, `location`, `summary` | text | |
| `date` | `YYYY-MM-DD` | Date of the attack. |
| `day0` | `YYYY-MM-DD` | First public report identifying the victim. All timeliness is measured from here. |
| `victim` | Person | Optional. `name` and optional `photo`. |
| `officials` | Person[] | Everyone scored: politicians and public figures. |
| `records` | Record[] | |
| `silence_checked` | string[] | Ids whose silence a reviewer has confirmed. Silence penalties apply only to these. |
| `tracking` | bool | `true` makes the automated collector (docs/COLLECTOR.md) look for new records. |
| `last_collected` | `YYYY-MM-DD` | Set by the collector. |
| `search_terms` | string[] | News search terms for the lead collector, e.g. `"\"Jacky Liang\""`, `"梁杰财"`. |
| `sources` | object[] | Sources for the incident facts: `{ url, outlet, date }`. |

## Person

| Field | Type | Notes |
|---|---|---|
| `id` | string | Unique within the incident. |
| `name` | text | |
| `role` | string | A key from `ROLES` in `assets/i18n.js` (e.g. `mayor`, `us_rep`, `athlete`), or free text. |
| `district` | string | For district roles: `NY-11` (state and district; for `us_rep`, `state_senator`, `state_assembly`), `NYC-43` (city council), `NY` (`us_senator`), `BK` (`borough_president`). Place codes are in `PLACES` in `assets/i18n.js`. The page writes the role out with the place. |
| `tier` | `A` \| `B` \| `C` \| `P` | `A`/`B`/`C` are politicians, `P` is a public figure. See METHODOLOGY §1. |
| `party` | string | Politicians only: `D`, `R`, `I`, or another code. Display only; never used in scoring. |
| `district_source` | url | Tier A/B: proof that the person's jurisdiction covers the site or the victim's home. |
| `reach` | string | Tier C only: `local` (holds office in the same city or state), `elsewhere`, or `national` (President, Vice President, cabinet). Sets the showing-up multiplier. |
| `photo` | object | `{ src, source, author, license }`. `src` is a path under `assets/photos/` or an https URL. Leave out when no licensed photo exists. |

## Record

| Field | Type | Notes |
|---|---|---|
| `official` | string | Person id. |
| `type` | `W` \| `P` \| `A` \| `D` | Words, showed up, action, deduction. |
| `condemn` | 0–4 | `W` only. Condemnation strength, METHODOLOGY §2.1. 1 = mourns or only demands, without naming the violence. 4 = condemns the attackers themselves in strong moral terms. |
| `platitude` | `true` | `W` only, with `condemn: 1` and no `demand`. Only general appeals, no mourning of the victim and no violence named: scores 0 (METHODOLOGY §2.1). |
| `demand` | 0–2 | `W` only. Concrete demand, METHODOLOGY §2.1. |
| `kind` | `family`, `site`, `meeting`, `march`, `rally`, `vigil` | `P`: what the appearance was. For politicians a `vigil` scores 2 instead of 8 (METHODOLOGY §2.2). |
| `light` | bool | `P` only. Photo-op without contact with the family or community. |
| `race_candor` | bool | `W` only. Faces the race issue (METHODOLOGY §2.1): +5 once per person. |
| `kind` | string | `A`: `formal` \| `organize` \| `resource` \| `aid` \| `outcome`. `D`: `blame` \| `excuse` \| `false_claim` \| `deflect`. |
| `date` | `YYYY-MM-DD` | When it happened publicly, as a calendar day in US Eastern time (a post at 00:30 Eastern on Dec. 9 is Dec. 9, not Dec. 8). |
| `summary` | text | One neutral sentence. |
| `quote` | string | Exact words for statements, under 30 words, in the original language. |
| `source` | url | Primary source or a mainstream report. |
| `archive` | url | archive.org snapshot of `source`. |
| `status` | `unverified` \| `claim` \| `excluded` | Every record except `claim` and `excluded` is scored. `excluded`: kept for the record but matches no scoring rule (say why in `review_note`). `verified` is still accepted but means the same as `unverified`. |
| `reviewers` | string[] | Optional: who checked the record, if anyone did. |
| `under_pressure` | bool | Made only after documented public pressure on this person (METHODOLOGY §2.5a). |
| `pressure_source` | url | Required with `under_pressure`: the source for the pressure event, dated before the record. |
| `review_note` | string | Disagreements, edge cases. |
| `collected_by` | string | `auto` for the collector, otherwise the contributor's handle. |
| `retrieved` | `YYYY-MM-DD` | When the source was last opened and confirmed. |

## Leads (`data/leads/<incident>.json`)

Written by `scripts/collect-leads.mjs`. Not shown on the site and never scored.

| Field | Notes |
|---|---|
| `found` | Date the collector found it. |
| `published`, `title`, `outlet`, `url`, `snippet` | From the news source. |
| `via`, `query` | Which index and search term found it. |
| `mentions` | Ids of listed people named in the title or snippet. |
| `status` | `new`, `queued` (sent to Claude in a batch that has not finished; `batch` holds its id), `done` (became a record), `skip`, or `manual` (Google News redirect; open by hand). |
| `note` | Why it was skipped, or which record it became. |

`data/leads/_batches.json` lists batches still being processed (id, submission time, model, and which lead each request is for). The drafter deletes the file when none are left.

## Not yet heard from

`floyd` on any listed person (optional; same shape as on `not_yet` people): one public statement on a Black Lives Matter case (George Floyd, Breonna Taylor, Tyre Nichols and the like), shown under the person for comparison. Prefer what they said at the time of the 2020 protests; otherwise a later statement on such a case. `text` says which case and in what role. `quote` is optional when the source gives no exact words. With no `floyd`, the page says no statement was found. Never read by scoring. `floyd_checked` on the incident is the date of that search.

`heritage` on a politician: `{ group: "asian", source }`. Set for Asian American politicians, by the U.S. Census definition (East, Southeast and South Asian), from how the person publicly identifies; `source` is a page that says so. Used only for the "Asian American politicians only" filter; never read by scoring.

`floyd_more` on a listed person: optional list of further Black Lives Matter-related statements, same shape as `floyd`, each shown on its own line after it.

`other_incidents` on the incident: `[{ id, date, name{7} }]`, other violent incidents shown for comparison on the Asian American politicians tab. `reactions` on a politician: `{ <incident id>: { date, text{7}, quote, quote_tr{6}, source } }`, what they said after that incident; only statements found are stored. `other_checked` is the date of that search. Never read by scoring.

`not_yet` on the incident: `{ checked, followers_checked, people: [...] }`. `checked` is the date of the last search; `followers_checked` is the date the X follower counts were read. The list is shown most X followers first; people with no X account come last. Each person has `id`, `name`, `role`, `district` (optional), `category` (`politician` or `public`), `party` (politicians), `party`, optional `photo` (same shape as for listed people), `floyd: { date, text, quote, quote_tr, source, more }` (what they said after George Floyd was killed or during the Black Lives Matter protests; `more` is an optional second source), optional `heritage` (same shape as on listed politicians), optional `x: { handle, followers }` (the most-followed X account they run now, skipping archived accounts of past offices; exact count; left out when they have none), and optionally `silence_reported` (a mainstream report of their silence on this case). Not scored. See METHODOLOGY §1.

## Videos

`videos` on the incident, shown folded under the summary behind a content warning. Each item: `title` (text), `by` (publisher), `date`, and either `youtube` (a video ID from the publisher's own channel, embedded from youtube-nocookie.com and loaded only on click) with an optional `source` report, or `url` (link only, preferably straight to the video) with an optional `source` report. Never store a video file in the repo: the footage belongs to its publisher.

## Case timeline

`timeline` on the incident: legal developments in date order, shown under the summary. Each entry: `date`, `text` (in every language), `sources` (urls), `upcoming: true` for a scheduled date still ahead, and `drafted: true` when the collector added it. Name judges and courts; never name suspects who are minors.

## Friend sites

Set `"hidden": true` on an entry to take its card off the page while keeping the data; the "Write a letter of support" buttons on law cards still link to the first entry.

`friends` on the incident: other people's sites that help with the case (letter tools, fundraisers, vigils), shown as "Friend sites": fixed in the right margin on screens 1240px and wider, below the case summary otherwise. Not scored and not run by us. Each item: `url`, `title` (text), `tags` (a list of short labels per language), `text`, `button` (label for the main link), `links` (optional extra links, each `url` and `label`), `by` (who made it, text) with optional `by_url`, `x_post` (optional: one X post url, folded under the text and embedded when opened), and `note` (who runs it; `{by}` in it becomes `by`, linked to `by_url`). Any fact in `text`, such as a bill's status, carries its own "as of" date and is updated by hand; the collector does not touch it.

## Related laws

Laws with `"state": "pending"` also appear in the side rail, above friend sites, under "Bills in progress", with the letter tool (when `friend` is true) and a link to the full card.

`laws` on the incident: bills, executive orders and existing laws with a clear link to the case, shown in their own "Related laws" section after the scoring criteria. Not scored. List only laws an official named in a record, or that news reports tie to the case. Each item:

- `group`: `new` (new bills and executive orders) or `existing` (existing laws under criticism or calls for change).
- `id` (bill numbers, may be empty), `name`, `where` (jurisdiction and kind), `status`, `summary`, `relation` (how it ties to the case): text in every language. Optional `relation_source`: a url backing the relation, shown as a small link after it.
- `state`: `pending` (shown highlighted) or `done`; `checked`: the date the status was last checked by hand.
- `people`: each has `role` (`sponsor_assembly`, `sponsor_senate`, `cosponsors`, `signer`) and either `official` (an id in `officials`, shown as a button that opens their panel) with `name`, or `names` (plain list) with optional `more: true`.
- `match`: phrases searched in each record's English summary and quote; matching records (not `claim` or `excluded`) are listed as "Who mentioned it".
- `links`: official pages, each `url` and `label`. `friend: true` adds a button to the first friend site.

The collector does not update this section; update `status` and `checked` by hand.

## Quote translations

`quote` stays in the speaker's own words: one unbroken passage, never shortened with "..." or "…". `quote_tr` (records and `floyd` entries) holds a translation for each other site language, keyed by language code; the page shows it under the original when that language is chosen.

## Similar attacks

`similar_attacks` lists other violent attacks on Asian people in a subway station, on a train or at a station entrance. It is rendered as "Other similar attacks" above Contact, newest first. It is not scored. `similar_checked` is the date the list was last checked.

Each entry has:
- `id` and `date` (`YYYY-MM-DD`, or `YYYY-MM` when the exact day is unknown). An optional `date_text` overrides the date shown.
- `place` and `title`: text in every language.
- `text`: two or three sentences in every language covering what happened, the victim's outcome and the suspect's case. Never name a suspect who is a minor.
- `hate`: `convicted`, `charged`, `investigated`, `none` or `unknown`. Only `convicted` and `charged` show a label. The value follows the charges and court rulings.
- `sources`: `[{ outlet, url }]`, news reports that were opened and checked.
- `video`: `{ youtube, by, date }`, a news outlet's video. It is folded behind the violence warning and loads only on click.

## Firearm guide (`data/firearms.json`)

Site-wide, not tied to an incident. Shown above Contact as "Legal firearm guide": federal law first, then a
status picker (citizen, green card, H-1B, F-1) and a state picker. Facts only, not scored. Legal text is in
English and Chinese (`{ "en", "zh" }`); other languages show the English text with a note. Every fact must
come from an official source (state police, attorney general, statute, ATF, U.S. Code); news and advocacy
sites only help find it. Readers act on this page, so leave out what cannot be confirmed.

| Field | Type | Notes |
|---|---|---|
| `checked` | `YYYY-MM-DD` | When the whole file was last checked against its sources (US Eastern). |
| `federal` | object | `who`, `age`, `process`, `prohibited`, `visa`, `travel` (text), `sources`. `visa` is also the warning shown when H-1B or F-1 is picked. |
| `states[]` | object | One per state, in picker order: by Chinese American population, largest first (ACS estimates as compiled by World Population Review, 2024). |
| `states[].id` | string | Postal code, lower case. |
| `states[].name` | text | |
| `states[].level` | `strict` \| `moderate` \| `permissive` | Overall regulation level, shown as a tag. |
| `states[].highlight` | text | The one thing a new buyer must know, highlighted. Transit bans go here. |
| `states[].handgun`, `long_gun`, `carry`, `weapons`, `places` | text | Buying a handgun; buying a rifle or shotgun; concealed carry license; restricted weapons and magazines; places where carry is banned. |
| `states[].status` | text | State rules for green card or visa holders, shown when the reader is not a citizen. Empty if none. |
| `states[].sources` | `{label, url}[]` | Official pages the facts came from. |
| `states[].uncertain` | string | Not shown. What could not be confirmed, for the next check. |

States not in the file show as "Other states (coming)" in the picker.

## What the judges did (`judges` on the incident)

Each judge's rulings in this case, shown under the case timeline. Facts only: no rating, no score, nothing about
the judge's past. Never name minor suspects; refer to them by age.

- `checked`: the date the list was last checked by hand. The collector does not update this section.
- `list[]`: one entry per judge, in the order the cases reached them.
  - `id` (page anchor, e.g. `judge-walker`), `name`, `court` (text: the court and which suspects' cases they hear),
    optional `note` (text, e.g. when some reports do not name the judge), optional `next` (next court date).
  - `rulings[]`, oldest first: `date`, `asked` (text: who asked for what), `ruled` (text: what the judge decided,
    with the reason when one was reported), `sources` (urls). The last two show; earlier ones fold away.
