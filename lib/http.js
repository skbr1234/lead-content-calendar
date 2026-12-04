/* Small helpers shared by the API routes. Each route is a plain (req, res) handler: Vercel runs them as
   serverless functions, and server.js runs the same files on your PC. */
function send(res,status,obj){res.statusCode=status;res.setHeader("content-type","application/json; charset=utf-8");res.setHeader("cache-control","no-store");res.end(JSON.stringify(obj))}
function fail(res,status,message,code){send(res,status,{error:message,code:code||undefined})}
/* Vercel already parses JSON bodies into req.body; server.js does the same. Accept a string too. */
function body(req){const b=req.body;if(b==null||b==="")return {};if(typeof b==="string"){try{return JSON.parse(b)}catch(e){return {}}}return b}
function query(req){if(req.query)return req.query;const u=new URL(req.url,"http://x");return Object.fromEntries(u.searchParams)}
module.exports={send,fail,body,query};
