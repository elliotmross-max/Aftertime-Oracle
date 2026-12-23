#!/usr/bin/env node
// Local-only reverse proxy. Browsers treat localhost as a secure context for audio capture.
import http from 'node:http';
import process from 'node:process';
const target=new URL(process.argv[2]||'http://move.local:7700');
if(target.protocol!=='http:'||target.username||target.password)throw Error('Use an HTTP Move address without credentials.');
const port=Number(process.env.AFTERTIME_PORT||17700);
const headers=req=>{
  const h={...req.headers,host:target.host};
  if(h.origin&&/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(h.origin))h.origin=target.origin;
  return h;
};
const server=http.createServer((req,res)=>{
  if(req.url==='/__aftertime/health'){
    res.writeHead(200,{'content-type':'application/json','cache-control':'no-store'});
    res.end(JSON.stringify({ok:true,target:target.host}));return;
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
