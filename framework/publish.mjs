import fs from 'node:fs/promises';
import path from 'node:path';
import {buildSite} from '../build.mjs';
import {validateProfile} from '../public/core.js';
const [input,out]=process.argv.slice(2);
if(!input||!out)throw Error('Usage: node framework/publish.mjs product.json new-output-folder');
const parsed=JSON.parse(await fs.readFile(input,'utf8')),catalog=Array.isArray(parsed)?parsed:[parsed];
if(!catalog.length)throw Error('At least one product required');
for(const p of catalog){const errors=validateProfile(p);if(errors.length)throw Error(errors.join('; '))}
const dest=path.resolve(out);try{await fs.access(dest);throw Error('Output exists; choose a new folder')}catch(e){if(e.code!=='ENOENT')throw e}
await buildSite({role:'passport',dir:dest,catalog,title:catalog.length===1?catalog[0].name+' | Product passport':'Product passports',demo:false,connectPeers:false});
console.log('Generated standalone product site: '+dest+' (no demonstration provider endpoints). Publish only records you are authorized to share.');
