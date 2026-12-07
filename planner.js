#!/usr/bin/env node
/* Lead Content Calendar, command-line version for agents and scripts.
   Same engine as the web page (planner-core.js). JSON in, JSON out.
   Run `node planner.js help` for usage. */
"use strict";
const fs=require("fs"),path=require("path"),{spawn}=require("child_process");
const core=require(path.join(__dirname,"planner-core.js"));

const HELP=`Lead Content Calendar CLI

Commands (all print JSON to stdout; errors print {"error":...} and exit 1):
  schema                         Profile fields and what they mean
  presets                        Example profiles you can start from
  countries                      Countries that have a list of important days
  days     --country DE [--year 2027] [--profile FILE]
                                 Important days of that year (holidays, cultural, shopping,
                                 pop culture). With a profile: marks which fit the business
  plan     --profile FILE [--mode growth|days|both] [--month 2026-12 | --weeks 1-4]
                                 The plan (whole year unless you give a month or weeks).
                                 growth = lead posts only, days = important-day posts only,
                                 both = growth plan with important-day posts swapped in
  prompt   --profile FILE --weeks 1-4  (or --month 2026-12)
                                 The exact script-writing prompt per week (for agents
                                 that want to write the scripts with their own model)
  scripts  --profile FILE --month 2026-12 (or --weeks 1-4) [--llm api|claude-cli] [--model ID]
                                 Writes scripts for those weeks with a model, then checks them
  verify   --profile FILE --scripts FILE [--weeks 1-4]
                                 Checks scripts from any source against the plan and facts
  shots    --profile FILE --month 2026-12 [--llm ...] --out shots.json
                                 One shot list for the month, grouped for a single filming visit.
                                 Run it first, then pass --shots shots.json to scripts and report
  report   --profile FILE --scripts FILE [--month 2026-12 | --weeks 1-4] --out FILE.md
                                 Readable report (scripts, English, needs client input, checks). --for client: a clean version for the business owner; --for review: only the main post of each idea, in English, for review before anything is made;
                                 made only from the plan and the scripts
  csv      --profile FILE [--scripts FILE] [--month 2026-12 | --weeks 1-4] --out FILE
                                 Spreadsheet of the year (and scripts, if given)

Range: --weeks 3 (one week), --month 2026-12 (one month), nothing (whole year for plan and csv;
weeks 1-4 for prompt and scripts). A week belongs to the month its Thursday is in.
Language: if the profile language is not English, every hook, script and caption also comes
in English (hook_en, script_en, caption_en). Set "translate": false in the profile to turn it off.

Options:
  --profile FILE   Profile JSON (see 'schema'). Use --preset NAME instead to load an example.
  --out FILE       Also write the JSON result to this file
  --llm api        Claude API. Needs ANTHROPIC_API_KEY. Default model claude-sonnet-5-5.
  --llm claude-cli Runs 'claude -p' (Claude Code) as the model. Uses that login.

Agent workflow: plan -> prompt -> (your model answers each prompt with a JSON array)
-> save all answers as one JSON array -> verify. Or run 'scripts' to do it in one step.`;

const SCHEMA={
  name:"Business name",what:"What you sell, one line in customer words",type:"food|retail|clinic|trades|design|coach|agency|it|professional|other",
  audience:"b2c|b2b",scope:"local|regional|national",location:"Town or region",ticket:"Average sale (number)",currency:"e.g. EUR",
  freq:"How often one customer buys: weekly|monthly|yearly|once",cycle:"Time to decide: same|days|weeks|months|quarters",
  ideal:"Ideal customer: who, what problem, what they search for",offer:"Small risk-free first-step offer",lead:"What counts as a lead",
  dest:"Lead link on the business's own site (UTM tags are added; no short links)",prefix:"Tracking code prefix, e.g. LUCA",keyword:"Comment keyword, e.g. BURGER",
  questions:"Real customer questions, one per line",facts:"Confirmed facts the scripts may state (hours, phone, prices), one per line. Anything else becomes a [placeholder].",
  peaks:"Busy months, array of 0-11 (0 = Jan)",lows:"Quiet months, array of 0-11",events:"Key dates, one per line as MM-DD Name",
  channels:"Array of instagram|tiktok|facebook|linkedin|gbp|youtube|pinterest|whatsapp",capacity:"Posts the team can really make per week",
  unconfirmed:"Fields the business has not confirmed, e.g. [\"offer\",\"ideal\"]. The tool writes them as [needs client input] placeholders and lists them in the report.",
  start:"First Monday, YYYY-MM-DD",language:"Script language, e.g. Deutsch or English",
  country:"Country code for important days, e.g. DE or US (see 'countries'). National days only.",
  closedDays:"Weekdays the business is closed, e.g. [\"Wed\"]. Day posts never land on these.",
  closedDates:"Specific closed dates, e.g. [\"2026-12-24..2026-12-26\", \"12-31\", \"01-01\"] (MM-DD repeats every year). Used for scheduling only: festival posts on these dates become plain greetings with no offer. Posts never mention closures.",
  carouselShare:"Share of carousels among videos and carousels, 0 to 1. Default 0.33 (1 carousel for every 2 videos). 0 = no carousels.",
  cta:"Main call to action for every post, e.g. \"Come to the shop and order\". Default depends on the type (food: visit and order; consultants: book a call).",
  postTime:"Scheduled publish time, e.g. \"16:00\" (default 16:00 for food, 09:00 otherwise). Goes into utm_content with the date.",
  utmTag:"Optional custom tag added to every tracking link as utm_id, e.g. \"winter-shoot\".",
  mode:"growth (default) | days (important-day posts only) | both",
  dayPosts:"\"extra\": important-day posts come on top of the weekly total (none dropped). Default: they count inside it.",
  pastDays:"An important day that has just passed still gets a post saying the day is over but its spirit stays, on the first open day, if that is at most this many days after it. Default 3, 0 = off.",
  firstPostDate:"Earliest date a post can go out, YYYY-MM-DD (e.g. tomorrow, so there is time to review). Days before it count as passed (see pastDays).",
  offer:"Small risk-free first-step offer. \"none\" = confirmed: no offer, every post asks for the call to action only.",
  offerShare:"Share of lead posts that name the offer, 0 to 1 (default 1 = all). The rest ask for the call to action only.",
  services:"The business's services, one per line. Topics rotate through them when there are few customer questions.",
  audiences:"Target groups, most important first, one per line. Optional own landing page: \"Developers and investors | https://site/b2b\". The first group gets the most posts.",
  projects:"Real projects that posts may show, one per line: \"Name | place, year | key facts | picture or page\".",
  reviews:"Real reviews that posts may quote, one per line: \"Name: quote\".",
  rules:"Extra content rules the business must follow, e.g. professional advertising rules. They override the tool's style rules; verify flags superlatives and guarantees.",
  formal:"true = formal address (German 'Sie'). Default: true for B2B and professional, else false.",
  media:"shoot (default: one filming visit a month) | archive (the business sends existing photos, plans, renders; the team makes graphics)",
  videoStyle:"voiceover (default) | text (on-screen text and music, no voice) | presenter (someone speaks to camera)",
  formats:"Allowed formats, e.g. [\"Short video\",\"Carousel\"] (default). Add \"Text post\" or \"Photo post\" to allow them.",
  postDays:"Weekdays to publish lead posts on, e.g. [\"Mon\",\"Tue\",\"Wed\",\"Thu\",\"Fri\"]. Not closures: important-day posts still go out on the day.",
  linkedinProfile:"Optional: a person's LinkedIn profile that shares each LinkedIn post, e.g. the founder.",
  goal:"Monthly goal shown in the report, e.g. \"3 booked consultations a month\"."
};

function args(argv){const o={_:[]};for(let i=0;i<argv.length;i++){const a=argv[i];if(a.startsWith("--")){const k=a.slice(2);const v=argv[i+1]&&!argv[i+1].startsWith("--")?argv[++i]:true;o[k]=v}else o._.push(a)}return o}
function fail(msg){process.stdout.write(JSON.stringify({error:msg},null,2)+"\n");process.exit(1)}
function out(obj,o){const s=JSON.stringify(obj,null,2);if(o.out&&typeof o.out==="string")fs.writeFileSync(o.out,s);process.stdout.write(s+"\n")}
function loadProfile(o){
  let p;
  if(o.preset){p=core.PRESETS[o.preset];if(!p)fail("Unknown preset. Try: "+Object.keys(core.PRESETS).join(", "));p={...p,type:core.PRESET_TYPE[o.preset]}}
  else if(o.profile){try{p=JSON.parse(fs.readFileSync(o.profile,"utf8"))}catch(e){fail("Can't read profile: "+e.message)}}
  else fail("Give --profile FILE or --preset NAME");
  p={...p};if(!p.start)p.start=core.nextMonday();
  if(Array.isArray(p.questions))p.questions=p.questions.join("\n");
  if(Array.isArray(p.facts))p.facts=p.facts.join("\n");
  if(Array.isArray(p.events))p.events=p.events.join("\n");
  if(p.mode&&!["growth","days","both"].includes(p.mode))fail("mode must be growth, days or both");
  const miss=["name","dest"].filter(k=>!p[k]);if(miss.length)fail("Profile is missing: "+miss.join(", "));
  return p;
}
function pick(plan,o,dflt){
  try{const W=core.selectWeeks(plan,o.month?{month:o.month}:o.weeks?{weeks:o.weeks}:dflt);
    if((o.month||o.weeks)&&!W.length)fail("No plan weeks in that range. The plan starts "+core.iso(plan.weeks[0].start)+"; set 'start' in the profile.");return W}
  catch(e){fail(e.message)}
}
/* Every AI call goes through here: a fixed scope rule as the system prompt, no tools, capped output, capped calls per run. */
let AI_CALLS=0;
function aiBudget(){if(++AI_CALLS>core.AI_LIMITS.callsPerRun)throw new Error("Stopped: more than "+core.AI_LIMITS.callsPerRun+" AI calls in one run. Plan fewer weeks at a time.")}
function callApi(prompt,model,kind){aiBudget();
  const key=process.env.ANTHROPIC_API_KEY;if(!key)return Promise.reject(new Error("ANTHROPIC_API_KEY is not set. Use --llm claude-cli, or the 'prompt' + 'verify' commands."));
  return fetch((process.env.ANTHROPIC_BASE_URL||"https://api.anthropic.com")+"/v1/messages",{method:"POST",
    headers:{"content-type":"application/json","x-api-key":key,"anthropic-version":"2023-06-01"},
    body:JSON.stringify({model:model||"claude-sonnet-5-5",max_tokens:core.AI_LIMITS.tokens[kind||"scripts"]||4000,system:core.AI_GUARD,messages:[{role:"user",content:prompt}]})})
    .then(async r=>{const j=await r.json();if(!r.ok)throw new Error("API "+r.status+": "+JSON.stringify(j.error||j));return j.content.filter(c=>c.type==="text").map(c=>c.text).join("")});
}
function callClaudeCli(prompt,model,kind){
  return new Promise((res,rej)=>{
    try{aiBudget()}catch(e){return rej(e)}
    /* plain model only: our scope rule replaces Claude Code's system prompt, and no tools (no files, commands or web) */
    const a=["-p","--output-format","text","--system-prompt",core.AI_GUARD,"--tools",""];if(model)a.push("--model",model);
    const ch=spawn("claude",a,{stdio:["pipe","pipe","pipe"],cwd:require("os").tmpdir()});let so="",se="";
    ch.stdout.on("data",d=>so+=d);ch.stderr.on("data",d=>se+=d);
    ch.on("error",e=>rej(new Error("Can't start 'claude': "+e.message)));
    ch.on("close",code=>code===0?res(so):rej(new Error("claude exited "+code+": "+se.slice(0,400))));
    ch.stdin.end(prompt);
  });
}
function loadShots(o){if(!o.shots)return null;try{return core.parseShots(JSON.parse(fs.readFileSync(o.shots,"utf8")))}catch(e){fail("Can't read shots: "+e.message)}}
function toCsv(p,plan,scripts,only){
  /* one row per post and channel, ready for a scheduling tool: the caption already has that channel's own tracked link */
  const by=Object.fromEntries((scripts||[]).map(s=>[s.id,s]));
  const bi=core.bilingual(p);
  const rows=[["Week","Post","Publish on","Time","Channel","Important day","Post type","Format","For","Topic","YouTube title","Hook","Script",...(bi?["Hook (English)","Script (English)","Caption (English)"]:[]),"Call to action","Tracked link","Caption to copy","Channel note"]];
  const keep=only?new Set(only.map(w=>w.wn)):null;const time=core.postTime(p).replace(/(\d\d)(\d\d)/,"$1:$2");
  plan.months.forEach(m=>m.weeks.forEach(w=>{if(keep&&!keep.has(w.wn))return;w.posts.forEach(x=>{const s=by[x.id];
    [x.primary,...x.also].forEach(ch=>rows.push([w.wn,x.id,x.date||"",time,core.CHANNELS[ch],x.day?(x.day.label||x.day.name):"",x.day?"Important day":core.typeLabel(x.type,p),x.format,x.speakTo||"",x.topic,
      ch==="youtube"&&s?s.title||"":"",s?s.hook:x.hook,s?s.script:"",...(bi?[s?s.hook_en||"":"",s?s.script_en||"":"",s?s.caption_en||"":""]:[]),s?s.cta||x.cta:x.cta,(x.links||{})[ch]||x.utm||"",
      s?core.channelCaption(p,x,s,ch):"",core.channelNote(p,x,ch)]))})}));
  return "\ufeff"+rows.map(r=>r.map(v=>{v=String(v??"");return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v}).join(",")).join("\n");
}
function summarizeChecks(checks){const c={error:0,warn:0,info:0};checks.forEach(x=>c[x.severity]++);return c}

(async()=>{
  const o=args(process.argv.slice(2));const cmd=o._[0]||"help";
  if(cmd==="help"||o.help){process.stdout.write(HELP+"\n");return}
  if(cmd==="schema")return out({profile:SCHEMA},o);
  if(cmd==="presets")return out(Object.fromEntries(Object.entries(core.PRESETS).map(([k,v])=>[k,{...v,type:core.PRESET_TYPE[k]}])),o);
  if(cmd==="countries")return out({countries:core.countries()},o);
  if(cmd==="days"){
    let p={};if(o.profile||o.preset)p=loadProfile(o);
    const country=String(o.country||p.country||"");if(!country)fail("days needs --country CODE (see 'countries')");
    if(!core.countryData(country))fail("No list of important days for '"+country+"'. Known: "+core.countries().map(c=>c.code).join(", "));
    const year=+(o.year||new Date().getFullYear());
    const list=core.daysForYear(country,year,p).map(d=>({date:core.iso(d.date),weekday:core.WEEKDAYS[d.date.getDay()],name:d.name,en:d.en,category:d.cat,importance:d.imp,
      mood:d.mood,noPromo:d.quiet||undefined,approxDate:d.approx||undefined,idea:d.idea,...(o.profile||o.preset?{fitsBusiness:d.applies&&!d.quiet}:{})}));
    return out({country:country.toUpperCase(),year,count:list.length,days:list},o);
  }
  const p=loadProfile(o);if(o.mode)p.mode=o.mode;if(o.country)p.country=o.country;const plan=core.buildPlan(p);
  if(cmd==="plan"){const W=o.month||o.weeks?pick(plan,o):null;const keep=W?new Set(W.map(w=>"W"+w.wn)):null;
    return out({...core.planToJSON(p,plan,W),checks:core.verifyPlan(p,plan).filter(c=>!keep||!/^W\d/.test(c.where||c.id||"")||keep.has(String(c.where).slice(0,3)))},o)}
  if(cmd==="report"){if(!o.out)fail("report needs --out FILE.md");if(!o.scripts)fail("report needs --scripts FILE");
    let sc;try{const raw=JSON.parse(fs.readFileSync(o.scripts,"utf8"));sc=core.parseScripts(Array.isArray(raw)?raw:raw.scripts)}catch(e){fail("Can't read scripts: "+e.message)}
    const ids=new Set(sc.map(s=>s.id));const W=o.month||o.weeks?pick(plan,o):plan.weeks.filter(w=>w.posts.some(x=>ids.has(x.id)));
    const shots=loadShots(o);const checks=core.verifyScripts(p,plan,W.map(w=>+w.wn),sc,shots).concat(shots?core.verifyShots(plan,W,shots):[]);
    fs.writeFileSync(o.out,o.for==='client'?core.clientMarkdown(p,plan,W,sc,shots):o.for==='review'?core.reviewMarkdown(p,plan,W,sc):core.reportMarkdown(p,plan,W,sc,checks,shots));process.stdout.write(JSON.stringify({written:o.out,posts:W.reduce((n,w)=>n+w.posts.length,0),scripts:sc.length})+"\n");return}
  if(cmd==="csv"){if(!o.out)fail("csv needs --out FILE");let sc=null;if(o.scripts){{const raw=JSON.parse(fs.readFileSync(o.scripts,"utf8"));sc=core.parseScripts(Array.isArray(raw)?raw:raw.scripts)}}
    const W=o.month||o.weeks?pick(plan,o):null;
    fs.writeFileSync(o.out,toCsv(p,plan,sc,W));process.stdout.write(JSON.stringify({written:o.out,rows:W?W.reduce((n,w)=>n+w.posts.length,0):plan.total})+"\n");return}
  const W=pick(plan,o,{weeks:"1-4"});const weeks=W.map(w=>+w.wn);
  const SH=loadShots(o);
  if(cmd==="prompt")return out({weeks:W.map(w=>({week:w.wn,postIds:w.posts.map(x=>x.id),prompt:core.promptFor(p,[w],SH)}))},o);
  if(cmd==="shots"){
    const llm=o.llm||(process.env.ANTHROPIC_API_KEY?"api":"claude-cli");const call=llm==="api"?callApi:llm==="claude-cli"?callClaudeCli:null;if(!call)fail("Unknown --llm");
    if(o.prompt)return out({prompt:core.shotPromptFor(p,W)},o);
    process.stderr.write("Planning the shot list for "+W.length+" weeks...\n");
    let sh;try{sh=core.parseShots(await call(core.shotPromptFor(p,W),o.model,"shots"))}catch(e){fail(e.message)}
    const checks=core.verifyShots(plan,W,sh);return out({...sh,weeks:W.map(w=>w.wn),checks},o);
  }
  if(cmd==="verify"){if(!o.scripts)fail("verify needs --scripts FILE");let sc;try{{const raw=JSON.parse(fs.readFileSync(o.scripts,"utf8"));sc=core.parseScripts(Array.isArray(raw)?raw:raw.scripts)}}catch(e){fail("Can't read scripts: "+e.message)}
    const ids=new Set(sc.map(s=>s.id));const wk=o.weeks||o.month?weeks:plan.weeks.filter(w=>w.posts.some(x=>ids.has(x.id))).map(w=>+w.wn);
    const checks=core.verifyScripts(p,plan,wk,sc,SH);return out({weeks:wk,counts:summarizeChecks(checks),checks},o)}
  if(cmd==="scripts"){
    const llm=o.llm||(process.env.ANTHROPIC_API_KEY?"api":"claude-cli");const call=llm==="api"?callApi:llm==="claude-cli"?callClaudeCli:null;
    if(!call)fail("Unknown --llm. Use api or claude-cli");
    const all=[],errors=[];
    for(const w of W){
      process.stderr.write("Writing week "+w.wn+"...\n");
      try{const text=await call(core.promptFor(p,[w],SH),o.model,"scripts");all.push(...core.parseScripts(text))}
      catch(e){errors.push({week:w.wn,error:e.message})}
    }
    let checks=core.verifyScripts(p,plan,weeks,all,SH);
    /* A week with errors (a cut-off call to action, a closure mention, a missing shot...) is rewritten once, with the problems listed. */
    for(const w of W){const ids=new Set(w.posts.map(x=>x.id));const errs=checks.filter(c=>c.severity==="error"&&ids.has(c.id));if(!errs.length)continue;
      process.stderr.write("Rewriting week "+w.wn+" to fix "+errs.length+" problem(s)...\n");
      try{const text=await call(core.promptFor(p,[w],SH)+"\n\nYOUR LAST ATTEMPT HAD THESE PROBLEMS. Fix them and follow every rule above:\n"+errs.map(c=>"- "+c.id+": "+c.detail).join("\n"),o.model,"scripts");
        const redo=core.parseScripts(text);redo.forEach(r=>{const i=all.findIndex(s=>s.id===r.id);if(i>=0)all[i]=r;else all.push(r)})}
      catch(e){errors.push({week:w.wn,error:"rewrite failed: "+e.message})}}
    checks=core.verifyScripts(p,plan,weeks,all,SH);
    return out({llm,model:o.model||null,weeks,errors,counts:summarizeChecks(checks),checks,scripts:all},o);
  }
  fail("Unknown command '"+cmd+"'. Run: node planner.js help");
})().catch(e=>fail(e.message));
