import {craftReadiness} from '../player/artisans';
import {knownLevel} from '../components/Artisan';
import {recipeTool,tools} from '../player/trades';
import {KMealList} from '../components/KibblesMeals';
import RuleHint from '../components/RuleHint';
import MealMatches from '../components/MealMatches';
import {fitsTool,hasPotionWork} from '../player/trades';
import {TradePicker,useTrades} from '../components/Trades';
import {finderBases,finderDraftIndex,draftLines,baseInstances,validBaseCount,instanceBatch} from '../player/finderBases';
import {sacLabel} from '../player/lootText';
import {display,baseName,ordinaryName} from '../player/displayNames';
import {helianaItemTypeLabel,helianaRarityLabel} from '../data/helianaLabels';
import {substitutionIndex} from '../player/finderCompatibility';
import {useEffect,useMemo,useRef,useState} from 'react';
import {Link} from 'react-router-dom';
import {useWorkspace} from '../storage/WorkspaceProvider';
import {loadUnifiedCatalogForView as loadUnifiedCatalog,playerSourceName,type PlayerRecord} from '../player/referenceCatalog';
import {finderIndex,materialIndex,materialLine,parseLine,quantityOf} from '../player/finder';
import {lineKey} from '../features/engine';
import type {InventoryLine} from '../types/catalog';
import {findMaterialProperties} from '../encyclopedia/materials';
import {ranked,searchTextMatches} from '../encyclopedia/search';
import RecipeReference from '../components/RecipeReference';
import MaterialReference from '../components/MaterialReference';

type Draft=ReturnType<typeof parseLine>&{choice?:PlayerRecord};
import {finderBasket} from '../player/finderBasket';
const label=(r:PlayerRecord)=>[display(r),playerSourceName(r.source),r.unit||'единица не указана'].join(' · ');
export default function FinderPage(){
 const {selected}=useWorkspace();
 const stockHeading=useRef<HTMLHeadingElement>(null),resultHeading=useRef<HTMLHeadingElement>(null);
 function jump(target:HTMLHeadingElement|null){
  target?.focus({preventScroll:true});
  target?.scrollIntoView({block:'start'});
 }
 const trades=useTrades();
 const [records,setRecords]=useState<PlayerRecord[]>([]),[errors,warn]=useState<string[]>([]);
 useEffect(()=>{let live=true;loadUnifiedCatalog().then(data=>{if(live){setRecords(data.records);warn(data.errors)}}).catch(()=>warn(['Не удалось открыть каталог']));return()=>{live=false}},[]);
 const [lines,setLines]=useState(finderBasket.read),[draft,setDraft]=useState<Draft[]>([]);
 const [query,search]=useState(''),[amount,count]=useState('1'),[paste,write]=useState('');
 const [status,filter]=useState(''),[book,source]=useState(''),[quality,rarity]=useState(''),[kind,type]=useState(''),[text,find]=useState('');
 const [dining,selectKitchen]=useState(''),[onlyKnown,remember]=useState(false);
 const [view,switchView]=useState('Всё');
 const [limit,more]=useState(16);
 const bases=useMemo(()=>finderBases(records),[records]);
 const draftIndex=useMemo(()=>finderDraftIndex(records,bases),[records,bases]);
 const baseCount=quantityOf(amount);
 function addPhysical(id:string,n=1){
  const added=baseInstances(bases.get(id),n);
  if(!added.length)return;
  update([...lines,...added]);search('');count('1');
 }
 function addBase(recipe:PlayerRecord){
  const id=recipe.enchantmentStock?.baseIds[0];
  if(id)addPhysical(id);
 }
 const lookup=useMemo(()=>{
  const match=materialIndex(records),cache=new Map<string,ReturnType<typeof match>>();
  return (term:string)=>{
   const cached=cache.get(term);
   if(cached)return cached;
   const result=match(term);
   if(cache.size>=100)cache.clear();
   cache.set(term,result);return result;
  };
 },[records]);
 const index=useMemo(()=>finderIndex(records),[records]);
 const [byTool,filterTool]=useState(false);
 const [compatible,permit]=useState(false);
 const alternatives=useMemo(()=>substitutionIndex(records),[records]);
 const options=useMemo(()=>compatible?alternatives(lines):[],[compatible,alternatives,lines]);
 const matches=useMemo(()=>{
  const standard=index(lines).map(x=>({...x,substitution:undefined as typeof options[number]|undefined}));
  if(!compatible)return standard;
  const seen=new Set(standard.filter(x=>x.status==='Можно создать').map(x=>x.recipe.id));
  const baseline=new Map(standard.map(x=>[x.recipe.id,x]));
  const suggestions=new Map<string,typeof standard[number]>();
  for(const option of options){
   if(option.reason)continue;
   const replacement=materialLine(option.target,option.line.quantity);
   if(!replacement)continue;
   for(const x of index([...lines.filter(l=>l!==option.line),replacement])){
    if(!x.row||seen.has(x.recipe.id)||!x.row.lines.some(l=>l.id===replacement.materialId))continue;
    const old=baseline.get(x.recipe.id);
    if((suggestions.get(x.recipe.id)?.fraction??old?.fraction??0)>=x.fraction)continue;
    suggestions.set(x.recipe.id,{...x,status:'Возможна замена',substitution:option});
   }
  }
  return [...standard,...suggestions.values()];
 },[index,lines,compatible,options]);
 const materials=useMemo(()=>new Map(records.filter(r=>r.section==='materials').map(r=>[r.source+'|'+r.id,r])),[records]);
 const held=lines.map(x=>materials.get(x.sourceBookId+'|'+x.materialId));
 const [expandedStock,expandStock]=useState(false),[stockQuery,filterStock]=useState('');
 const pasted=useRef<HTMLDetailsElement>(null);
 const stockGroups=new Map<string,number[]>();
 lines.forEach((l,i)=>{
  const key=l.materialId.startsWith('heliana:base:')&&l.instance&&Object.keys(l.instance).every(k=>['id','charges'].includes(k))&&!l.instance.charges&&!l.note?JSON.stringify([l.sourceBookId,l.materialId,l.unit,l.materialName]):lineKey(l);
  stockGroups.set(key,[...stockGroups.get(key)??[],i]);
 });
 const results=new Map<string,typeof matches>();
 const showCraft=['Всё','Предметы','Зелья'].includes(view);
 const p=trades.prefs;
 const knowledge=(r:PlayerRecord)=>knownLevel(p,r);
 for(const hit of ranked(matches,text,x=>[x.recipe.name,[x.recipe.aliases,x.item?.name].join(';')])){
  const r=hit.recipe,k=recipeTool(r),learned=knowledge(r);
  if(p.knowledge&&onlyKnown&&!['Базовые знания','Известен'].includes(learned))continue;
  const x={...hit,status:craftReadiness(p,hit.status,learned,k,!!r.enchantmentStock,!!r.blocked,hit.row?.missing.length)};
  const potion=(x.item?.kind??x.recipe.kind)==='potion'||/^(зелье|эликсир|potion of) /iu.test(x.item?.name??x.recipe.name);
  if(view==='Предметы'&&potion||view==='Зелья'&&!potion)continue;
  if(byTool&&trades.prefs.known.length&&!trades.prefs.known.some(tool=>fitsTool(x.recipe,tool)))continue;
  if(status&&x.status!==status||book&&x.recipe.source!==book||quality&&x.recipe.rarity!==quality||kind&&(x.item?.kind??x.recipe.kind)!==kind)continue;
  results.set(x.key,[...results.get(x.key)??[],x]);
 }
 function update(next:InventoryLine[]){setLines(finderBasket.update(next));more(16)}
 function menu(title:string,value:string,set:(s:string)=>void,values:(string|undefined)[],names=(v:string)=>v){
  return <label className="roll-field">{title}<select value={value} onChange={e=>set(e.target.value)}><option value="">Все</option>
  {[...new Set(values)].sort().map(v=>v&&<option key={v} value={v}>{names(v)}</option>)}</select></label>
 }
 function parse(){
  setDraft(paste.split(/\r?\n/).filter(s=>s.trim()).map(raw=>{
   return draftIndex.parse(raw);
  }));
 }
 function accept(){
  const next=[...lines];
  const remaining=draft.filter(d=>{
   const added=draftLines(d,bases);
   if(!added.length)return true;
   next.push(...added);return false;
  });
  setDraft(remaining);
  if(!remaining.length&&pasted.current)pasted.current.open=false;
  expandStock(false);filterStock('');
  update(next);write('');
 }
 return <div className="page stack">
 <h1 className="page-title">Подбор крафта</h1>
 <small>Запасы не списываются. Рецепты показаны как альтернативы.</small>
 {errors.map(e=><p key={e} role="alert">{e}</p>)}
 {!records.length?<p>Загрузка каталога…</p>:<>
 <div className="finder-grid"><section className="panel stack finder-stock"><TradePicker state={trades}/>
 <h2 className="finder-anchor" tabIndex={-1} ref={stockHeading}>Материалы и основы <RuleHint term="Обычная основа"/>{stockGroups.size?' · '+stockGroups.size:''}</h2>
 {!!lines.length&&<button className="text-link finder-jump" onClick={()=>jump(resultHeading.current)}>К результатам ↓</button>}
 <div style={{display:"grid",gridTemplateColumns:"minmax(0,1fr) minmax(6rem,22%)",gap:"0.75rem"}}><label className="roll-field">Материал<input type="search" value={query} onChange={e=>search(e.target.value)} placeholder="Поиск · RU / EN"/></label>
 <label className="roll-field">Количество<input value={amount} onChange={e=>count(e.target.value)}/></label></div>
 {query&&ranked([...bases.values()],query,b=>[b.name]).slice(0,8).map(b=><button className="quiet-button" key={b.id} disabled={!validBaseCount(baseCount)} onClick={()=>addPhysical(b.id,baseCount)}>+ {b.name} · основа</button>)}
 {query&&!validBaseCount(baseCount)&&<small>Для готовых основ укажите целое количество от 1 до {instanceBatch} за один ввод.</small>}
 {query&&<div className="stack">{lookup(query).slice(0,12).map(({row})=><button className="quiet-button" key={row.id} disabled={!materialLine(row,quantityOf(amount)??0)} onClick={()=>{update([...lines,materialLine(row,quantityOf(amount)!)!]);search('');count('1')}}>+ {label(row)}</button>)}</div>}
 <details ref={pasted}><summary>Вставить список материалов и основ{draft.length?' · на проверке '+draft.length:''}</summary>
 <small>Одна позиция на строку, например «2 Кираса» или «Грубая эссенция × 3». При совпадении названий выберите нужную книгу или основу.</small>
 <textarea style={{width:'100%'}} rows={5} value={paste} onChange={e=>write(e.target.value)} placeholder="1 глаз аболета"/>
 <button className="quiet-button" disabled={!paste.trim()||!!draft.length} onClick={parse}>Разобрать список</button>
 {draft.map((d,i)=>{
  const patch=(change:Partial<Draft>)=>setDraft(draft.map((x,j)=>i===j?{...x,...change}:x));
  const options=draftIndex.lookup(d.name);
  return <div className="stack" key={i}><strong>{d.raw}</strong>
   <div className="action-row"><label className="roll-field">Название<input value={d.name} onChange={e=>patch({name:e.target.value,choice:undefined})}/></label>
   <label className="roll-field">Количество<input value={d.amount} onChange={e=>patch({amount:e.target.value})}/></label>
   <button className="quiet-button" onClick={()=>setDraft(draft.filter((_,j)=>j!==i))}>Пропустить</button></div>
   <select aria-label={d.raw} value={d.choice?.id??''} onChange={e=>patch({choice:options.find(x=>x.row.id===e.target.value)?.row})}>
   <option value="">{options.length?'Уточните материал':'Не найдено · исправьте название'}</option>
   {options.map(({row})=><option key={row.id} value={row.id}>{label(row)}{bases.has(row.id)?' · основа':''}</option>)}</select>
   {!quantityOf(d.amount)?<small>Нужно положительное количество</small>:d.choice&&bases.has(d.choice.id)&&!validBaseCount(quantityOf(d.amount))&&<small>Основы добавляются целыми экземплярами, до {instanceBatch} за строку.</small>}
  </div>
 })}
 {!!draft.length&&<button className="action-button" onClick={accept}>Добавить распознанное · остальные строки останутся</button>}
 </details>
 {selected&&<button className="quiet-button" onClick={()=>{setLines(finderBasket.fromCampaign(selected));more(16)}}>Заменить список запасами · {selected.name}</button>}
 {!!lines.length&&<button className="quiet-button" onClick={()=>update([])}>Очистить подбор</button>}
  {stockGroups.size>6&&<button type="button" className="quiet-button" aria-expanded={expandedStock} onClick={()=>expandStock(!expandedStock)}>{expandedStock?'Свернуть запасы':'Показать все запасы · '+stockGroups.size}</button>}
 {stockGroups.size>6&&expandedStock&&<label className="roll-field">Найти в запасах<input type="search" value={stockQuery} onChange={e=>filterStock(e.target.value)}/></label>}
 {ranked([...stockGroups],stockGroups.size>6&&expandedStock?stockQuery:'',([,p])=>[held[p[0]]?.displayName??held[p[0]]?.name??lines[p[0]].materialName??'',held[p[0]]?.aliases]).slice(0,stockGroups.size>6&&!expandedStock?3:undefined).map(([key,positions])=>{const i=positions[0],line=lines[i];return <div className="stock-row" key={key}>
 <strong>{held[i]?.displayName??held[i]?.name??line.materialName??'Отдельный экземпляр'}</strong><small>{playerSourceName(line.sourceBookId)} · {line.unit}{line.instance&&line.materialId==='hamund-v2-cranium-rat-swarm-mind'&&<> · зарядов {line.instance.charges}</>}{line.instance?.helianaBreathSac&&<><br/>{sacLabel(line)}</>}</small>
 <input aria-label="Количество в подборе" style={{width:'7em'}} key={positions.length+'-'+line.quantity} defaultValue={positions.length>1?positions.length:line.quantity} readOnly={!!line.instance} onBlur={e=>{
 const n=quantityOf(e.target.value);if(!n){e.target.value=String(line.quantity);return}
 update(lines.map((l,j)=>i===j?{...l,quantity:n}:l));
 }}/>
 <button className="quiet-button" onClick={()=>update(lines.filter((_,j)=>i!==j))}>{positions.length>1?'−1':'Убрать'}</button></div>})}
 </section><div className="finder-results">
 {!lines.length&&<section className="panel"><h2>Что можно изготовить?</h2><p>Добавьте материалы или готовую основу. Здесь появятся рецепты из пяти книг.</p></section>}

 {!!lines.length&&<section className="panel stack">
 <div className="finder-heading"><h2 className="finder-anchor" tabIndex={-1} ref={resultHeading}>Варианты применения</h2>
 <button className="text-link finder-jump" onClick={()=>jump(stockHeading.current)}>К запасам ↑</button></div>
 <div className="action-row" role="group" aria-label="Применение запасов">{['Всё','Предметы','Зелья','Блюда','Обработка','Прямое применение'].map(v=><button type="button" className="book-switch" aria-pressed={view===v} key={v} onClick={()=>{switchView(v);more(16)}}>{v}</button>)}</div>
 <input type="search" aria-label="Поиск по результатам" placeholder="Предмет, блюдо или материал" value={text} onChange={e=>find(e.target.value)}/>
 {(view==='Всё'||view==='Блюда')&&<>
 {view==='Блюда'&&<label className="roll-field">Кухня<select value={dining} onChange={e=>selectKitchen(e.target.value)}><option value="">Оба источника</option><option>Хелиана</option><option>Кибблз</option></select></label>}
 {(view==='Всё'||dining!=='Хелиана')&&<KMealList key={'k'+view+p.id} records={records} lines={lines} text={text} all={view==='Блюда'}/>}
 {(view==='Всё'||dining!=='Кибблз')&&<MealMatches key={view+p.id} only={view==='Блюда'} records={records} lines={lines} text={text}/>}</>}
 {(view==='Всё'||view==='Прямое применение')&&<> {held.map((r,i)=>r&&searchTextMatches(r.name,text)&&findMaterialProperties(r.id)?.independentUses.length?<details className="panel" key={i}><summary>Самостоятельное применение · {r.name}</summary><MaterialReference id={r.id} name={r.name}/></details>:null)}
 {view==='Прямое применение'&&!held.some(r=>r&&searchTextMatches(r.name,text)&&findMaterialProperties(r.id)?.independentUses.length)&&<small>Самостоятельное применение не указано.</small>}</>}
 {(view==='Всё'||view==='Обработка')&&<>
 {held.map((r,i)=>r&&(r.kind==='Сырьё'||r.kind==='Обработанное сырьё'||r.gemCutting)&&searchTextMatches(r.name,text)&&<details key={i}><summary>Обработка · {r.name}</summary><p>{r.componentGuide?.summary}</p><Link className="text-link" to={'/materials?entry='+encodeURIComponent(r.id)}>Способы и условия</Link></details>)}
 {view==='Обработка'&&<small>Здесь показана обработка сырья Хелианы и огранка. Составные рецепты ищите в предметах.</small>}</>}
 {showCraft&&<><h3>Ремесленные рецепты · {results.size}</h3>
 <label className="checkbox-label"><input type="checkbox" checked={compatible} onChange={e=>{permit(e.target.checked);filter('')}}/> Показать возможные замены по решению мастера</label>
 {compatible&&<details><summary>Совместимость · {options.length}</summary>
 <p>Строгий расчёт сохранён. Каждая замена показана отдельно в пропорции 1 к 1 только для оценки. Это домашнее правило. Сверьте редкость, свойства, сохранность органа, стоимость и требования конкретного рецепта.</p>
 {!options.length&&<p>Для этих запасов нет подтверждённых анатомических связей с другими таблицами. Эссенции разных систем не взаимозаменяемы.</p>}
 {options.map(({original,target,reason,line},i)=><p key={i}>{line.quantity} {line.unit} · {original.name} → {target.name}{!reason&&<> × {line.quantity} {target.unit}</>} · {reason??'Совпадают часть тела, тип существа и единица. Требуется разрешение мастера.'}</p>)}
 </details>}
 {trades.prefs.known.length>0&&<label><input type="checkbox" checked={byTool} onChange={e=>filterTool(e.target.checked)}/> Только по отмеченным ремёслам</label>}

 <p>«Можно создать» — состав собран. Уточните инструменты и особые требования в рецепте. Мастер решает вопросы замен и неуказанных количеств.</p>
 {!results.size&&<small>Нет совпадений. Проверьте фильтры или добавьте другой материал.</small>}

 <div className="action-row">
 {p.knowledge&&<label className="checkbox-label"><input type="checkbox" checked={onlyKnown} onChange={()=>remember(!onlyKnown)}/>Только известные рецепты</label>}
 {menu('Готовность',status,filter,['Можно создать','Не хватает владения','Проверить знание','Не хватает одного компонента','Рецепт временно заблокирован','Почти собрано','Требуется решение мастера','Проверить наличие набора','Проверить доступ к магии','Не хватает материалов',compatible?'Возможна замена':undefined])}
 {menu('Источник',book,source,matches.map(x=>x.recipe.source),playerSourceName)}
 {menu('Редкость',quality,rarity,matches.map(x=>x.recipe.rarity),v=>v.split(' / ').map(helianaRarityLabel).join(' / '))}
 {menu('Тип',kind,type,matches.map(x=>x.item?.kind??x.recipe.kind),helianaItemTypeLabel)}
 </div>
 {[...results].slice(0,limit).map(([key,group])=><details key={key} className="panel">
 <summary>{group[0].item?.name??group[0].recipe.name} · {group[0].status} <small>{playerSourceName(group[0].recipe.source)}{group[0].row?.missing.length?' · не хватает позиций: '+group[0].row.missing.length:''}</small>{group.length>1?' · вариантов '+group.length:''}</summary>
 {group.map(({recipe,row,status,substitution})=><Result key={recipe.id+status} title={status+' · '+playerSourceName(recipe.source)}>
 {p.knowledge&&<small>Знание · {knowledge(recipe)}</small>}
 {recipeTool(recipe)&&<small>{tools[recipeTool(recipe)!]} · {p.known.includes(recipeTool(recipe)!)?'владею':'проверить владение'} · {p.held.includes(recipeTool(recipe)!)?'при себе':'наличие не отмечено'}</small>}
 {recipe.enchantmentStock&&<small>Доступ к магии · {p.magic?'отмечен, проверьте требования рецепта':'нужно проверить отдельно'}</small>}
 {substitution&&<p>Расчёт с разрешения мастера · {substitution.line.quantity+' '+substitution.line.unit+' · '+substitution.original.name+' → '+substitution.target.name} · 1 к 1 по решению мастера. Проверьте свойства и ценность компонента.</p>}
 {row?.variantLabel&&<p>Расчёт для варианта · {row.variantLabel}</p>}
 {hasPotionWork(recipe)&&<p>Запасы проверены для готовой основы. <Link className="text-link" to={'/recipes?entry='+encodeURIComponent(recipe.id)+'&method=manufacture'}>Изготовить основу вместе с зельем</Link></p>}
 {recipe.ingredients?.some(i=>i.id==='hamund-v2-cranium-rat-swarm-mind')&&<p>Нужно выбрать конкретный экземпляр Разума стаи в мастерской.</p>}
 {row?.lines.map((l,i)=><p key={i}>{l.id?<Link to={'/materials?entry='+encodeURIComponent(l.id)}>{l.name}</Link>:baseName(recipe)} · {l.held} из {l.amount} {l.unit} {l.amount>l.held&&<strong> · не хватает {Number((l.amount-l.held).toPrecision(6))}</strong>}</p>)}
 {recipe.enchantmentStock?.baseIds[0]&&row?.missing.some(m=>!m.id)&&
 (recipe.enchantmentStock.ordinary?.some(ordinaryName)?<div className="action-row">{recipe.enchantmentStock.ordinary.filter(ordinaryName).map(id=><button key={id} className="quiet-button" onClick={()=>addPhysical(id)}>У меня есть · {ordinaryName(id)}</button>)}</div>:<button className="quiet-button" onClick={()=>addBase(recipe)}>У меня есть · {baseName(recipe)}</button>)}
 {!row&&<p>{recipe.blocked?'Изготовление заблокировано':'Нужна ручная проверка требований'}</p>}
 <RecipeReference key={row?.variantId??recipe.id} matchedId={row?.variantId} prefs={trades.prefs} record={recipe} records={records} showItem/>
 </Result>)}</details>)}
 {results.size>limit&&<button className="quiet-button" onClick={()=>more(limit+16)}>Показать ещё</button>}</>}
 </section>}
 </div></div>
 </>}
 </div>;
}
function Result({title,children}:{title:string;children:React.ReactNode}){
 return <section className="stack"><h3>{title}</h3>{children}</section>;
}
