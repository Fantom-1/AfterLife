import {LlmClient} from '../public/runtime/llm.js';
import {products, inventory} from '../public/catalog.js';
import {selectRecovery} from '../public/core.js';
import assert from 'node:assert/strict';
export const defaultModel='nvidia/nemotron-3.5-lightning-30b-a3b';
export async function probe(model=process.env.AF_NVIDIA_MODEL||defaultModel){
const apiKey=process.env.NVIDIA_API_KEY;
if(!apiKey||!model){console.error('Set NVIDIA_API_KEY privately in the process environment. No request made.'); return false}
const client=new LlmClient({apiKey,baseUrl:'https://integrate.api.nvidia.com/v1',publisherFunded:false,mock:false});
const tools=[{type:'function',function:{name:'lookup_screen',description:'Returns the only inspected and compatible recovered screen for a product ID.',parameters:{type:'object',properties:{id:{type:'string'}},required:['id'],additionalProperties:false}}}];
const messages=[{role:'user',content:'Use lookup_screen for AF-N14-042. Then reply with only the candidate ID and the part price in INR, using the result.'}];
const start=Date.now();
try{
 const turn=await client.chat({model,messages,tools,signal:AbortSignal.timeout(45000)});
 assert.equal(turn.toolCalls.length,1);const call=turn.toolCalls[0];assert.equal(call.function.name,'lookup_screen');assert.equal(JSON.parse(call.function.arguments).id,products[0].id);
 const part=selectRecovery(products[0].need,inventory)[0];
 messages.push({role:'assistant',content:turn.content||null,tool_calls:turn.toolCalls},{role:'tool',tool_call_id:call.id,content:JSON.stringify({id:part.id,price:part.price,currency:'INR'})});
 const answer=await client.chat({model,messages,signal:AbortSignal.timeout(45000)});
 assert.ok(answer.content.includes(part.id)&&answer.content.replaceAll(',','').includes(String(part.price)));
 console.log('PASS',model,'streaming + tool call + grounded answer',Date.now()-start,'ms');
}catch(error){console.error('FAIL',model,error.name,'Check the model ID, entitlement, quota and tool-call support. Provider details suppressed to protect the key.');return false}
return true
}
import {pathToFileURL} from 'node:url';
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href&&!await probe())process.exitCode=1;
