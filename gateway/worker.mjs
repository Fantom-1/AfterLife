const CHAT='https://integrate.api.nvidia.com/v1/chat/completions';
const TTS='https://877104f7-e885-42b9-8de8-f6e4c6303969.invocation.api.nvcf.nvidia.com/v1/audio/synthesize';
const VOICES=new Set(['Magpie-Multilingual.EN-US.Aria','Magpie-Multilingual.EN-US.Mia']);
const num=(v,def,max)=>{const n=Number(v??def);return Number.isInteger(n)&&n>=0?Math.min(n,max):0};
const reply=(status,message,headers={})=>new Response(message,{status,headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store',...headers}});
const cors=origin=>({'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type','Access-Control-Expose-Headers':'Retry-After, X-Nsdeploy-LLM-Route','Vary':'Origin'});
const json=(obj,headers)=>new Response(JSON.stringify(obj),{headers:{'Content-Type':'application/json','Cache-Control':'no-store',...headers}});
async function readJson(req,max=120000){
 const reader=req.body?.getReader();if(!reader)throw Error('Missing body');
 let size=0,parts=[];while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>max){await reader.cancel();throw Error('Request too large')}parts.push(value)}
 const out=new Uint8Array(size);let offset=0;for(const p of parts){out.set(p,offset);offset+=p.length}
 return JSON.parse(new TextDecoder().decode(out));
}
export class Quota {
 constructor(state){this.state=state}
 async fetch(req){
  const {kind,client,globalLimit,clientLimit}=await req.json();
  const permitted=await this.state.storage.transaction(async txn=>{
   const g='global:'+kind,c='client:'+kind+':'+client;
   const total=(await txn.get(g))||0,own=(await txn.get(c))||0;
   if(total>=globalLimit||own>=clientLimit)return false;
   await txn.put(g,total+1);await txn.put(c,own+1);return true;
  });
  if(permitted)await this.state.storage.setAlarm(Date.now()+2*86400000);
  return new Response(null,{status:permitted?204:429});
 }
 async alarm(){await this.state.storage.deleteAll()}
}
async function reserve(req,env,kind){
 if(!env.QUOTA||!env.QUOTA_SALT)return false;
 const day=new Date().toISOString().slice(0,10);
 const ip=req.headers.get('CF-Connecting-IP')||'unknown';
 const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(env.QUOTA_SALT+'|'+day+'|'+ip));
 const client=Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('');
 const globalLimit=kind==='chat'?num(env.CHAT_DAILY_LIMIT,80,500):num(env.SPEECH_DAILY_LIMIT,25,200);
 const clientLimit=kind==='chat'?num(env.CHAT_CLIENT_LIMIT,30,100):num(env.SPEECH_CLIENT_LIMIT,10,40);
 if(!globalLimit||!clientLimit)return false;
 const stub=env.QUOTA.get(env.QUOTA.idFromName(day));
 const res=await stub.fetch('https://quota.internal/reserve',{method:'POST',body:JSON.stringify({kind,client,globalLimit,clientLimit})});
 return res.status===204;
}
export function makeGateway(upstream=(url,init)=>globalThis.fetch(url,init)){
 return {async fetch(req,env){
  const origin=req.headers.get('Origin')||'';
  const allowed=(env.ALLOWED_ORIGINS||'').split(',').map(x=>x.trim()).filter(Boolean);
  if(!allowed.includes(origin))return reply(403,'Origin not allowed.');
  const headers=cors(origin),fail=(status,msg,extra={})=>reply(status,msg,{...headers,...extra});
  const path=new URL(req.url).pathname;
  if(!['/v1/models','/v1/chat/completions','/v1/audio/synthesize','/healthz'].includes(path))return fail(404,'Not found');
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
  if(!env.NVIDIA_API_KEY||!env.NVIDIA_MODEL)return fail(503,'Demo gateway is not configured. Try guided preview.');
  if(req.headers.has('Authorization'))return fail(400,'This publisher-funded gateway does not accept visitor credentials.');
  if(path==='/healthz'&&req.method==='GET')return json({ok:true,speech:env.ENABLE_TTS==='true'},headers);
  if(path==='/v1/models'&&req.method==='GET')return json({object:'list',data:[{id:env.NVIDIA_MODEL,object:'model'}]},headers);
  if(req.method!=='POST'||path==='/v1/models'||path==='/healthz')return fail(405,'Method not allowed.');
  const speech=path==='/v1/audio/synthesize';
  if(speech&&env.ENABLE_TTS!=='true')return fail(503,'Cloud voice is not enabled. Use device voice.');
  let body;try{body=await readJson(req,speech?4000:120000)}catch{return fail(400,'Invalid or oversized request.')}
  if(!body||typeof body!=='object'||Array.isArray(body))return fail(400,'Invalid request.');
  let url,init;
  if(speech){
   if(typeof body.text!=='string'||!body.text.trim()||body.text.length>500||!VOICES.has(body.voice))return fail(400,'Invalid voice or text (500 character limit).');
   const form=new FormData();form.set('text',body.text.trim());form.set('voice',body.voice);form.set('language','en-US');form.set('encoding','LINEAR_PCM');form.set('sample_rate_hz','44100');
   url=TTS;init={method:'POST',headers:{Authorization:'Bearer '+env.NVIDIA_API_KEY},body:form};
  }else{
   if(body.model!==env.NVIDIA_MODEL||!Array.isArray(body.messages)||!body.messages.length||body.messages.length>64||body.tools!==undefined&&(!Array.isArray(body.tools)||body.tools.length>24))return fail(400,'Invalid model or conversation shape.');
   const payload={model:env.NVIDIA_MODEL,messages:body.messages,stream:true,max_tokens:num(env.MAX_TOKENS,1024,2048)||1024};
   if(body.tools?.length){payload.tools=body.tools;payload.tool_choice='auto';}
   url=CHAT;init={method:'POST',headers:{Authorization:'Bearer '+env.NVIDIA_API_KEY,'Content-Type':'application/json'},body:JSON.stringify(payload)};
  }
  try{if(!await reserve(req,env,speech?'speech':'chat'))return fail(429,'Demo quota exhausted. Use guided preview or device voice.',{'Retry-After':'3600'});}catch{return fail(503,'Quota guard unavailable. Use guided preview.')}
  try{
   const res=await upstream(url,{...init,redirect:'manual',signal:AbortSignal.timeout?.(60000)});
   if(!res.ok)return fail(res.status===429?429:502,'NVIDIA endpoint unavailable or not entitled. Use the fallback mode.');
   const type=res.headers.get('Content-Type')||'';
   if(!speech&&!type.includes('text/event-stream'))return fail(502,'Model did not return the expected streaming response.');
   if(speech&&!/^(audio\/|application\/octet-stream)/i.test(type))return fail(502,'Voice service did not return audio.');
   return new Response(res.body,{headers:{...headers,'Cache-Control':'no-store','Content-Type':speech?'audio/wav':'text/event-stream','X-Nsdeploy-LLM-Route':'nvidia-live'}});
  }catch(err){const reason=/redirect/i.test(err.message)?'redirect':/connect/i.test(err.message)?'connection':/internal/i.test(err.message)?'internal':/illegal invocation/i.test(err.message)?'context':/timeout/i.test(err.name)?'timeout':/network/i.test(err.message)?'network':'transport';return fail(502,'NVIDIA request failed ('+reason+'). Use the fallback mode.')}
 }};
}
export default makeGateway();
