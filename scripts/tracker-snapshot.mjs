import {createServer} from 'node:http';
import {extname} from 'node:path';
// Run against a trusted local checkout with a clean, temporary Chromium profile.
assert(process.argv[2]&&process.argv[3],'Provide tracker checkout and output snapshot outside the repository');
const output=resolve(process.argv[3]);
assert(!output.toLowerCase().startsWith(resolve('.').toLowerCase()+sep),'Choose an external directory');
const server=createServer(async(req,res)=>{
 const path=new URL(req.url,'http://127.0.0.1').pathname;
 if(!/^\/m4c9-crafting\/(data\/[a-zA-Z0-9_.-]+|[a-zA-Z0-9_.-]*)$/.test(path)||path.includes('..')||req.method!=='GET'){res.writeHead(403).end();return}
 const file=path.slice('/m4c9-crafting/'.length)||'index.html';
 try{
 if(!/^(?:index[.]html|[a-zA-Z0-9_.-]+[.](?:js|css|json|txt)|data\/foundry-\d+[.]b64)$/.test(file))throw Error();const data=await readFile(join(process.argv[2],file));
 res.writeHead(200,{'Content-Type':({'.js':'text/javascript','.css':'text/css','.html':'text/html','.svg':'image/svg+xml','.json':'application/json'})[extname(file)]??'application/octet-stream','Content-Security-Policy':"connect-src 'self'; form-action 'none'; img-src 'self' data: blob:; script-src 'self' 'unsafe-inline';worker-src 'self';default-src 'self' 'unsafe-inline'"});res.end(data)
 }catch{res.writeHead(404).end()}
});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
import { spawn } from 'node:child_process';
import { readFile, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve, join, sep } from 'node:path';
import assert from 'node:assert/strict';
const executable=process.env.CHROME_PATH||'chrome';
const profile = await mkdtemp(join(tmpdir(),'m4c9-v3-qa-'));
const chrome = spawn(executable,['--headless=new','--disable-gpu','--disable-software-rasterizer','--disable-gpu-compositing','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:['ignore','ignore','pipe'],windowsHide:true});
chrome.stderr.on('data',d=>console.error(String(d).trim()));
try {
 const port = await new Promise((ok,fail)=>{
   const timer=setTimeout(()=>fail(Error('DevTools startup timed out')),10000);
   chrome.on('error',fail);
   chrome.stderr.on('data',d=>{const found=String(d).match(/ws:\/\/127\.0\.0\.1:(\d+)/);if(found){clearTimeout(timer);ok(found[1]);}});
 });
 const targets = await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
 const page=targets.find(t=>t.type==="page"); const socket=new WebSocket(page.webSocketDebuggerUrl); socket.addEventListener("close",e=>console.error("socket closed",e.code,e.reason));
 await new Promise(ok=>socket.addEventListener('open',ok,{once:true}));
 let id=0;
 const call=(method,params={})=>new Promise((ok,fail)=>{
  const n=++id;
  const listener=e=>{const r=JSON.parse(e.data);if(r.id!==n)return;socket.removeEventListener('message',listener);r.error?fail(Error(r.error.message)):ok(r.result);};
  socket.addEventListener('message',listener);socket.send(JSON.stringify({id:n,method,params}));
 });
 const runtimeErrors=[], failedAssets=[], posts=[];
 socket.addEventListener('message',event=>{const msg=JSON.parse(event.data);
  if(msg.method==='Runtime.exceptionThrown')runtimeErrors.push(msg.params.exceptionDetails.text);
  if(msg.method==='Runtime.consoleAPICalled'&&msg.params.type==='error')runtimeErrors.push(msg.params.args.map(x=>x.value??x.description).join(' '));
  if(msg.method==='Network.responseReceived'&&msg.params.response.status>=400&&['Script','Stylesheet','Document'].includes(msg.params.type))failedAssets.push({url:msg.params.response.url,status:msg.params.response.status});
  if(msg.method==='Network.requestWillBeSent'&&msg.params.request.method==='POST')posts.push(msg.params.request.url);
 });
 await call('Runtime.enable');await call('Network.enable');
 const run=async expression=>{const r=await call('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(r.result.description);return r.result.value;};
 const base='http://127.0.0.1:'+server.address().port+'/m4c9-crafting/';
 const wait=async expression=>{for(let i=0;i<240;i++){try{if(await run(expression))return;}catch{} await new Promise(r=>setTimeout(r,150));}throw Error(expression+" | "+await run("location.href + \": \" + document.body.innerText.slice(0,350)"));};
const settle=()=>run('document.fonts.ready.then(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true)))))');



await call('Page.navigate',{url:base});
await wait('window.fullMonstersMap?.size>3000&&document.querySelector("#addCustomMonsterBtn")?.disabled===false');await settle();
const out=await run(`({library:[...window.fullMonstersMap.keys()],rows:[...window.fullMonstersMap].map(([key,m])=>({key,name:m.name,uuid:m.uuid,cr:m.cr,type:m.type,size:m.size,base:m.baseName,source:m.source?.book,edition:m.source?.rules,pack:m._supplementPack})),custom:null})`);
console.log(out.library.length,new Set(out.library).size,out.rows.length,out.custom,out.rows.filter(r=>!r.uuid).length,runtimeErrors.slice(0,2));
assert.equal(posts.length,0);
await writeFile(output,JSON.stringify(out),{flag:'wx'});
socket.close();
}finally{chrome.kill();server.close()}

