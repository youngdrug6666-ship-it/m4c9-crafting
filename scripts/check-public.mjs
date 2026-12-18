import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
const errors=[];
const allowedRoots=new Set(['src','tests','scripts','.github']);
const allowedFiles=new Set(['.gitignore','.gitattributes','README.md','index.html','package.json','package-lock.json','tsconfig.json','vite.config.ts','vitest.config.ts']);
function inspect(name,content){
 if(/\.(pdf|zip|private\.[^.]+)$/i.test(name)||/(^|\/)(backups|outputs|work|ocr)(\/|$)/i.test(name))errors.push(name+': private file');
 if(/(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}|-----BEGIN (?:RSA |OPENSSH |EC )?PRIVATE KEY-----)/.test(content))errors.push(name+': credential pattern');
 if(/C:[\\/]Users[\\/]msi/i.test(content))errors.push(name+': local personal path');
 if(/m4c9-session-backup/.test(content)&&/"campaigns"\s*:\s*\[\s*\{/.test(content))errors.push(name+': populated session');
}
function walk(dir,prefix=''){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const name=prefix+e.name;if(['node_modules','.git'].includes(e.name))continue;if(e.isSymbolicLink()){errors.push(name+': unexpected symlink');continue;}if(e.isDirectory()){if(!prefix&&!allowedRoots.has(e.name)&&e.name!=='dist')errors.push(name+': unexpected directory');walk(path.join(dir,e.name),name+'/');}else{if(!prefix&&!allowedFiles.has(e.name))errors.push(name+': unexpected root file');inspect(name,fs.readFileSync(path.join(dir,e.name),'utf8'));}}}
walk('.');
if(process.argv[2]) walk(path.resolve(process.argv[2]),'dist/');
try{const commits=execFileSync('git',['rev-list','--all'],{encoding:'utf8'}).trim().split('\n').filter(Boolean);for(const commit of commits){const files=execFileSync('git',['ls-tree','-r','--name-only',commit],{encoding:'utf8'}).trim().split('\n').filter(Boolean);for(const file of files){inspect(commit.slice(0,8)+':'+file,execFileSync('git',['show',commit+':'+file],{encoding:'utf8',maxBuffer:8*1024*1024}));}}console.log('History checked:',commits.length,'commits');}catch(e){if(fs.existsSync('.git'))throw e;console.log('No Git history yet');}
if(errors.length){console.error(errors.join('\n'));process.exit(1);}console.log('Public source/build/history boundary passed');
