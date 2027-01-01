import test from 'node:test';
import assert from 'node:assert/strict';
import {startGateway} from '../gateway/local.mjs';
import {defaultModel} from '../scripts/probe-nvidia.mjs';
import {localPort} from '../build.mjs';
test('local demo streams Lightning calls without exposing credentials',async t=>{
 let payload;
 const server=await startGateway(defaultModel,'test-only',async(url,init)=>{
  payload=JSON.parse(init.body);
  return new Response('data: [DONE]\\n\\n',{headers:{'content-type':'text/event-stream'}});
 },0);
 t.after(()=>server.close());
 const url='http://127.0.0.1:'+server.address().port+'/v1/chat/completions';
 const send=origin=>fetch(url,{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({model:defaultModel,messages:[{role:'user',content:'Test'}]})});
 assert.equal((await send('https://untrusted.example')).status,403);
 const response=await send('http://localhost:'+localPort);
 assert.equal(response.status,200);
 assert.equal(await response.text(),'data: [DONE]\\n\\n');
 assert.equal(payload.model,defaultModel);
 assert.equal(payload.stream,true);
});
