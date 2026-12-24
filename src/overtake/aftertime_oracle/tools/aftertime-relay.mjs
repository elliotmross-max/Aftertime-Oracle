#!/usr/bin/env node
// Local-only reverse proxy. Browsers treat localhost as a secure context for audio capture.
import http from 'node:http';
import process from 'node:process';
import {spawn} from 'node:child_process';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomBytes} from 'node:crypto';
const sshTarget=process.env.AFTERTIME_SSH_TARGET||'';
if(sshTarget&&!/^[a-zA-Z0-9_.-]+@[a-zA-Z0-9_.-]+$/.test(sshTarget))throw Error('Invalid AFTERTIME_SSH_TARGET.');
function run(command,args){
  return new Promise((resolve,reject)=>{
    const p=spawn(command,args,{stdio:'ignore'}),timer=setTimeout(()=>p.kill(),20000);
    p.on('error',e=>{clearTimeout(timer);reject(e);});
    p.on('close',code=>{clearTimeout(timer);code===0?resolve():reject(Error('SSH transfer failed.'));});
  });
}
async function sendSample(req,res){
  const origin=req.headers.origin,expected='http://'+req.headers.host;
  if(!sshTarget||req.method!=='POST'||origin!==expected||!/^localhost(:\d+)?$|^127\.0\.0\.1(:\d+)?$/.test(req.headers.host||'')||
     !String(req.headers['content-type']||'').startsWith('audio/wav')){res.writeHead(403);res.end('Sample transfer disabled or unauthorized');return;}
  let dir;
  try{
    const parts=[];let size=0;
    for await(const chunk of req){size+=chunk.length;if(size>8000000)throw Error('Sample too large');parts.push(chunk);}
    const b=Buffer.concat(parts);
    if(b.length<44||b.toString('ascii',0,4)!=='RIFF'||b.toString('ascii',8,12)!=='WAVE')throw Error('Invalid WAV');
    const name='field_'+randomBytes(8).toString('hex')+'.wav';
    dir=await mkdtemp(join(tmpdir(),'aftertime-sample-'));const path=join(dir,name);await writeFile(path,b);
    const remote='/data/UserData/schwung/aftertime-oracle-samples';
    await run('ssh',['-o','BatchMode=yes','-o','ConnectTimeout=8',sshTarget,'mkdir -p '+remote]);
    await run('scp',['-O','-o','BatchMode=yes','-o','ConnectTimeout=8',path,sshTarget+':'+remote+'/'+name]);
    res.writeHead(200,{'content-type':'application/json','cache-control':'no-store'});res.end(JSON.stringify({name}));
  }catch(e){if(!res.headersSent)res.writeHead(500);res.end(e.message||'Transfer failed');}
  finally{if(dir)await rm(dir,{recursive:true,force:true});}
}
const target=new URL(process.argv[2]||'http://move.local:7700');
if(target.protocol!=='http:'||target.username||target.password)throw Error('Use an HTTP Move address without credentials.');
const port=Number(process.env.AFTERTIME_PORT||17700);
const headers=req=>{
  const h={...req.headers,host:target.host};
  if(h.origin&&/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(h.origin))h.origin=target.origin;
  return h;
};
const server=http.createServer((req,res)=>{
  if(req.url==='/__aftertime/sample'){void sendSample(req,res);return;}
  if(req.url==='/__aftertime/health'){
    res.writeHead(200,{'content-type':'application/json','cache-control':'no-store'});
    res.end(JSON.stringify({ok:true,target:target.host,sampleTransfer:!!sshTarget}));return;
  }
  const upstream=http.request({hostname:target.hostname,port:target.port||80,path:req.url,method:req.method,headers:headers(req)},r=>{
    const h={...r.headers};
    if(typeof h.location==='string'&&h.location.startsWith(target.origin))h.location=h.location.slice(target.origin.length)||'/';
    res.writeHead(r.statusCode||502,h);r.pipe(res);
  });
  upstream.on('error',()=>{if(!res.headersSent)res.writeHead(502);res.end('Move unavailable');});req.pipe(upstream);
});
server.on('upgrade',(req,socket,head)=>{
  const upstream=http.request({hostname:target.hostname,port:target.port||80,path:req.url,method:req.method,headers:headers(req)});
  upstream.on('upgrade',(res,peer,peerHead)=>{
    let s='HTTP/1.1 '+res.statusCode+' '+res.statusMessage+'\r\n';
    for(let i=0;i<res.rawHeaders.length;i+=2)s+=res.rawHeaders[i]+': '+res.rawHeaders[i+1]+'\r\n';
    socket.write(s+'\r\n');if(head.length)peer.write(head);if(peerHead.length)socket.write(peerHead);
    socket.on('error',()=>peer.destroy());peer.on('error',()=>socket.destroy());socket.pipe(peer).pipe(socket);
  });
  upstream.on('error',()=>socket.destroy());upstream.on('response',()=>socket.destroy());upstream.end();
});
server.on('error',e=>{console.error(e.message);process.exitCode=1;});
server.listen(port,'127.0.0.1',()=>console.log('Open http://localhost:'+port+'/remote-ui  (Ctrl+C to stop)'));
