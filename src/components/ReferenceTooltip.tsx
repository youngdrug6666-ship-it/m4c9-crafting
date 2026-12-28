import {useEffect,useId,useLayoutEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {Info} from 'lucide-react';

/** Fixed positioning keeps reference help outside clipped tables and narrow cards. */
export default function ReferenceTooltip({label,children,card=false,titleButton=false,linkAnchor,onActivate}:{onActivate?:()=>void;label:string;children:string|(()=>string);card?:boolean;titleButton?:boolean;linkAnchor?:HTMLAnchorElement}){
 const id=useId(),anchor=useRef<HTMLButtonElement>(null),tip=useRef<HTMLSpanElement>(null);
 const [open,setOpen]=useState(!!linkAnchor),[position,setPosition]=useState({left:8,top:8});
 useLayoutEffect(()=>{
  if(!card)return;
  const box=anchor.current?.parentElement,link=box?.querySelector('a');
  if(!box||!link)return;
  let delay:number|undefined;
  const show=()=>{window.clearTimeout(delay);setOpen(true);};
  const hide=()=>{window.clearTimeout(delay);setOpen(false);};
  const enter=(e:PointerEvent)=>{if(e.pointerType==='mouse')delay=window.setTimeout(show,200);};
  const leave=()=>{window.clearTimeout(delay);if(!box.contains(document.activeElement))hide();};
  box.addEventListener('pointerenter',enter);box.addEventListener('pointerleave',leave);
  link.addEventListener('focus',show);link.addEventListener('blur',hide);
  return()=>{window.clearTimeout(delay);box.removeEventListener('pointerenter',enter);box.removeEventListener('pointerleave',leave);link.removeEventListener('focus',show);link.removeEventListener('blur',hide);};
 },[card]);
 useLayoutEffect(()=>{
  if(!(card||linkAnchor)||!open)return;
  const link=linkAnchor??anchor.current?.parentElement?.querySelector('a');
  if(!link)return;
  const previous=link.getAttribute('aria-describedby');
  link.setAttribute('aria-describedby',previous?previous+' '+id:id);
  return()=>{if(previous)link.setAttribute('aria-describedby',previous);else link.removeAttribute('aria-describedby');};
 },[card,open,id,linkAnchor]);
 useLayoutEffect(()=>{
  if(!open)return;
  const place=()=>{
   const a=(linkAnchor??anchor.current)?.getBoundingClientRect(),t=tip.current?.getBoundingClientRect();if(!a||!t)return;
   const {clientWidth,clientHeight}=document.documentElement;
   // A pinned hint must not cover an unrelated section after the trigger scrolls away.
   if(a.bottom<=0||a.top>=clientHeight||a.right<=0||a.left>=clientWidth){setOpen(false);return;}
   const box=card?anchor.current?.parentElement?.getBoundingClientRect():undefined;
   if(box){
    const x=box.right+8+t.width<=clientWidth-8?box.right+8:box.left-t.width-8>=8?box.left-t.width-8:undefined;
    const y=box.bottom+8+t.height<=clientHeight-8?box.bottom+8:box.top-t.height-8>=8?box.top-t.height-8:undefined;
    if(x!==undefined||y!==undefined){
     setPosition({left:x??Math.max(8,Math.min(box.left,clientWidth-t.width-8)),top:x!==undefined?Math.max(8,Math.min(box.top,clientHeight-t.height-8)):y!});
     return;
    }
   }
   const left=Math.max(8,Math.min(a.left,clientWidth-t.width-8));
   const top=Math.max(8,Math.min(clientHeight-t.height-8,a.bottom+8+t.height<=clientHeight-8?a.bottom+8:a.top-t.height-8));
   setPosition({left,top});
  };
  place();window.addEventListener('resize',place);window.addEventListener('scroll',place,true);
  return()=>{window.removeEventListener('resize',place);window.removeEventListener('scroll',place,true);};
 },[open,card,linkAnchor]);
 useEffect(()=>{
  if(!open)return;
  const dismiss=()=>setOpen(false);
  document.dispatchEvent(new Event('m4c9:show-help'));
  document.addEventListener('m4c9:show-help',dismiss);
  const key=(event:KeyboardEvent)=>{if(event.key==='Escape'){setOpen(false);event.stopPropagation();}};
  const outside=(event:PointerEvent)=>{if(!tip.current?.contains(event.target as Node)&&!anchor.current?.contains(event.target as Node))setOpen(false);};
  document.addEventListener('keydown',key);document.addEventListener('pointerdown',outside);
  return()=>{document.removeEventListener('m4c9:show-help',dismiss);document.removeEventListener('keydown',key);document.removeEventListener('pointerdown',outside);};
 },[open]);
 return <>{!linkAnchor&&<button ref={anchor} type="button" className={titleButton?'reference-title-help':'reference-info'} aria-label={titleButton?label:'Пояснение: '+label}
  aria-describedby={open?id:undefined} onFocus={()=>setOpen(true)} onBlur={()=>setOpen(false)}
  onPointerEnter={event=>{if(event.pointerType==='mouse')setOpen(true);}}
  onPointerLeave={event=>{if(!card&&event.pointerType==='mouse'&&document.activeElement!==anchor.current)setOpen(false);}}
  onClick={()=>{setOpen(!onActivate);onActivate?.()}}>{titleButton&&label}{!onActivate&&<Info size={14} aria-hidden="true"/>}</button>}
  {open&&createPortal(<span id={id} role="tooltip" ref={tip} className={card||titleButton||linkAnchor?'reference-tooltip catalog-tip':'reference-tooltip'} style={position}>{typeof children==='function'?children():children}</span>,anchor.current?.closest('dialog[open]')??document.body)}
 </>;
}
