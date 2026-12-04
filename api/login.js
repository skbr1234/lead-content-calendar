const {send,fail,body}=require("../lib/http");const auth=require("../lib/auth");
/* Slows down password guessing: each failed try waits 1.5 seconds. */
module.exports=async(req,res)=>{
  if(req.method!=="POST")return fail(res,405,"Use POST");
  if(!auth.password())return fail(res,503,"The server has no password set. Add APP_PASSWORD in the hosting settings.","no_password");
  if(!auth.checkPassword(body(req).password)){await new Promise(r=>setTimeout(r,1500));return fail(res,401,"Wrong password.","wrong_password")}
  auth.login(req,res);send(res,200,{ok:true})};
