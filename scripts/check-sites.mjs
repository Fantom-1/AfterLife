import {roles,names,getOrigins,productionOrigins} from '../build.mjs';
import {AgentNetwork,validateNetwork} from '../public/runtime/kernel.js';
import {selectRecovery,proposal} from '../public/core.js';
import assert from 'node:assert/strict';
const origins=process.argv.includes('--local')?getOrigins():productionOrigins();
const records={};
async function read(role,path,publicFile=true){
 const response=await fetch(new URL(path,origins[role]),{headers:{Origin:origins.passport},signal:AbortSignal.timeout(12000)});
 assert.equal(response.status,200,role+' '+path);
 if(publicFile)assert.equal(response.headers.get('access-control-allow-origin'),'*',role+' CORS '+path);
 return path.endsWith('.json')?response.json():response.text();
}
async function check(role){
 const [page,config,m,inventory,bridge,runtime]=await Promise.all(['/', '/site-config.json','/agent-manifest.json','/public-records.json','/bridge/action-bridge.html','/runtime/index.js'].map(p=>read(role,p,p!=='/')));
 assert.match(page,/id="main"/);assert.equal(config.role,role);assert.deepEqual(config.peers,origins);
 assert.equal(m.networks[0].name,names[role]);assert.match(bridge,/script/);assert.match(runtime,/function boot/);
 const n=await read(role,m.networks[0].hocon);
 const result=validateNetwork(new AgentNetwork(n,names[role]));
 assert.deepEqual(result.errors,[]);
 if(role==='passport')assert.deepEqual(result.externals.sort(),roles.slice(1).map(r=>origins[r]+'/'+names[r]).sort());
 records[role]=inventory;console.log('PASS',role,origins[role]);
}
await Promise.all(roles.map(async role=>{
 for(let attempt=0;attempt<5;attempt++){
  try{await check(role);return}catch(error){if(attempt===4)throw error;await new Promise(r=>setTimeout(r,3000))}
 }
}));
const totals={'AF-N14-042':2400,'AF-F01-018':800,'AF-V07-061':800,'AF-L02-033':390,'AF-K03-012':520,'AF-T18-025':150};
assert.equal(records.passport.length,Object.keys(totals).length);
for(const p of records.passport){
 const spec=records.manufacturer.find(x=>x.id===p.id);
 assert.deepEqual(spec.need,p.need);
 const candidates=selectRecovery(p.need,records.donor);
 assert.equal(candidates.length,1);
 const quote=proposal(p,candidates[0],records.repair[p.need.type]);
 assert.equal(quote.total,totals[p.id]);
 console.log('PASS',p.id,quote.part,quote.total,quote.currency);
}
