import test from 'node:test';
import assert from 'node:assert/strict';
import {makeGateway,Quota} from '../gateway/worker.mjs';
import {inferenceConfig} from '../build.mjs';
const ORIGIN='https://passport.example.com';
const MODEL='nvidia/test-tool-model';
function fixture(overrides={}){
 const store=new Map(), state={storage:{transaction:async fn=>fn({get:async k=>store.get(k),put:async(k,v)=>store.set(k,v)}),setAlarm:async()=>{},deleteAll:async()=>store.clear()}};
 const quota=new Quota(state);
 const env={ALLOWED_ORIGINS:ORIGIN,NVIDIA_API_KEY:'test-private-secret',NVIDIA_MODEL:MODEL,QUOTA_SALT:'test-salt',QUOTA:{idFromName:x=>x,get:()=>({fetch:(url,init)=>quota.fetch(new Request(url,init))})},CHAT_DAILY_LIMIT:'2',CHAT_CLIENT_LIMIT:'1',SPEECH_DAILY_LIMIT:'2',SPEECH_CLIENT_LIMIT:'1',ENABLE_TTS:'true',...overrides};
 return {env,store};
}
function request(path,body,options={}){
 return new Request('https://gateway.example.com'+path,{method:body===undefined?'GET':'POST',headers:{Origin:ORIGIN,'CF-Connecting-IP':'192.0.2.1','Content-Type':'application/json',...options.headers},...(body===undefined?{}:{body:JSON.stringify(body)})});
}
const chat={model:MODEL,messages:[{role:'user',content:'Who made you?'}],tools:[]};
test('publisher build uses guarded gateway, standalone uses BYOK only',()=>{
 const env={AF_GATEWAY_ORIGIN:'https://gateway.example.com',AF_NVIDIA_MODEL:MODEL,AF_ENABLE_TTS:'true'};
 const c=inferenceConfig(env);assert.equal(c.router.publisher_funded,true);assert.equal(c.model,MODEL);assert.equal(c.voiceGateway,'https://gateway.example.com/v1/audio/synthesize');
 assert.equal(inferenceConfig(env,false).router.publisher_funded,undefined);
 assert.throws(()=>inferenceConfig({...env,AF_GATEWAY_ORIGIN:'http://localhost:9999'}));
 assert.throws(()=>inferenceConfig({...env,AF_NVIDIA_MODEL:''}));
});
test('gateway blocks unknown origins and credentials, lists only configured model',async()=>{
 const {env}=fixture();const g=makeGateway(()=>{throw Error('unexpected upstream')});
 assert.equal((await g.fetch(request('/v1/models',undefined,{headers:{Origin:'https://evil.example'}}),env)).status,403);
 assert.equal((await g.fetch(request('/v1/chat/completions',chat,{headers:{Authorization:'Bearer visitor'}}),env)).status,400);
 const r=await g.fetch(request('/v1/models'),env);assert.deepEqual((await r.json()).data.map(m=>m.id),[MODEL]);
 assert.equal(r.headers.get('access-control-allow-origin'),ORIGIN);
});
test('gateway preserves tool calls, caps tokens, streams real response, and applies quota',async()=>{
 const {env,store}=fixture();let calls=0;
 const g=makeGateway(async(url,init)=>{calls++;assert.equal(url,'https://integrate.api.nvidia.com/v1/chat/completions');assert.equal(init.headers.Authorization,'Bearer test-private-secret');const body=JSON.parse(init.body);assert.equal(body.max_tokens,1024);assert.equal(body.stream,true);assert.equal(body.tools[0].function.name,'get_product');assert.equal(body.tool_choice,'auto');
 return new Response('data: {"model":"nvidia/test-tool-model","choices":[]}\n\ndata: [DONE]\n\n',{headers:{'Content-Type':'text/event-stream'}})});
 const data={...chat,tools:[{type:'function',function:{name:'get_product',parameters:{type:'object'}}}],max_tokens:999999};
 const a=await g.fetch(request('/v1/chat/completions',data),env);assert.equal(a.status,200);assert.match(await a.text(),/\[DONE\]/);assert.equal(a.headers.get('x-nsdeploy-llm-route'),'nvidia-live');
 assert.equal((await g.fetch(request('/v1/chat/completions',data),env)).status,429);
 assert.equal((await g.fetch(request('/v1/chat/completions',data,{headers:{'CF-Connecting-IP':'192.0.2.2'}}),env)).status,200);
 assert.equal((await g.fetch(request('/v1/chat/completions',data,{headers:{'CF-Connecting-IP':'192.0.2.3'}}),env)).status,429);
 assert.equal(calls,2);assert.ok([...store.keys()].every(k=>!k.includes('192.0.2.')));
});
test('Magpie voice optional, allowlisted, and separately quota-limited',async()=>{
 const {env}=fixture();let calls=0;const g=makeGateway(async(url,init)=>{calls++;assert.match(url,/\/audio\/synthesize$/);assert.equal(init.body.get('voice'),'Magpie-Multilingual.EN-US.Aria');assert.equal(init.body.get('text'),'Hello');return new Response('RIFF',{headers:{'Content-Type':'audio/wav'}})});
 const input={text:'Hello',voice:'Magpie-Multilingual.EN-US.Aria'};
 assert.equal((await g.fetch(request('/v1/audio/synthesize',input),{...env,ENABLE_TTS:'false'})).status,503);
 assert.equal((await g.fetch(request('/v1/audio/synthesize',{...input,voice:'invalid'}),env)).status,400);
 const r=await g.fetch(request('/v1/audio/synthesize',input),env);assert.equal(r.status,200);assert.equal(r.headers.get('content-type'),'audio/wav');
 assert.equal((await g.fetch(request('/v1/audio/synthesize',input),env)).status,429);assert.equal(calls,1);
});
test('provider failure sanitized and quota guard fails closed',async()=>{
 const g=makeGateway(async()=>new Response('test-private-secret',{status:401}));
 const {env}=fixture();const r=await g.fetch(request('/v1/chat/completions',chat),env);assert.equal(r.status,502);assert.ok(!(await r.text()).includes('test-private-secret'));
 assert.equal((await g.fetch(request('/v1/chat/completions',chat),{...env,QUOTA:null})).status,429);
});
