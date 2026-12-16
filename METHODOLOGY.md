# Methodology (v0.29)

Who Stood Up measures **what politicians and public figures said and did after a serious violent attack on an Asian American**.
It does not measure policy positions, voting records, or party. **Party is never an input to any formula.**

The implementation is [`assets/score.js`](assets/score.js). If this document and the code disagree, that is a bug: open an issue.

---

## 1. Who is listed

### Politicians: listed mechanically, by jurisdiction

| Tier | Rule | Silence penalty |
|---|---|---|
| **A**, direct authority | Officials with direct executive or prosecutorial power over the case: the mayor (and the police commissioner, who reports to the mayor), the governor (who controls the transit authority), and the DA for the attack location. | yes |
| **B**, responsible representative | Every elected representative, at every level, whose constituency includes **the attack site** or **the victim's home**: council member, state assembly member, state senator, U.S. representative, borough president, the citywide Public Advocate and Comptroller, and both U.S. senators. Also the leaders of the city and state legislatures (City Council Speaker, Assembly Speaker, Senate Majority Leader), who control which bills and budgets move. City and state legislators write the laws and budgets that govern transit policing and juvenile justice, so they are responsible, not bystanders. | yes |
| **C**, voluntary | Any other politician who responded publicly, including federal officials (the President, the U.S. Attorney General) and the state attorney general, who have no jurisdiction over a local homicide unless a federal or state case is opened. | no |

**Attack site.** Stations and streets often sit on district lines. The site counts as everything within **400 m (a quarter mile) of the station entrances or the attack location**, so every district that touches that area is included.

**Victim's home.** Use an accepted source for where the victim lived: an official's statement calling them a constituent, or a mainstream report. Never publish the address.

- Everyone who meets an A or B rule is listed **whatever their party**. Contributors cannot add or drop people by choice.
- Every district assignment needs a link to an official district lookup or map.

### Public figures: listed when they respond

Tier **P**: athletes, actors, musicians, business leaders, journalists, online creators, community leaders.
They hold no office and have no duty to respond, so:

- They are listed only once there is a sourced public response.
- They are **never** penalized for silence.
- They are **ranked separately** from politicians, with their own rules (§2.8): they cannot pass a law or move a budget, so speaking out is their main way to make a difference.

### Not yet heard from (not scored)

A separate list, shown under each ranking, of people who have **no duty to respond** but **spoke out publicly after other serious acts of violence** (so far: the killing of George Floyd in 2020), and have not responded to this case. It puts how they reacted then next to how they reacted to this one.

- The same test for everyone, from every party and field. Each entry quotes what they said then, with the date and a link, and gives the date of our last search for a response to this case.
- Not scored, and no silence penalty. It records a fact: they spoke then, and we found nothing now.
- Anyone who responds moves to the ranking. A search can miss things, so corrections are welcome.

## 2. Points (per incident, max 100)

### 2.1 Words, W (max 20) = condemnation strength (max 12) + concrete demand (max 8)

Words are graded on two separate axes. For politicians, the best two statements on each axis count, added; they do not have to be the same statements, and a third adds nothing. For public figures every condemnation counts, and the best two demands (§2.8).

**Condemnation strength, C** (`condemn`): how plainly the person names what happened and condemns it.

| C | Standard | Examples | Points |
|---|---|---|---|
| 0 | No public statement | | 0 |
| 1 | **Mourns, or only demands.** No violence named ("tragedy", "loss", "passed away", passive voice), but the statement grieves for the victim or the family, or makes a demand (Dm 1 or 2). | "He should still be here with his family." | 2 |
| 1, `platitude` | **Platitudes.** No violence named, no mourning of this victim, no demand: only general appeals (unity, peace, love, healing) or another topic. | "We must come together in solidarity." | 0 |
| 2 | **Acknowledges the violence**, in a neutral or sympathetic tone, without condemning it. | "shocked and saddened by the violent attack" | 5 |
| 3 | **Clear condemnation.** Calls it a crime or murder and judges it morally. | "horrific and despicable", "a brutal, cold-hearted murder" | 9 |
| 4 | **Strong condemnation of the attackers themselves.** C3, plus it condemns the attackers as people in strong moral terms. | "This kid is an animal", "this monster", "thugs" | 12 |

**Concrete demand, Dm** (`demand`): what the person asks for.

| Dm | Standard | Points |
|---|---|---|
| 0 | None | 0 |
| 1 | General: "justice", "accountability", "a full investigation" | 4 |
| 2 | Specific and actionable: hate-crime investigation, specific charges, trying a suspect as an adult, a named safety measure, a bill | 8 |

Rules:
- Condemnation must target the attacker or the act.
- Harsh language about the attackers is never penalized. Condemning the attackers themselves in strong moral terms is the top grade, C4.
- Naming who is responsible ("every one of them must answer for what they did") or the harm to the community adds nothing beyond C3.
- **C2 vs C3.** Words that only describe the act ("horrific", "brutal", "senseless") are C2. C3 needs the act called a crime or murder, or an explicit moral judgment ("despicable", "inhumane", "must be condemned"). The bare verb is not enough: "I condemn this horrific attack", with no crime or murder named and only descriptive words, is C2.
- Asserting a hate-crime motive as fact before the evidence supports it is not extra credit. Asking for an investigation is (Dm 2).
- **Facing the race issue** (`race_candor`): +5, once per person, with the same timeliness and position weight as other words. It counts when the person, in their own words, names anti-Asian prejudice or hate as a problem, confronts tension between communities and says what the problem is, or points out a double standard in how victims from different groups are treated. It does not count for: only asking for a hate-crime investigation (already a demand), only expressing solidarity with the Asian community, only naming the victim's background, only calling for unity, only a slogan ("Stop Asian Hate"), turning the subject to another group, or blaming a whole group.
- **Platitudes.** A C1 statement is marked `platitude` only when it does none of these: name the violence, grieve for this victim or the family, or make a demand. A tribute post, a memorial image or a moment of silence counts as mourning. The test is the words alone, the same for everyone.
- Platitudes (C1 `platitude`) are different from **downplaying** (§2.6): platitudes avoid the subject, while downplaying actively minimizes it ("an isolated incident", "don't read too much into it") and costs −30.

### 2.2 Showed up, P (max 15)

Visiting the family or the victim (`kind: family`), going to the site (`site`), convening or attending a community meeting with officials (`meeting`), or joining a march (`march`) or rally (`rally`) that demands justice: 8 each.
A vigil (`vigil`) is mostly being seen. For politicians it counts 2. Public figures, who have no office, still get 8 for it.
A photo-op without contact with the family or community counts as `light`: 4.

Showing up is weighted by responsibility. Not showing up is never penalized by itself.

| Who | Multiplier |
|---|---|
| Officials responsible for the case or the area (tiers A and B): coming is part of the job | ×0.25 |
| Other officials holding office in the same city or state (tier C, `reach: local`) | ×0.5 |
| Officials from elsewhere (tier C, `reach: elsewhere`) | ×1.0 |
| The President, Vice President and cabinet members (tier C, `reach: national`) | ×1.2 |
| Public figures (tier P) | ×1.0 |

### 2.3 Action, A (max 50)

| Kind | Examples | Points |
|---|---|---|
| `formal` | Filing charges, a formal letter requesting an investigation, a hearing, introducing a bill | 15 |
| `organize` | Organizing a rally, campaign, or fundraiser | 15 |
| `resource` | Deploying patrols or staff, funding public safety | 15 |
| `aid` | Comfort for the victim's family: visas, a donation, aid funds in the victim's name | **5** (public figures 15) |
| `outcome` | A verifiable result: hate-crime charges, a bill passed, a measure in place with data, funds delivered | 20 |

For politicians every action counts, up to the cap, and the action must be within their own powers. For public figures each kind counts its best two records (§2.8).
A meeting or town hall with the community counts as showing up (§2.2), not `organize`. Helping the victim's family, such as requesting or granting visas, counts as `aid`. It is worth less than acting against the crime: it comforts the family but does nothing for the law or public safety. For public figures `aid` and `resource` share one slot, so together they count at most two records. A public figure has no powers, so a donation is the main thing they can do, and their `aid` counts 15. Something that matches no kind, such as sharing a fundraiser link, is kept with `status: "excluded"` and not scored.
Promises without a document to check are recorded as claims and **not scored**. They are rechecked after 30 days.

### 2.4 Timeliness, T

Day 0 is the first public report identifying the victim.

| Applies to | ≤ 3 days | ≤ 7 days | ≤ 14 days | later |
|---|---|---|---|---|
| Words, showed up | 1.0 | 0.8 | 0.5 | 0.3 |

Action takes time, so it gets a longer window: 1.0 up to day 30, 0.7 after.

**National officials.** A local case reaches the President, the Vice President and cabinet members later than it reaches local officials, so their windows for words and showing up are twice as long: 1.0 up to day 6, 0.8 up to day 14, 0.5 up to day 28, 0.3 after (tier C, `reach: national`).

### 2.5 Position weight, R: more power, less credit for talk

| Tier | Multiplier on W | Silence penalty (no response by day 14) |
|---|---|---|
| A | 0.5 | −20 (−10 if the first response came after day 14) |
| B | 1.0 | −8 (−4 if late) |
| C | 1.0 | 0 |
| P | 1.0 | 0 |

Action is **never discounted**. An official with direct authority who only talks and shows up can reach at most 23.75 points (words 20, showing up 3.75).
To pass, they have to use their power. A legislator with no executive power can still score high with words, showing up, and formal steps.

The silence penalty is applied only after a reviewer confirms that the search came up empty (`silence_checked`).

### 2.5a Under pressure, U

A response that came only **after documented public pressure on that person** is worth less. Reacting because you were forced to is not the same as standing up.

A record is marked `under_pressure` when, before its date, there was at least one of these, aimed at that person by name:

- a protest, march, or rally where participants publicly demanded that person's response (e.g. chants or signs naming them);
- mainstream media reporting criticism of that person's silence or slow response;
- an open letter or petition addressed to that person asking them to respond;
- widespread criticism of that person's silence by name online (many comments on their accounts, or accounts with a large following calling them out), when a mainstream report confirms it came before the response. The report may be published after the response.

The pressure event needs its own source (`pressure_source`). General outrage about the case, or criticism aimed at "officials" in general, does not count.

| Applies to | Multiplier |
|---|---|
| Words, showed up | 0.5 |
| Action | 0.75 |

The multiplier stacks with timeliness (§2.4). Action keeps more credit because it still helps the victim's family and community, whatever the motive.
The rule applies the same way to every person and every party. Public figures can be marked too, but pressure aimed at officials is far more common.

### 2.6 Deductions, D

| `kind` | Situation | Points |
|---|---|---|
| `blame` | Blaming the victim, or downplaying the attack ("an isolated incident", "don't read too much into it") | −30 |
| `excuse` | Making excuses for the attackers without condemning the attack: no statement from that person calls it a crime or judges it morally (no C3 or C4), and instead they plead for the attackers, ask for sympathy or leniency for them, or explain the attack away | −20 |
| `false_claim` | Spreading claims about the case that have been shown false | −15 |
| `deflect` | Deflecting: the statement's main point turns from the victim and the attackers to shielding another group from criticism ("Black folks always get the brunt end of discussion") | −10 |

Harsh condemnation of the attacker is **not** penalized (§2.1).

`deflect` does not cover: a plain call for unity or safety, solidarity with the Asian community, stating facts about the investigation, or a brief caution against blaming a whole group inside a statement that condemns the attackers. The test is the statement's main point.

`excuse` does not cover: mourning or sympathy for the victim and family, which still earns words points (§2.1); stating what the law allows for minors; a defense lawyer doing their job; or supporting juvenile-justice policy while also condemning the attack. It needs the person's own words, not a commentator's reading of them.

### 2.7 Total

```
total = clamp( R × W + Rp × P + A − D − silence , −50, 100 )
```

The total is rounded to one decimal and always shown with one decimal (36.0, 26.6).

R is the words multiplier (§2.5) and Rp the showing-up multiplier (§2.2). W, P, and A already include their timeliness factor (§2.4) and any pressure factor (§2.5a), applied per record.

For public figures the formula adds S and uses their own R and action cap (§2.8).

There are no rating labels: the site shows the score itself. A person with no record and no confirmed silence shows "—" (not yet checked).


### 2.8 Public figures (tier P)

Public figures hold no office. Their influence is their voice, so their words weigh more and repeated statements count.

| Part | Politicians | Public figures |
|---|---|---|
| Words, R × W | R by tier (§2.5); best two statements per axis | **R = 2**; **every condemnation counts**, best two demands |
| Sustained voice, S | none | **+2 for each further day with a statement**, max +10 |
| Showed up | §2.2 | unchanged, ×1.0 |
| Action | every record counts; cap 50 | **best two per kind**; cap **35** |
| Aid to the family (`aid`) | 5 | **15** |
| Silence | §1 | never penalized |

Under pressure (§2.5a), timeliness (§2.4) and deductions (§2.6) apply as for everyone.

**What counts as a statement.** A reply, a quote-post or a repost with a comment counts. It is graded together with the post it answers: "Well said" on a post is graded as that post. A like or a plain repost without comment does not count.

## 3. Process safeguards

1. **Blind entry.** Records are entered and graded without looking at party. Party is joined for display only.
2. **No manual review step.** Records are compiled from news reports and official posts, partly with AI, and are scored as soon as they are added. They are not reviewed one by one by a person, and the site says so. Safeguards instead: every record links its source; the collector keeps a statement only if its quote appears word for word in the article; promises with nothing to check (`claim`) are never scored; anyone can dispute a record (item 5). Edge cases go in `review_note`.
3. **Sources.** Accepted: the person's own website or official account, or at least one mainstream outlet. Left, center, and right outlets are all accepted. Opinion pieces and Wikipedia are not. Archive every source on archive.org.
4. **Public corrections.** Every change goes through a Git commit. Rule changes bump the version here and are logged in `CHANGELOG.md`. Anyone can open an issue to add a source or dispute a score.

## 4. Photos

- Prefer Wikimedia Commons or official government portraits (public domain for many U.S. federal works).
- Every photo needs `source`, `author`, and `license`. They are listed under "Photo credits" on the page.
- If there is no clearly licensed photo, leave `photo` out. The page shows initials instead.
- For victims, use a photo only with the family's consent or as published by the family.
