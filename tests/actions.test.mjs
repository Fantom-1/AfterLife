import test from 'node:test';
import assert from 'node:assert/strict';
import {checkSchema,validateData} from '../public/runtime/actions.js';
import {products,inventory} from '../public/catalog.js';

test('all product and provider actions use supported runtime schemas',async t=>{
 for(const role of ['passport','manufacturer','donor','repair']){
  const definitions=[];
  const mock=t.mock.method(globalThis,'fetch',async()=>Response.json({role}));
  const mod=await import('../public/site-actions.js?role='+role);
  mock.mock.restore();
  mod.registerActions({register:a=>{checkSchema(a.inputSchema);definitions.push(a)}});
  assert.ok(definitions.length);
  if(role==='passport'){
   const action=definitions.find(a=>a.name==='verify_candidate');
   const {evidence,...candidate}=inventory[1];
   const input={id:products[0].id,candidate};
   validateData(action.inputSchema,input);
   assert.equal(action.execute(input).eligible,false);
   candidate.evidence=evidence;
   assert.equal(action.execute(input).eligible,true);
  }
 }
});
