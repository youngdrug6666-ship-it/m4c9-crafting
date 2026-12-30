import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
const errors=[];
const allowedRoots=new Set(['src','tests','scripts','.github','public']);
const allowedFiles=new Set(['.gitignore','.gitattributes','README.md','index.html','package.json','package-lock.json','tsconfig.json','vite.config.ts','vitest.config.ts']);
function inspect(name,content){
 if(name.startsWith('public/')&&!['public/m4c9.svg','public/share.png'].includes(name))errors.push(name+': unexpected public asset');
 if(/\.(pdf|zip|private\.[^.]+)$/i.test(name)||/(^|\/)(backups|outputs|work|ocr)(\/|$)/i.test(name))errors.push(name+': private file');
 if(/(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}|-----BEGIN (?:RSA |OPENSSH |EC )?PRIVATE KEY-----)/.test(content))errors.push(name+': credential pattern');
 if(/C:[\\/]Users[\\/]msi/i.test(content))errors.push(name+': local personal path');
 if(/m4c9-session-backup/.test(content)&&/"campaigns"\s*:\s*\[\s*\{/.test(content))errors.push(name+': populated session');
}
function walk(dir,prefix=''){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const name=prefix+e.name;if(['node_modules','.git'].includes(e.name))continue;if(e.isSymbolicLink()){errors.push(name+': unexpected symlink');continue;}if(e.isDirectory()){if(!prefix&&!allowedRoots.has(e.name)&&e.name!=='dist')errors.push(name+': unexpected directory');walk(path.join(dir,e.name),name+'/');}else{if(!prefix&&!allowedFiles.has(e.name))errors.push(name+': unexpected root file');inspect(name,fs.readFileSync(path.join(dir,e.name),'utf8'));}}}
walk('.');
if(process.argv[2]) walk(path.resolve(process.argv[2]),'dist/');
if(fs.existsSync('.git')){
 const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:32*1024*1024});
 const commits=git('rev-list','--all').trim().split('\n').filter(Boolean);
 // Every path is checked. Read identical blobs once across the history.
 const paths=new Map();
 for(const commit of commits){
  for(const entry of git('ls-tree','-rz',commit).split('\0').filter(Boolean)){
   const tab=entry.indexOf('\t');
   const [,type,hash]=entry.slice(0,tab).split(' ');
   if(type!=='blob')throw Error('Unexpected tree entry '+entry);
   const file=entry.slice(tab+1);
   if(!paths.has(hash))paths.set(hash,new Map());
   paths.get(hash).set(file,commit.slice(0,8)+':'+file);
  }
 }
 const ids=[...paths.keys()];
 for(let i=0;i<ids.length;i+=64){
  const group=ids.slice(i,i+64);
  const data=execFileSync('git',['cat-file','--batch'],{input:group.join('\n')+'\n',maxBuffer:128*1024*1024});
  let offset=0;
  for(const id of group){
   const end=data.indexOf(10,offset);
   const [hash,type,size]=data.toString('ascii',offset,end).split(' ');
   if(hash!==id||type!=='blob'||!/^\d+$/.test(size))throw Error('Missing blob '+id);
   offset=end+1;
   const content=data.toString('utf8',offset,offset+Number(size));
   offset+=Number(size);
   if(data[offset++]!==10)throw Error('Invalid batch response');
   for(const name of paths.get(id).values())inspect(name,content);
  }
 }
 console.log('History checked:',commits.length,'commits');
}else console.log('No Git history yet');
if(errors.length){console.error(errors.join('\n'));process.exit(1);}console.log('Public source/build/history boundary passed');
