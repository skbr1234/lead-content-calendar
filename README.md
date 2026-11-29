# Lead Content Calendar

One engine, two ways to use it:

- **People:** the web page `lead-calendar.html` (published as an artifact).
- **Agents and scripts:** the command-line tool `planner.js` (Node 18 or newer, no install needed).

Both load the same `planner-core.js`, so a plan made in the page and a plan made by an agent are identical for the same profile.

## Quick start (agents)

```bash
node planner.js schema                                    # what a profile needs
node planner.js plan    --profile profiles/example-pizzeria.json   # 52-week plan as JSON
node planner.js scripts --profile profiles/example-pizzeria.json --weeks 1-4 --llm claude-cli --out run.json
node planner.js verify  --profile profiles/example-pizzeria.json --scripts run.json
node planner.js csv     --profile profiles/example-pizzeria.json --scripts run.json --out year.csv
```

Every command prints JSON. Errors print `{"error": "..."}` and exit with code 1.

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

`verify` cannot judge whether a script is persuasive or true to the brand. A person still reads every script before it is posted.

## Profile

See `node planner.js schema`. The most important fields are `offer`, `dest` (the business's own URL, which gets UTM tags), `questions` (real customer questions) and `facts` (the only facts scripts may state).
