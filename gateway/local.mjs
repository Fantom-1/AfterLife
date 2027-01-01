import {localPort} from '../build.mjs';
import http from 'node:http';
import {Readable} from 'node:stream';
import {makeGateway} from './worker.mjs';

export async function startGateway(model,key,upstream=fetch,port=8791){
 const gateway=makeGateway(upstream);
 let remaining=30;
 const env={
  NVIDIA_MODEL:model,NVIDIA_API_KEY:key,ENABLE_TTS:'false',
  ALLOWED_ORIGINS:[0,1,2,3].map(i=>'http://localhost:'+(localPort+i)).join(','),
  QUOTA_SALT:crypto.randomUUID(),
  QUOTA:{idFromName:x=>x,get:()=>({fetch:async()=>new Response(null,{status:remaining-->0?204:429})})}
 };
 const server=http.createServer(async(req,res)=>{
  try{
   const request=new Request('http://localhost'+req.url,{method:req.method,headers:req.headers,
    ...(req.method==='POST'?{body:Readable.toWeb(req),duplex:'half'}:{})});
   const response=await gateway.fetch(request,env);
   res.writeHead(response.status,Object.fromEntries(response.headers));
   if(!response.body)return res.end();
   const stream=Readable.fromWeb(response.body);
   res.on('close',()=>stream.destroy());
   stream.on('error',()=>res.destroy()).pipe(res);
  }catch{res.writeHead(400);res.end()}
 });
 await new Promise((resolve,reject)=>server.once('error',reject).listen(port,'127.0.0.1',resolve));
 return server;
}
