import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {execFileSync,spawn} from 'node:child_process';
import {products,inventory,rates} from '../public/catalog.js';
import {evaluate,selectRecovery,allocate,validateProfile,proposal} from '../public/core.js';
import {AgentNetwork,validateNetwork} from '../public/runtime/kernel.js';
import {RemoteRegistry,fetchManifest,fetchText,resolveUrl} from '../public/runtime/remote.js';
import {roles,names,getOrigins,buildAll,productionOrigins} from '../build.mjs';

test('exact revision and inspected part only',()=>{
 const p=products[0];assert.equal(evaluate(p.need,inventory[0]).eligible,false);
 assert.equal(evaluate(p.need,inventory[2]).eligible,false);
 assert.equal(evaluate(p.need,{...inventory[1],available:false}).eligible,false);
 assert.equal(evaluate(p.need,{...inventory[1],price:-1}).eligible,false);
 assert.equal(evaluate(p.need,{...inventory[1],evidence:'  '}).eligible,false);
 assert.deepEqual(selectRecovery(p.need,inventory).map(c=>c.id),['D-002']);
 assert.equal(selectRecovery(p.need,inventory,1000).length,0);
});
test('furniture recovery and proposal math',()=>{
 const p=products[1],c=selectRecovery(p.need,inventory)[0];assert.equal(c.id,'D-004');
 const r=proposal(p,c,rates[p.need.type]);assert.equal(r.total,800);assert.equal(r.status,'proposal_only');
 assert.throws(()=>proposal(products[0],inventory[0],750));assert.throws(()=>proposal(p,c,-10));
});
test('allocation maximizes repaired products without double allocation',()=>{
 const p=products[0],q=products[1];
 const r=allocate([{id:'A',need:p.need},{id:'B',need:p.need},{id:'C',need:q.need}],inventory);
 assert.equal(r.matches.length,2);assert.equal(new Set(r.matches.map(x=>x.part)).size,2);assert.equal(r.cost,2130);
 assert.throws(()=>allocate(Array(9).fill({}),inventory));
});
test('publisher validates public schema and rejects unknown fields',async()=>{
 for(const p of products)assert.deepEqual(validateProfile(p),[]);
 const sample=JSON.parse(await fs.readFile('framework/sample-product.json'));assert.deepEqual(validateProfile(sample),[]);
 assert.ok(validateProfile({...sample,id:'../bad'}).length);assert.ok(validateProfile({...sample,ownerEmail:'not public'}).length);
 assert.ok(validateProfile({...sample,events:[{date:'2026',type:'repair',source:'record',private:'x'}]}).length);
});
test('standalone publisher has no demo peers or inventory',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'afterlife-'));const out=path.join(dir,'site');
 try{
  execFileSync(process.execPath,['framework/publish.mjs','framework/sample-product.json',out]);
  const manifest=JSON.parse(await fs.readFile(path.join(out,'agent-manifest.json')));
  const config=JSON.parse(await fs.readFile(path.join(out,'site-config.json')));
  const records=JSON.parse(await fs.readFile(path.join(out,'public-records.json')));
  assert.equal(config.demo,false);assert.deepEqual(config.peers,{});assert.deepEqual(manifest.allowed_peers,[]);
  assert.equal(records[0].category,'Textiles');assert.equal(records.length,1);
  assert.throws(()=>execFileSync(process.execPath,['framework/publish.mjs','framework/sample-product.json',out],{stdio:'pipe'}));
 }finally{await fs.rm(dir,{recursive:true,force:true})}
});
test('four agent networks validate and peer addresses resolve',async()=>{
 await buildAll();for(const role of roles){
  const manifest=JSON.parse(await fs.readFile('dist/'+role+'/agent-manifest.json'));
  const network=JSON.parse(await fs.readFile('dist/'+role+'/'+names[role]+'.network.json'));
  const parsed=new AgentNetwork(network,names[role]),v=validateNetwork(parsed);
  assert.deepEqual(v.errors,[]);assert.deepEqual(v.warnings,[]);assert.equal(v.externals.length,role==='passport'?3:0);
  for(const ref of v.externals){const peer=RemoteRegistry.peerOf(ref,getOrigins().passport);assert.ok(roles.some(r=>getOrigins()[r]===peer.folder&&names[r]===peer.name));}
  assert.equal(manifest.networks[0].name,names[role]);
 }
});
test('HTTP integration across four independent local origins',async()=>{
 const server=spawn(process.execPath,['server.mjs'],{stdio:'pipe'});let output='';server.stdout.on('data',d=>output+=d);server.stderr.on('data',d=>output+=d);
 try{
  const origins=getOrigins();let ready=false;
  for(let i=0;i<70;i++){if(output.includes('repair: '+origins.repair)){ready=true;break}await new Promise(r=>setTimeout(r,100))}
  assert.ok(ready,output);
  for(const role of roles){
   const {manifest,base}=await fetchManifest(origins[role]);assert.equal(manifest.networks[0].name,names[role]);
   const net=JSON.parse(await fetchText(resolveUrl(base,manifest.networks[0].hocon)));
   assert.deepEqual(validateNetwork(new AgentNetwork(net,names[role])).errors,[]);
   const r=await fetch(origins[role]+'/public-records.json');assert.equal(r.status,200);assert.equal(r.headers.get('access-control-allow-origin'),'*');
  }
  const records=async role=>(await fetch(origins[role]+'/public-records.json')).json();
  const spec=(await records('manufacturer')).find(p=>p.id===products[0].id);
  const part=selectRecovery(spec.need,await records('donor'))[0];
  assert.equal(proposal(products[0],part,(await records('repair')).display).total,2400);
 }finally{server.kill()}
});

test('production configurations require unique public HTTPS origins',()=>{
 const env=Object.fromEntries(roles.map(r=>['AF_'+r.toUpperCase()+'_ORIGIN','https://'+r+'.example.com']));
 assert.equal(productionOrigins(env).passport,'https://passport.example.com');
 assert.throws(()=>productionOrigins({}),/Missing required deployment variable/);
 assert.throws(()=>productionOrigins({...env,AF_DONOR_ORIGIN:env.AF_REPAIR_ORIGIN}),/distinct origin/);
 assert.throws(()=>productionOrigins({...env,AF_DONOR_ORIGIN:'http://localhost:8789'}),/public HTTPS/);
 assert.throws(()=>productionOrigins({...env,AF_DONOR_ORIGIN:'https://example.com/path'}),/public HTTPS/);
});

test('six demonstration objects have unique, inspected matches and itemised estimates',()=>{
 const expected=[2400,800,800,390,520,150];
 assert.equal(products.length,expected.length);
 for(const [i,p] of products.entries()){
  const parts=selectRecovery(p.need,inventory);
  assert.equal(parts.length,1);
  assert.equal(proposal(p,parts[0],rates[p.need.type]).total,expected[i]);
 }
});
