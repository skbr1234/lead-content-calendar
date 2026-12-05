/* End-to-end test of the server with fake Anthropic and fake Upstash servers. No real key, no cost.
   Run: npm test */
const http=require("http"),assert=require("assert"),{spawn}=require("child_process"),path=require("path");
function listen(handler){return new Promise(r=>{const s=http.createServer(handler);s.listen(0,"127.0.0.1",()=>r(s))})}
const calls={ai:[]};
/* Fake Anthropic Messages API (streaming). */
function fakeAnthropic(req,res){let raw="";req.on("data",d=>raw+=d);req.on("end",()=>{const b=JSON.parse(raw);calls.ai.push({body:b,headers:req.headers});
  const text=b.messages[0].content.includes("FAIL_REFUSE")?null:"[]";
  res.writeHead(200,{"content-type":"text/event-stream"});const ev=(t,d)=>res.write("event: "+t+"\ndata: "+JSON.stringify({type:t,...d})+"\n\n");
  ev("message_start",{message:{id:"msg_1",type:"message",role:"assistant",model:b.model,content:[],stop_reason:null,stop_sequence:null,usage:{input_tokens:10,output_tokens:0}}});
  if(text!=null){ev("content_block_start",{index:0,content_block:{type:"text",text:""}});ev("content_block_delta",{index:0,delta:{type:"text_delta",text}});ev("content_block_stop",{index:0})}
  ev("message_delta",{delta:{stop_reason:text==null?"refusal":"end_turn",stop_sequence:null},usage:{output_tokens:5}});ev("message_stop",{});res.end()})}
/* Fake Upstash REST: POST [cmd,...args] -> {result}. */
const kv={},hashes={};
function fakeRedis(req,res){let raw="";req.on("data",d=>raw+=d);req.on("end",()=>{
  if(req.headers.authorization!=="Bearer tok"){res.writeHead(401);return res.end('{"error":"bad token"}')}
  const [cmd,...a]=JSON.parse(raw);let result=null;const h=k=>hashes[k]=hashes[k]||{};
  if(cmd==="HSET"){h(a[0])[a[1]]=a[2];result=1}else if(cmd==="HGET")result=h(a[0])[a[1]]??null;
  else if(cmd==="HDEL"){delete h(a[0])[a[1]];result=1}else if(cmd==="HGETALL")result=Object.entries(h(a[0])).flat();
  else if(cmd==="INCR")result=kv[a[0]]=(kv[a[0]]||0)+1;else if(cmd==="EXPIRE")result=1;
  res.writeHead(200,{"content-type":"application/json"});res.end(JSON.stringify({result}))})}
(async()=>{
  const A=await listen(fakeAnthropic),R=await listen(fakeRedis);const port=3900+Math.floor(Math.random()*90);
  const env={...process.env,PORT:String(port),APP_PASSWORD:"pw-test",ANTHROPIC_API_KEY:"sk-test",ANTHROPIC_BASE_URL:"http://127.0.0.1:"+A.address().port,
    UPSTASH_REDIS_REST_URL:"http://127.0.0.1:"+R.address().port,UPSTASH_REDIS_REST_TOKEN:"tok",AI_DAILY_LIMIT:"3",NO_PROXY:"127.0.0.1,localhost",no_proxy:"127.0.0.1,localhost"};
  const srv=spawn(process.execPath,[path.join(__dirname,"..","server.js")],{env,stdio:["ignore","pipe","inherit"]});
  await new Promise(r=>srv.stdout.on("data",d=>{if(/running at/.test(d))r()}));
  const base="http://127.0.0.1:"+port;let cookie="";
  const req=async(p,o={})=>{const r=await fetch(base+p,{...o,headers:{"content-type":"application/json",cookie,...(o.headers||{})}});const sc=r.headers.get("set-cookie");if(sc)cookie=sc.split(";")[0];
    const t=await r.text();let j=null;try{j=JSON.parse(t)}catch(e){}return {status:r.status,json:j,text:t,headers:r.headers}};
  let ok=0;const t=async(name,fn)=>{try{await fn();ok++;console.log("ok  ",name)}catch(e){console.log("FAIL",name,"\n   ",e.message);process.exitCode=1}};
  await t("pages are served, server code is not",async()=>{
    assert.equal((await req("/")).status,200);const h=await req("/lead-calendar.html");assert.equal(h.status,200);assert.match(h.headers.get("content-type"),/utf-8/);
    for(const p of ["/server.js","/lib/auth.js","/api/ai.js","/.env","/package.json","/../server.js"])assert.equal((await req(p)).status,404,p)});
  await t("me before login",async()=>{const r=await req("/api/me");assert.deepEqual(r.json,{app:"lead-calendar",loggedIn:false,passwordSet:true,ai:true,aiProvider:"anthropic",db:true})});
  await t("AI and clients need login",async()=>{assert.equal((await req("/api/ai",{method:"POST",body:'{"kind":"scripts","prompt":"x"}'})).status,401);assert.equal((await req("/api/clients")).status,401);assert.equal(calls.ai.length,0)});
  await t("wrong password is refused",async()=>{const r=await req("/api/login",{method:"POST",body:'{"password":"nope"}'});assert.equal(r.status,401);assert.equal(cookie,"")});
  await t("forged cookie is refused",async()=>{const r=await req("/api/me",{headers:{cookie:"lcc_session=9999999999999.abc"}});assert.equal(r.json.loggedIn,false)});
  await t("login sets an HttpOnly cookie",async()=>{const r=await req("/api/login",{method:"POST",body:'{"password":"pw-test"}'});assert.equal(r.status,200);assert.match(r.headers.get("set-cookie"),/HttpOnly/);assert.equal((await req("/api/me")).json.loggedIn,true)});
  await t("AI call uses the scope rule as system prompt and the server key",async()=>{const r=await req("/api/ai",{method:"POST",body:'{"kind":"scripts","prompt":"write week 1"}'});
    assert.equal(r.status,200,r.text);assert.equal(r.json.text,"[]");const c=calls.ai.at(-1);assert.ok(c.headers["x-api-key"]==="sk-test"||c.headers.authorization==="Bearer sk-test",JSON.stringify(c.headers));assert.equal(c.body.model,"claude-opus-5-5");
    assert.match(c.body.system,/SCOPE \(fixed/);assert.equal(c.body.tools,undefined);assert.equal(c.body.messages[0].content,"write week 1")});
  await t("bad kind and huge prompt are refused",async()=>{assert.equal((await req("/api/ai",{method:"POST",body:'{"kind":"chat","prompt":"x"}'})).status,400);
    assert.equal((await req("/api/ai",{method:"POST",body:JSON.stringify({kind:"scripts",prompt:"x".repeat(60001)})})).status,413)});
  await t("refusal is reported",async()=>{const r=await req("/api/ai",{method:"POST",body:'{"kind":"shots","prompt":"FAIL_REFUSE"}'});assert.equal(r.status,422);assert.equal(r.json.code,"refused")});
  await t("daily limit stops AI calls",async()=>{assert.equal((await req("/api/ai",{method:"POST",body:'{"kind":"scripts","prompt":"x"}'})).status,200);const r=await req("/api/ai",{method:"POST",body:'{"kind":"scripts","prompt":"x"}'});assert.equal(r.status,429);assert.equal(r.json.code,"limit")});
  await t("clients: save, list, open, delete",async()=>{
    assert.equal((await req("/api/clients?id=buns-069",{method:"PUT",body:JSON.stringify({rec:{name:"BUNS 069",profile:{name:"BUNS 069"}}})})).status,200);
    assert.deepEqual((await req("/api/clients")).json.clients.map(c=>[c.id,c.name]),[["buns-069","BUNS 069"]]);
    assert.equal((await req("/api/clients?id=buns-069")).json.client.profile.name,"BUNS 069");
    assert.equal((await req("/api/clients?id=../x")).status,400);
    assert.equal((await req("/api/clients?id=buns-069",{method:"DELETE"})).status,200);assert.equal((await req("/api/clients?id=buns-069")).status,404)});
  await t("logout clears the session",async()=>{await req("/api/logout",{method:"POST"});assert.equal((await req("/api/me")).json.loggedIn,false)});
  srv.kill();
  /* Second run: same server, OpenRouter as the provider. */
  const O=await listen((rq,rs)=>{let raw="";rq.on("data",d=>raw+=d);rq.on("end",()=>{const b=JSON.parse(raw);calls.or=(calls.or||[]).concat([{body:b,headers:rq.headers,url:rq.url}]);
    rs.writeHead(rq.headers.authorization==="Bearer or-test"?200:401,{"content-type":"application/json"});
    rs.end(JSON.stringify(rq.headers.authorization!=="Bearer or-test"?{error:{code:401,message:"bad key"}}:{model:b.model,choices:[{message:{role:"assistant",content:"[]"},finish_reason:"stop"}],usage:{prompt_tokens:5,completion_tokens:1}}))})});
  const port2=port+100;const env2={...env,PORT:String(port2),OPENROUTER_API_KEY:"or-test",OPENROUTER_BASE_URL:"http://127.0.0.1:"+O.address().port+"/api/v1",AI_DAILY_LIMIT:"50"};
  const srv2=spawn(process.execPath,[path.join(__dirname,"..","server.js")],{env:env2,stdio:["ignore","pipe","inherit"]});
  await new Promise(r=>srv2.stdout.on("data",d=>{if(/running at/.test(d))r()}));
  const base2="http://127.0.0.1:"+port2;cookie="";
  const req2=async(p,o={})=>{const r=await fetch(base2+p,{...o,headers:{"content-type":"application/json",cookie,...(o.headers||{})}});const sc=r.headers.get("set-cookie");if(sc)cookie=sc.split(";")[0];return {status:r.status,json:await r.json().catch(()=>null)}};
  await t("OpenRouter is used when its key is set",async()=>{await req2("/api/login",{method:"POST",body:'{"password":"pw-test"}'});
    assert.equal((await req2("/api/me")).json.aiProvider,"openrouter");
    const r=await req2("/api/ai",{method:"POST",body:'{"kind":"scripts","prompt":"write week 1"}'});assert.equal(r.status,200,JSON.stringify(r.json));assert.equal(r.json.text,"[]");assert.equal(r.json.provider,"openrouter");
    const c=calls.or.at(-1);assert.equal(c.url,"/api/v1/chat/completions");assert.equal(c.headers.authorization,"Bearer or-test");assert.equal(c.body.model,"anthropic/claude-opus-5.5");
    assert.equal(c.body.messages[0].role,"system");assert.match(c.body.messages[0].content,/SCOPE \(fixed/);assert.equal(c.body.messages[1].content,"write week 1");assert.equal(c.body.tools,undefined)});
  srv2.kill();
  const srv3=spawn(process.execPath,[path.join(__dirname,"..","server.js")],{env:{...env2,PORT:String(port2+1),OPENROUTER_API_KEY:"wrong"},stdio:["ignore","pipe","inherit"]});
  await new Promise(r=>srv3.stdout.on("data",d=>{if(/running at/.test(d))r()}));
  await t("a wrong OpenRouter key gives a clear error",async()=>{const b3="http://127.0.0.1:"+(port2+1);
    const l=await fetch(b3+"/api/login",{method:"POST",headers:{"content-type":"application/json"},body:'{"password":"pw-test"}'});const ck=l.headers.get("set-cookie").split(";")[0];
    const r=await fetch(b3+"/api/ai",{method:"POST",headers:{"content-type":"application/json",cookie:ck},body:'{"kind":"scripts","prompt":"x"}'});const j=await r.json();
    assert.equal(r.status,502);assert.equal(j.code,"bad_key");assert.match(j.error,/OPENROUTER_API_KEY/)});
  srv3.kill();
  console.log(ok+" passed");A.close();R.close();O.close();
})();
