/* Saved clients. Logged-in users only.
   GET              -> {clients:[{id,name,updatedAt}]}
   GET ?id=X        -> {client}
   PUT ?id=X {rec}  -> {ok}
   DELETE ?id=X     -> {ok} */
const {send,fail,body,query}=require("../lib/http");const auth=require("../lib/auth");const store=require("../lib/store");
const MAX_BYTES=400000;
function okId(id){return typeof id==="string"&&/^[a-z0-9][a-z0-9-]{0,79}$/.test(id)}
module.exports=async(req,res)=>{
  if(!auth.guard(req,res))return;
  if(!store.enabled())return fail(res,503,"No database is connected, so clients are kept in this browser only.","no_db");
  const id=query(req).id;
  try{
    if(req.method==="GET"){
      if(id==null)return send(res,200,{clients:(await store.listClients()).map(c=>({id:c.id,name:c.name||"",updatedAt:c.updatedAt||null}))});
      if(!okId(id))return fail(res,400,"Bad client id");
      const c=await store.getClient(id);return c?send(res,200,{client:c}):fail(res,404,"Client not found")}
    if(!okId(id))return fail(res,400,"Bad client id");
    if(req.method==="PUT"){const rec=body(req).rec;
      if(!rec||typeof rec!=="object"||Array.isArray(rec))return fail(res,400,"Missing client record");
      if(JSON.stringify(rec).length>MAX_BYTES)return fail(res,413,"This client is too big to save.");
      await store.putClient(id,{...rec,updatedAt:new Date().toISOString()});return send(res,200,{ok:true})}
    if(req.method==="DELETE"){await store.deleteClient(id);return send(res,200,{ok:true})}
    fail(res,405,"Method not allowed")}
  catch(e){console.error("clients error",e.message);fail(res,502,e.message)}};
