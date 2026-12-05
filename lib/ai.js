/* The only place the server talks to Claude. The API key comes from ANTHROPIC_API_KEY and never reaches the browser.
   Every call uses the tool's fixed scope rule (planner-core.js AI_GUARD) as the system prompt, no tools, and capped output. */
const Anthropic=require("@anthropic-ai/sdk").default||require("@anthropic-ai/sdk");
const core=require("../planner-core.js");
const KINDS=["scripts","shots","profile"];
function model(){return process.env.AI_MODEL||"claude-opus-5-5"}
function enabled(){return !!process.env.ANTHROPIC_API_KEY}
let client=null;
function getClient(){if(!client)client=new Anthropic({apiKey:process.env.ANTHROPIC_API_KEY,timeout:280000,maxRetries:1});return client}
async function write(kind,prompt){
  /* max_tokens covers thinking plus the answer; the answer itself is kept short by the prompt rules. */
  const answer=core.AI_LIMITS.tokens[kind]||4000;
  const stream=getClient().beta.messages.stream({
    model:model(),max_tokens:answer+16000,
    output_config:{effort:process.env.AI_EFFORT||"medium"},
    betas:["server-side-fallback-2026-07-01"],fallbacks:"default",
    system:core.AI_GUARD,messages:[{role:"user",content:prompt}]});
  const msg=await stream.finalMessage();
  if(msg.stop_reason==="refusal"){const e=new Error("Claude declined this request.");e.code="refused";throw e}
  const text=msg.content.filter(b=>b.type==="text").map(b=>b.text).join("");
  if(!text.trim()){const e=new Error(msg.stop_reason==="max_tokens"?"The answer was too long and got cut off. Try fewer weeks.":"Claude returned no text.");e.code="empty";throw e}
  return {text,model:msg.model,usage:{input:msg.usage.input_tokens,output:msg.usage.output_tokens}};
}
module.exports={KINDS,write,enabled,model};
