/* The only place the server talks to an AI model. API keys come from environment variables and never reach the browser.
   Every call uses the tool's fixed scope rule (planner-core.js AI_GUARD) as the system prompt, no tools, and capped output.
   Providers:
     anthropic   ANTHROPIC_API_KEY   default model claude-opus-5-5
     openrouter  OPENROUTER_API_KEY  default model anthropic/claude-opus-5.5 (any OpenRouter model id works)
   AI_PROVIDER picks one; if unset, OpenRouter is used when its key is set, otherwise Anthropic. AI_MODEL overrides the model. */
const core=require("../planner-core.js");
const KINDS=["scripts","shots","profile"];
const DEFAULT_MODEL={anthropic:"claude-opus-5-5",openrouter:"anthropic/claude-opus-5.5"};
function provider(){const p=String(process.env.AI_PROVIDER||"").toLowerCase();if(p==="anthropic"||p==="openrouter")return p;return process.env.OPENROUTER_API_KEY?"openrouter":"anthropic"}
function model(){return process.env.AI_MODEL||DEFAULT_MODEL[provider()]}
function enabled(){return !!(provider()==="openrouter"?process.env.OPENROUTER_API_KEY:process.env.ANTHROPIC_API_KEY)}
function effort(){return process.env.AI_EFFORT||"medium"}
function err(message,code,status){const e=new Error(message);if(code)e.code=code;if(status)e.status=status;return e}
/* max_tokens covers thinking plus the answer; the answer itself is kept short by the prompt rules. */
function maxTokens(kind){return (core.AI_LIMITS.tokens[kind]||4000)+16000}

let anthropic=null;
async function viaAnthropic(kind,prompt){
  if(!anthropic){const Anthropic=require("@anthropic-ai/sdk").default||require("@anthropic-ai/sdk");anthropic=new Anthropic({apiKey:process.env.ANTHROPIC_API_KEY,timeout:280000,maxRetries:1})}
  const stream=anthropic.beta.messages.stream({
    model:model(),max_tokens:maxTokens(kind),output_config:{effort:effort()},
    betas:["server-side-fallback-2026-07-01"],fallbacks:"default",
    system:core.AI_GUARD,messages:[{role:"user",content:prompt}]});
  const msg=await stream.finalMessage();
  if(msg.stop_reason==="refusal")throw err("Claude declined this request.","refused");
  const text=msg.content.filter(b=>b.type==="text").map(b=>b.text).join("");
  if(!text.trim())throw err(msg.stop_reason==="max_tokens"?"The answer was too long and got cut off. Try fewer weeks.":"The model returned no text.","empty");
  return {text,provider:"anthropic",model:msg.model,usage:{input:msg.usage.input_tokens,output:msg.usage.output_tokens}};
}

async function viaOpenRouter(kind,prompt){
  const base=(process.env.OPENROUTER_BASE_URL||"https://openrouter.ai/api/v1").replace(/\/$/,"");
  let r;
  try{r=await fetch(base+"/chat/completions",{method:"POST",signal:AbortSignal.timeout(280000),
    headers:{authorization:"Bearer "+process.env.OPENROUTER_API_KEY,"content-type":"application/json","x-title":"Lead Content Calendar"},
    body:JSON.stringify({model:model(),max_tokens:maxTokens(kind),reasoning:{effort:effort()},
      messages:[{role:"system",content:core.AI_GUARD},{role:"user",content:prompt}]})})}
  catch(e){throw err("Could not reach OpenRouter: "+e.message,"network")}
  const j=await r.json().catch(()=>({}));
  if(!r.ok||j.error){const m=(j.error&&(j.error.message||JSON.stringify(j.error)))||("HTTP "+r.status);throw err("OpenRouter: "+m,null,(j.error&&+j.error.code)||r.status)}
  const ch=j.choices&&j.choices[0]||{};const text=String(ch.message&&ch.message.content||"");
  if(ch.finish_reason==="content_filter"||ch.native_finish_reason==="refusal")throw err("The model declined this request.","refused");
  if(!text.trim())throw err(ch.finish_reason==="length"?"The answer was too long and got cut off. Try fewer weeks.":"The model returned no text.","empty");
  return {text,provider:"openrouter",model:j.model||model(),usage:{input:j.usage&&j.usage.prompt_tokens,output:j.usage&&j.usage.completion_tokens}};
}

function write(kind,prompt){return provider()==="openrouter"?viaOpenRouter(kind,prompt):viaAnthropic(kind,prompt)}
module.exports={KINDS,write,enabled,model,provider};
