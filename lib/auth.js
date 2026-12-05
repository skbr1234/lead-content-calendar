/* One shared password (APP_PASSWORD). Logging in sets a signed, HttpOnly cookie that lasts 30 days.
   Changing APP_PASSWORD (or SESSION_SECRET) logs everyone out. */
const crypto=require("crypto");
const COOKIE="lcc_session",DAYS=30;
function password(){return process.env.APP_PASSWORD||""}
function secret(){return process.env.SESSION_SECRET||crypto.createHash("sha256").update("lead-calendar:"+password()).digest("hex")}
function sign(v){return crypto.createHmac("sha256",secret()).update(v).digest("base64url")}
function same(a,b){const x=Buffer.from(String(a)),y=Buffer.from(String(b));return x.length===y.length&&crypto.timingSafeEqual(x,y)}
function checkPassword(p){return !!password()&&typeof p==="string"&&same(crypto.createHash("sha256").update(p).digest(),crypto.createHash("sha256").update(password()).digest())}
function makeToken(){const exp=String(Date.now()+DAYS*864e5);return exp+"."+sign(exp)}
function cookies(req){const out={};String(req.headers.cookie||"").split(/;\s*/).forEach(p=>{const i=p.indexOf("=");if(i>0)out[p.slice(0,i)]=decodeURIComponent(p.slice(i+1))});return out}
function isSecure(req){return req.headers["x-forwarded-proto"]==="https"||!!(req.socket&&req.socket.encrypted)}
function setCookie(req,res,value,maxAge){res.setHeader("set-cookie",COOKIE+"="+value+"; Path=/; HttpOnly; SameSite=Strict; Max-Age="+maxAge+(isSecure(req)?"; Secure":""))}
function login(req,res){setCookie(req,res,makeToken(),DAYS*86400)}
function logout(req,res){setCookie(req,res,"",0)}
function loggedIn(req){if(!password())return false;const t=cookies(req)[COOKIE];if(!t)return false;const [exp,sig]=t.split(".");
  return !!exp&&!!sig&&same(sig,sign(exp))&&+exp>Date.now()}
/* Use at the top of a protected route: returns true if the request may go on, otherwise answers it. */
function guard(req,res){const {fail}=require("./http");
  if(!password()){fail(res,503,"The server has no password set. Add APP_PASSWORD in the hosting settings.","no_password");return false}
  if(!loggedIn(req)){fail(res,401,"Please log in.","login");return false}
  return true}
module.exports={checkPassword,login,logout,loggedIn,guard,password};
