import {useRef,useState} from 'react';

export default function CopyLoot({text,label}:{text:string;label:string}){
 const [status,setStatus]=useState<'ready'|'copied'|'manual'>('ready');
 const field=useRef<HTMLTextAreaElement>(null);
 async function copy(){
  try{
   await navigator.clipboard.writeText(text);
   setStatus('copied');
  }catch{
   setStatus('manual');
   requestAnimationFrame(()=>{field.current?.focus();field.current?.select()});
  }
 }
 return <>
  <button type="button" className="quiet-button" onClick={copy}>{label}</button>
  {status==='copied'&&<small role="status">Добыча скопирована</small>}
  {status==='manual'&&<label className="roll-field" style={{flexBasis:'100%'}}>
   <span role="status">Автокопирование недоступно. Скопируйте выделенный текст вручную.</span>
   <textarea readOnly ref={field} rows={Math.min(8,text.split('\n').length+2)} value={text} onFocus={e=>e.target.select()}/>
  </label>}
 </>;
}
