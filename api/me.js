/* Tells the page it runs on the server, whether the visitor is logged in, and what is switched on. No login needed. */
const {send}=require("../lib/http");const auth=require("../lib/auth");const ai=require("../lib/ai");const store=require("../lib/store");
module.exports=(req,res)=>send(res,200,{app:"lead-calendar",loggedIn:auth.loggedIn(req),passwordSet:!!auth.password(),ai:ai.enabled(),aiProvider:ai.enabled()?ai.provider():null,db:store.enabled()});
