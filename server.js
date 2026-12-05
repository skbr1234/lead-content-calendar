#!/usr/bin/env node
/* Runs the whole app on your PC, the same way Vercel runs it:
     npm install        (once)
     node server.js     then open http://localhost:3000
   Settings come from environment variables or a .env file next to this file (never commit .env):
     APP_PASSWORD=...   OPENROUTER_API_KEY=... (or ANTHROPIC_API_KEY=...)   (optional) UPSTASH_REDIS_REST_URL=... UPSTASH_REDIS_REST_TOKEN=...  PORT=3000 */
const http=require("http"),fs=require("fs"),path=require("path");
const ROOT=__dirname;
(function loadEnv(){const f=path.join(ROOT,".env");if(!fs.existsSync(f))return;
  fs.readFileSync(f,"utf8").split(/\r?\n/).forEach(l=>{const m=/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(l);if(m&&!(m[1] in process.env))process.env[m[1]]=m[2].replace(/^(['"])(.*)\1$/,"$2")})})();
const ROUTES={"/api/me":"me","/api/login":"login","/api/logout":"logout","/api/ai":"ai","/api/clients":"clients"};
const TYPES={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".json":"application/json; charset=utf-8",".css":"text/css; charset=utf-8",".png":"image/png",".svg":"image/svg+xml",".ico":"image/x-icon",".md":"text/plain; charset=utf-8"};
/* Only these are served as files. Server code, settings and client data are never served. */
const PUBLIC=/^\/(index\.html|lead-calendar\.html|planner-core\.js|days\/[A-Z]{2}\.js)$/;
const server=http.createServer(async(req,res)=>{
  const u=new URL(req.url,"http://localhost");const route=ROUTES[u.pathname];
  if(route){req.query=Object.fromEntries(u.searchParams);let raw="";
    req.on("data",d=>{raw+=d;if(raw.length>1e6)req.destroy()});
    req.on("end",async()=>{try{req.body=raw?JSON.parse(raw):{}}catch(e){req.body={}}
      try{await require("./api/"+route+".js")(req,res)}catch(e){console.error(e);if(!res.headersSent){res.statusCode=500;res.end('{"error":"Server error"}')}}});
    return}
  let p=decodeURIComponent(u.pathname);if(p==="/")p="/index.html";
  if(!PUBLIC.test(p)){res.statusCode=404;res.end("Not found");return}
  fs.readFile(path.join(ROOT,p),(err,data)=>{if(err){res.statusCode=404;res.end("Not found");return}
    res.setHeader("content-type",TYPES[path.extname(p)]||"application/octet-stream");res.end(data)});
});
const PORT=+process.env.PORT||3000;
server.listen(PORT,()=>{
  console.log("Lead Content Calendar running at http://localhost:"+PORT);
  if(!process.env.APP_PASSWORD)console.log("! APP_PASSWORD is not set: nobody can log in. Add it to .env");
  const ai=require("./lib/ai");
  console.log(ai.enabled()?"- AI: "+ai.provider()+", model "+ai.model():"! No AI key set (OPENROUTER_API_KEY or ANTHROPIC_API_KEY): AI script writing is off.");
  if(!(process.env.UPSTASH_REDIS_REST_URL||process.env.KV_REST_API_URL))console.log("- No database set: clients are saved in the browser only.");
});
