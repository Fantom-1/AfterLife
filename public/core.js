export function evaluate(need,candidate){
  if(!need||!candidate||typeof candidate.id!=='string')return {eligible:false,reason:'Missing need or candidate identity'};
  if(candidate.available!==true)return {eligible:false,reason:'Unavailable'};
  if(candidate.type!==need.type||candidate.part!==need.part||candidate.revision!==need.revision)return {eligible:false,reason:'Exact part or revision does not match'};
  if(candidate.condition!=='tested_working'||typeof candidate.evidence!=='string'||!candidate.evidence.trim())return {eligible:false,reason:'No documented working inspection'};
  if(!Number.isFinite(candidate.price)||candidate.price<0)return {eligible:false,reason:'Invalid price'};
  return {eligible:true,reason:'Exact part and revision match; documented inspection'};
}
export function selectRecovery(need,candidates,budget=Infinity){
  return candidates.map(c=>({...c,...evaluate(need,c)})).filter(c=>c.eligible&&c.price<=budget).sort((a,b)=>a.price-b.price||a.id.localeCompare(b.id));
}
export function allocate(requests,available){
  if(requests.length>8||available.length>20)throw Error('Demo optimizer limit exceeded');
  let best={matches:[],cost:0};
  function visit(i,used,matches,cost){
    if(matches.length+requests.length-i<best.matches.length)return;
    if(i===requests.length){if(matches.length>best.matches.length||(matches.length===best.matches.length&&cost<best.cost))best={matches:[...matches],cost};return;}
    for(const c of selectRecovery(requests[i].need,available,requests[i].budget??Infinity))if(!used.has(c.id)){
      used.add(c.id);matches.push({product:requests[i].id,part:c.id});visit(i+1,used,matches,cost+c.price);matches.pop();used.delete(c.id);
    }
    visit(i+1,used,matches,cost);
  }
  visit(0,new Set(),[],0);return best;
}
export function validateProfile(p){
  const errors=[];if(!p||typeof p!=='object'||Array.isArray(p))return ['Expected object'];
  const allowed=new Set(['id','name','category','model','revision','manufacturer','made','origin','summary','condition','materials','care','services','avatar','need','components','events']);
  for(const k of Object.keys(p))if(!allowed.has(k))errors.push('Unexpected public profile field: '+k);
  for(const k of ['id','name','category','model','revision','manufacturer','made','origin','summary','condition'])if(typeof p[k]!=='string'||!p[k].trim())errors.push('Required string: '+k);
  if(typeof p.id==='string'&&!/^[A-Za-z0-9_-]{1,80}$/.test(p.id))errors.push('ID must use 1–80 letters, digits, underscores or hyphens');
  for(const k of ['materials','care','services'])if(!Array.isArray(p[k])||p[k].some(x=>typeof x!=='string'))errors.push('Expected string array: '+k);
  if(!['core','bloom','halo'].includes(p.avatar))errors.push('Unknown avatar');
  if(p.need!==null)for(const k of ['type','part','revision'])if(typeof p.need?.[k]!=='string'||!p.need[k].trim())errors.push('Missing need.'+k);
  for(const [k,fields] of [['components',['name','state']],['events',['date','type','source']]])if(!Array.isArray(p[k])||p[k].some(x=>!x||fields.some(f=>typeof x[f]!=='string')))errors.push('Invalid '+k);
  for(const [obj,keys] of [[p.need,['type','part','revision']],...(Array.isArray(p.components)?p.components.map(x=>[x,['name','state']]):[]),...(Array.isArray(p.events)?p.events.map(x=>[x,['date','type','source']]):[])])if(obj&&typeof obj==='object')for(const k of Object.keys(obj))if(!keys.includes(k))errors.push('Unexpected nested field: '+k);
  return errors;
}
export function proposal(product,part,labor){
  if(!evaluate(product.need,part).eligible||!Number.isFinite(labor)||labor<0)throw Error('Unverified proposal');
  return {kind:'afterlife.recovery-proposal',product:product.id,donor:part.donor,part:part.id,partNumber:part.part,evidence:part.evidence,partPrice:part.price,labor,total:part.price+labor,currency:'INR',status:'proposal_only',demo:true};
}
