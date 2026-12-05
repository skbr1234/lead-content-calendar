/* Saved clients and the daily AI counter live in Upstash Redis (free tier), reached over its REST API.
   Vercel's Upstash integration sets KV_REST_API_URL / KV_REST_API_TOKEN; UPSTASH_REDIS_REST_URL / _TOKEN work too.
   Without them the server still runs: clients stay in the browser and the AI counter is kept in memory. */
function conf(){const url=process.env.UPSTASH_REDIS_REST_URL||process.env.KV_REST_API_URL,token=process.env.UPSTASH_REDIS_REST_TOKEN||process.env.KV_REST_API_TOKEN;
  return url&&token?{url:url.replace(/\/$/,""),token}:null}
function enabled(){return !!conf()}
async function redis(cmd){const c=conf();if(!c)throw new Error("No database configured");
  const r=await fetch(c.url,{method:"POST",headers:{authorization:"Bearer "+c.token,"content-type":"application/json"},body:JSON.stringify(cmd)});
  const j=await r.json().catch(()=>({}));if(!r.ok||j.error)throw new Error("Database error: "+(j.error||r.status));return j.result}
const KEY="lcc:clients";
async function listClients(){const flat=await redis(["HGETALL",KEY])||[];const out=[];
  for(let i=0;i<flat.length;i+=2){try{out.push({id:flat[i],...JSON.parse(flat[i+1])})}catch(e){}}return out}
async function getClient(id){const v=await redis(["HGET",KEY,id]);return v?JSON.parse(v):null}
async function putClient(id,rec){await redis(["HSET",KEY,id,JSON.stringify(rec)])}
async function deleteClient(id){await redis(["HDEL",KEY,id])}
/* Counts AI calls per UTC day. Returns the new count. */
const mem={};
async function countAiCall(){const day=new Date().toISOString().slice(0,10),k="lcc:ai:"+day;
  if(!enabled()){mem[k]=(mem[k]||0)+1;return mem[k]}
  const n=await redis(["INCR",k]);if(n===1)await redis(["EXPIRE",k,3*86400]);return n}
module.exports={enabled,listClients,getClient,putClient,deleteClient,countAiCall};
