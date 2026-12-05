const {send}=require("../lib/http");const auth=require("../lib/auth");
module.exports=(req,res)=>{auth.logout(req,res);send(res,200,{ok:true})};
