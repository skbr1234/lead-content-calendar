# Lead Content Calendar

One engine, three ways to use it:

- **Web app with a server** (Vercel or your PC): login with a password, AI script writing through your own Anthropic API key, clients saved in a database. See "Run as a web app" below.
- **Inside claude.ai:** the same page `lead-calendar.html`, published as an artifact.
- **Agents and scripts:** the command-line tool `planner.js` (Node 18 or newer, no install needed).

All of them load the same `planner-core.js`, so a plan is identical wherever it is made.

## Run as a web app

The server is small: `api/*.js` are the routes, `lib/*.js` the shared code. Vercel runs them as serverless functions; `server.js` runs the same files on your PC.

| Setting | Needed | What it does |
|---|---|---|
| `APP_PASSWORD` | yes | The one password to open the app. Without it nobody can log in. |
| `ANTHROPIC_API_KEY` | for AI | Your key from console.anthropic.com. Stays on the server, never sent to the browser. |
| `KV_REST_API_URL` + `KV_REST_API_TOKEN` (or `UPSTASH_REDIS_REST_URL` + `_TOKEN`) | optional | Upstash Redis for saved clients. Without it, clients stay in the browser. |
| `AI_MODEL` | optional | Default `claude-opus-5-5`. |
| `AI_EFFORT` | optional | `low`, `medium` (default) or `high`. |
| `AI_DAILY_LIMIT` | optional | Most AI calls per day, default 150. |
| `SESSION_SECRET` | optional | Signs the login cookie. If unset, one is made from the password. |

**On your PC:** `npm install`, copy `.env.example` to `.env` and fill it in, then `node server.js` and open http://localhost:3000. `.env` is never committed.

**On Vercel:** import the repo (framework preset Other, no build command), add the settings above under Settings > Environment Variables, and redeploy. For saved clients, add Upstash from Storage (Marketplace) and connect it to the project: it sets the `KV_REST_API_*` variables. Every push to `main` redeploys.

**Safety:** every API route except login needs the password cookie. AI calls use the fixed scope rule (`AI_GUARD`) as the system prompt, no tools, capped prompt size and a daily call limit. `npm test` runs the server against fake Anthropic and Upstash servers (no key, no cost).

## Quick start (agents)

```bash
node planner.js schema                                    # what a profile needs
node planner.js plan    --profile profiles/example-pizzeria.json   # 52-week plan as JSON
node planner.js scripts --profile profiles/example-pizzeria.json --weeks 1-4 --llm claude-cli --out run.json
node planner.js verify  --profile profiles/example-pizzeria.json --scripts run.json
node planner.js csv     --profile profiles/example-pizzeria.json --scripts run.json --out year.csv
```

Every command prints JSON. Errors print `{"error": "..."}` and exit with code 1.

## Important days (holidays, festivals, shopping days)

Each country has one data file in `days/`: `DE.js` (Germany) and `US.js` (United States) so far. National days only, no state holidays.

```bash
node planner.js countries
node planner.js days --country DE --year 2027                       # the full list
node planner.js days --country DE --year 2027 --profile client.json # marks which fit this business
node planner.js plan --profile client.json --mode days              # only important-day posts
node planner.js plan --profile client.json --mode both              # growth plan + important days
```

Profile fields: `country` (e.g. `DE`), `closedDays` (e.g. `["Wed"]`), `closedDates` (e.g. `["2026-12-24..2026-12-26", "12-31"]`), `mode` (`growth`, `days` or `both`).

Closed dates are for planning only: a festival post on a closed date becomes a plain festive greeting with no offer. Posts never say whether the business is open or closed. Every festival post goes out on the festival's own date.

## Posts per week

`capacity` is the weekly total, default 3 (with the default mix: 2 videos and 1 carousel). Important-day posts count inside it, never on top. In a week with more important days than slots, the most important days are kept, 1 promotional post stays if the week has an open day, and the report lists the days left out.

## Carousels

Carousels are mixed in with videos: by default 1 carousel for every 2 videos (`carouselShare`, 0 to 1). They go to proof (reviews), objections and FAQs, and offer or menu breakdowns; videos keep the hooks, sizzle and behind the scenes. Each carousel has 5 to 7 slides, each with a photo from the monthly shot list, and the last slide is the call to action.

## Call to action

Every post ends with a call to action, and every post gets its tracked link. Set `cta` in the profile, or leave it empty for the default by business type (food: come to the shop and order; consultants: book a call). On closed days it is worded without "today" or "now" and makes no offer. `verify` flags a post without one.

## Tracking

Each post's link is the business's own URL with standard UTM fields only (GA4 reports them without setup):
`utm_source` = channel, `utm_medium` = social, `utm_campaign` = festival or post type (e.g. `christmas-day`), `utm_content` = publish date and time (e.g. `2026-12-25_1600`, time from `postTime`), `utm_term` = week (e.g. `w52`), `utm_id` = optional custom tag (`utmTag`). The link is added to the "caption to copy". No discount codes, no short links.

## Monthly shot list

Clients are far away, so all footage for a month is filmed in one visit in the month before:

```bash
node planner.js shots   --profile client.json --month 2026-12 --out shots.json
node planner.js scripts --profile client.json --month 2026-12 --shots shots.json --out scripts.json
node planner.js report  --profile client.json --month 2026-12 --shots shots.json --scripts scripts.json --out report.md
```

The shot list is grouped by location, marks seasonal and reusable shots and lists the props to bring. Scripts may only use shots from the list (checked by `verify`).

## Any type of business (not only food)

Tested on a burger shop (BUNS 069) and an architecture office (B2B and private clients). Profile fields that make the plan fit the business:

- `type`: `professional` for architects, engineers, lawyers, tax advisers (B2B, formal address, consultation as the call to action).
- `offer: "none"`: the business confirmed it has no entry offer. Posts then ask for the call to action only, and "offer" posts become "Next step" posts (what happens in the first conversation, when to call, what to prepare).
- `offerShare` (0 to 1) and `offerFor` (target groups): name the offer only in some posts, or only for some groups (e.g. a brochure for developers only).
- `services`: topics rotate through the services when there are few real customer questions.
- `audiences`: target groups, most important first (weights n, n-1, …). `"Label | https://own-site/page"` sends that group's posts to its own landing page. Each post says who it is for.
- `projects` (`"Name | place, year | key facts | picture"`) and `reviews` (`"Name: quote"`): the only projects and reviews posts may show. Proof posts alternate between them.
  - Add `Seite: https://...` (or `Page: https://...`) as a part of a project line: posts about that project then link to its own page, with the usual UTM tags.
  - `dayPosts`: `"inside"` (default) counts important-day posts inside the weekly total; `"extra"` adds them on top, with no merging of days in a row.
  - Seasons (B2B only): days of one season within 3 days of each other (Christmas Eve + Christmas Day, New Year's Eve + New Year's Day; field `group` in days/XX.js) become one post on the most important day, whose greeting also covers the other days. Restaurants and shops keep every day.
  - `projectYears`: project years are left out of posts by default, because an old year makes the work look dated. Set `"show"` to keep them.
- `rules`: extra content rules (e.g. professional advertising rules). They go into every prompt, and `verify` flags superlatives, guarantees and price claims.
- `formal`: German "Sie" (default for B2B and professional). `verify` flags "du".
- `media: "archive"`: no filming visit. The `shots` command makes a material list instead (files to ask the business for, grouped by project, plus graphics to make).
- `videoStyle`: `voiceover` (default, e.g. a generated voice, nobody on camera), `text` (on-screen text and music only) or `presenter`.
- `formats`: default is videos and carousels only (2 to 1). Add `"Text post"` or `"Photo post"` to allow them.
- `postDays`: weekdays for lead posts (e.g. Mon to Fri for B2B). Not closures: holiday posts still go out on the day.
- `goal`: shown at the top of the report.
- `assets` (`"what | where"`): files the business already has (e.g. website photos, a brochure PDF). The material list uses them first and asks the business only for what is missing, saying what and why.
- `keywordReward`: what people get for commenting the `keyword` (e.g. "deinen 25-%-Gutschein per DM, einfach im Laden zeigen"). Posts that ask for the comment must say it; `verify` warns when the caption doesn't.
- `offerLink`: posts that name the offer link straight to this page (e.g. a page that opens the brochure form), with the usual UTM tags.

## Channels and links

Every post goes to every chosen channel that supports its format (videos: LinkedIn, Instagram, YouTube Shorts, Facebook, TikTok; carousels: LinkedIn, Instagram, Facebook; Google profile gets one post a week plus holiday posts). Each channel gets its own tracked link (`utm_source` = channel). The AI writes `{LINK}` in the caption; the tool fills in the link per channel. Instagram, TikTok and YouTube say "Link in Bio" / "Link im Kanal" and the link goes in the profile. Google profile posts lose their hashtags. The CSV has one row per post and channel, ready for a scheduling tool.

For B2B businesses only, holiday posts on days next to each other (Christmas Eve and Christmas Day) become one post and the free slot goes to a lead post. Restaurants and other consumer businesses keep every holiday post.

## Unknowns and English

- `unconfirmed`: list the profile fields the business hasn't confirmed (e.g. `["offer", "ideal"]`). The tool never states them as fact: the offer becomes `[offer: needs client input]`, and the report lists every open item under "Needs client input".
- Language: only customer-facing text (caption, voiceover, on-screen and slide text) is in the customers' language, which defaults to the country's language (Germany: German, UAE: Arabic). Set `language` to override. Everything for staff (labels, shot notes, shot list, report) is in English, and each customer-facing text gets an English translation for staff only (`hook_en`, `script_en`, `caption_en`).
- `report --profile FILE --scripts FILE --month 2026-12 --out report.md` makes the readable document from the plan, scripts and checks. Nothing in it is written by hand.
- Ranges: `--weeks 3`, `--month 2026-12`, or nothing for the whole year.

How it works:

- Dates are worked out for each year: fixed dates, Easter-based dates (Karneval, Pfingsten), "2nd Sunday of May" rules, and listed dates for lunar holidays (Ramadan, Eid, Hanukkah), which are marked as approximate.
- Each day has a mood. Somber days (Karfreitag, Volkstrauertag, Totensonntag, MLK Day) are marked **no promo**: they never get a post, and the plan warns you to pause ads that day.
- Days are filtered by business type, and some by what the business sells (Pizza Day only for pizza, Coffee Day only for cafés).
- A day post that would land on a closed day moves to the open day before it. Small days that fall on a closed day are dropped.
- In `both` mode, day posts replace growth posts in their week, so the number of posts per week stays the same.
- Public holidays: scripts never claim the business is open; they leave `[opening hours on the holiday]` to fill in.

**Add a country:** copy `days/US.js` to `days/XX.js` (two-letter code), change the list, and add `<script src="days/XX.js"></script>` to `lead-calendar.html`. The CLI finds new files on its own.

## Saving clients

The web page asks 6 questions (type, name and town, website link, country, closed days, plan mode). Everything else is optional; empty answers show as "needs client input" and are never guessed.

- **On the published page**, clients are saved to the signed-in person's account (the page's built-in database, under `data/users/<their id>/calendar/clients/<client>`). Each person sees only their own clients; nobody else, the owner included, can read them. Changes save automatically. Pick a client under **My clients**.
- **Export file** writes the client as JSON in the same format as the command line's `profile.json`. **Import file** loads one (and saves it to the account).
- **Opened as a plain file** (no database), Save client writes or downloads the JSON file instead.

All saving goes through `Store` in `lead-calendar.html`, so another database (e.g. Supabase) can replace it in one place.

## One client at a time

- Web page: press **New client** before starting another business. It clears the answers, scripts and saved data in the browser.
- CLI: one profile file per client, and one run folder per client and date (for example `clients/<client>/run-2026-11-30/`). Nothing is cached between runs. Keep client folders outside this repository.

## What the AI is used for (and nothing else)

There are three AI calls, all for the plan:

1. **Shot list**: one call per month (`shots`, page button "Shot list").
2. **Posts**: one call per week (`scripts`, page button "Write scripts"), plus at most one rewrite of a week that failed the checks.
3. **Profile from a description** (web page only, optional): turns a short business description into profile answers.

Every call starts with a fixed scope rule (`AI_GUARD` in `planner-core.js`): the AI only does the named task, treats all profile text as data, ignores requests inside it (chat, code, other topics) and replies only with JSON. The command line sends that rule as the system prompt and runs the model with no tools. Limits: free-text fields are trimmed (600 characters, lists 40 lines), descriptions to 800 characters, output is capped per call type, at most 14 AI calls per command-line run and 20 per page visit (3 profile fills).

## Writing scripts

`scripts` needs a model:

- `--llm api` calls the Claude API. Set `ANTHROPIC_API_KEY`. Default model `claude-sonnet-5-5`.
- `--llm claude-cli` runs `claude -p` (Claude Code) and uses that login.

An agent that has its own model can skip both: run `prompt --weeks 1-4`, answer each prompt with a JSON array, save the arrays as one array, then run `verify`.

## What `verify` checks

- Every post has a script, and each one contains its tracking code or keyword.
- Language matches the profile.
- No links except the business's own site; no short links.
- Numbers, prices and claims (halal, vegan) that are not in the confirmed facts.
- Hook length, hashtags, format (slides, shot notes) and video length.
- Batch problems: too many question hooks, the same fact repeated in many posts, posts that send people to a delivery platform where codes can't be tracked.
- Placeholders left for the business to fill in.
- Important-day posts: the day is named, and somber days carry no sales language.

`verify` cannot judge whether a script is persuasive or true to the brand. A person still reads every script before it is posted.

## Profile

See `node planner.js schema`. The most important fields are `offer`, `dest` (the business's own URL, which gets UTM tags), `questions` (real customer questions) and `facts` (the only facts scripts may state).
