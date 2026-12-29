import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import {roles,buildAll,productionOrigins} from './build.mjs';
const production=process.argv.includes('--production');
const role=process.env.AF_ROLE;
if(production&&!roles.includes(role))throw Error('AF_ROLE must be passport, manufacturer, donor or repair');
const port=Number(process.env.PORT||8080);
if(production&&(!Number.isInteger(port)||port<1||port>65535))throw Error('Invalid PORT');
await buildAll(production?{origins:productionOrigins()}:{});

const mimes={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.txt':'text/plain','.md':'text/plain','.svg':'image/svg+xml','.png':'image/png'};
for(const [i,role] of roles.entries()){
  if(production&&role!==process.env.AF_ROLE)continue;
  const listenPort=production?port:8787+i;
  const root=path.resolve('dist',role);
  http.createServer(async(req,res)=>{
    try{
      if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{'Allow':'GET, HEAD'});res.end();return}
      if(req.url==='/healthz'){res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify({ok:true,role}));return}
      const u=new URL(req.url,'http://localhost');const file=path.resolve(root,'.'+decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));
      if(!file.startsWith(root+path.sep))throw Error('Outside root');
      const bytes=await fs.readFile(file);res.writeHead(200,{'Content-Type':mimes[path.extname(file)]||'application/octet-stream','Access-Control-Allow-Origin':'*','X-Content-Type-Options':'nosniff'});res.end(req.method==='HEAD'?undefined:bytes);
    }catch{res.writeHead(404);res.end('Not found')}
  }).listen(listenPort,'0.0.0.0',()=>console.log(role+': http://localhost:'+listenPort));
}
