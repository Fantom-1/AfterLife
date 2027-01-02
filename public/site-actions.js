import {products,inventory,rates,getProduct} from './catalog.js';
import {evaluate} from './core.js';
const cfg=await fetch(new URL('./site-config.json',import.meta.url)).then(r=>{if(!r.ok)throw Error('Site config unavailable');return r.json()});
const schema=(properties={},required=[])=>({type:'object',properties,required,additionalProperties:false});
const str=description=>({type:'string',description});
const selected=()=>new URLSearchParams(location.search).get('product')||localStorage.getItem('afterlife-product')||products[0]?.id;
function definitions(){
  const common={effect:'read'};
  if(cfg.role==='passport')return [
    {...common,name:'get_product',description:'Read product identity, origin, materials, care, components, service options and timeline. Use exact ID when supplied; default to selected product.',inputSchema:schema({id:str('Product ID, optional')}),execute:({id}={})=>getProduct(id||selected())||{ok:false,reason:'Unknown product'}},
    {...common,name:'list_products',description:'List public products and identifiers',inputSchema:schema(),execute:()=>products.map(({id,name,category})=>({id,name,category}))},
    {...common,name:'verify_candidate',description:'Check an exact candidate against the product need; do not equate data match with physical safety.',inputSchema:schema({id:str('Exact product ID'),candidate:{type:'object',properties:{id:str('Part ID'),donor:str('Donor product ID'),type:str('Type'),part:str('Part number'),revision:str('Revision'),condition:str('Inspection condition'),evidence:str('Inspection record ID. Omit if unknown.'),available:{type:'boolean'},price:{type:'number'}},required:['id','type','part','revision','condition','available','price'],additionalProperties:false}},['id','candidate']),execute:({id,candidate})=>{const p=getProduct(id);return p?evaluate(p.need,candidate):{eligible:false,reason:'Unknown product'}}}
  ];
  if(cfg.role==='manufacturer')return [{...common,name:'get_specification',description:'Return authoritative demo model, exact required part identity and care for an exact product ID.',inputSchema:schema({id:str('Exact product ID')},['id']),execute:({id})=>{const p=getProduct(id);return p?{id:p.id,model:p.model,revision:p.revision,manufacturer:p.manufacturer,materials:p.materials,required:p.need,source:'NovaWorks demo specification'}:{ok:false,reason:'Unknown product'}}}];
  if(cfg.role==='donor')return [{...common,name:'find_parts',description:'Find all donor components of the requested type, including incompatible and uninspected options.',inputSchema:schema({type:str('Required component type')},['type']),execute:({type})=>inventory.filter(c=>c.type.toLowerCase()===type.toLowerCase())}];
  return [{...common,name:'quote_service',description:'Non-binding fictional labor estimate; not a booking.',inputSchema:schema({type:str('Component type'),partPrice:{type:'number',minimum:0}},['type','partPrice']),execute:({type,partPrice})=>rates[type]===undefined?{ok:false,reason:'Service unavailable'}:{labor:rates[type],partPrice,total:rates[type]+partPrice,currency:'INR',binding:false,source:'SecondLife demo repair centre'}}];
}
export function registerActions(actions){for(const a of definitions())actions.register(a)}
export function registerBridgeActions(actions){for(const a of definitions())actions.register({...a,availability:'bridge',callerOrigins:['*']})}
