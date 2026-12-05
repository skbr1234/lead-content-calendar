/* POST {kind: "scripts"|"shots"|"profile", prompt} -> {text}. Logged-in users only, capped per day (AI_DAILY_LIMIT, default 150). */
const {send,fail,body}=require("../lib/http");const auth=require("../lib/auth");const ai=require("../lib/ai");const store=require("../lib/store");
const MAX_PROMPT=60000;
module.exports=async(req,res)=>{
  if(req.method!=="POST")return fail(res,405,"Use POST");
  if(!auth.guard(req,res))return;
  if(!ai.enabled())return fail(res,503,"AI is not set up. Add OPENROUTER_API_KEY or ANTHROPIC_API_KEY in the settings.","no_ai");
  const {kind,prompt}=body(req);
  if(!ai.KINDS.includes(kind))return fail(res,400,"Unknown kind. Use one of: "+ai.KINDS.join(", "));
  if(typeof prompt!=="string"||!prompt.trim())return fail(res,400,"Missing prompt");
  if(prompt.length>MAX_PROMPT)return fail(res,413,"The request is too long. Write fewer weeks at a time.");
  const limit=+process.env.AI_DAILY_LIMIT||150;
  let n;try{n=await store.countAiCall()}catch(e){return fail(res,500,"Could not check the daily AI limit: "+e.message)}
  if(n>limit)return fail(res,429,"Daily AI limit reached ("+limit+" calls). It resets at midnight UTC.","limit");
  try{send(res,200,await ai.write(kind,prompt))}
  catch(e){const s=e.status;console.error("ai error",s||"",e.message);
    if(e.code==="refused"||e.code==="empty")return fail(res,422,e.message,e.code);
    if(s===429||s===529)return fail(res,429,"Claude is busy right now. Wait a minute, then try again.","rate_limited");
    if(s===401)return fail(res,502,"The AI API key was rejected. Check "+(ai.provider()==="openrouter"?"OPENROUTER_API_KEY":"ANTHROPIC_API_KEY")+".","bad_key");
    if(s===402)return fail(res,502,"The AI account is out of credit. Top it up, then try again.","no_credit");
    fail(res,502,"Claude could not answer: "+(e.message||"unknown error"))}};
