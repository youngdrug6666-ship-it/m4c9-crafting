import {hDishRecord} from '../player/culinaryRecords';
import {RecipeMark} from '../components/Artisan';
import {RestMeal} from '../components/ToolUse';
import {kMeals} from '../player/kibblesMeals';
import {hMealSummary} from '../player/mealSummaries';
import {isSystemEnabled} from '../features/gameSystems';
import {useWorkspace} from '../storage/WorkspaceProvider';
import {KKitchen} from '../components/KibblesMeals';
import RuleHint from '../components/RuleHint';
import {MealBenefit} from '../components/Trades';
import {useEffect,useLayoutEffect,useRef,useMemo,useState} from 'react';
import {Link,useLocation,useNavigate,useNavigationType,useSearchParams} from 'react-router-dom';
import {helianaMealQuirkCounts,helianaDishes,helianaDishKey,helianaCookingDc,helianaCookingTiers,helianaBossMealEffect,helianaEdibleKind} from '../rulesets/helianaCooking';
import {helianaFoodEffect} from '../rulesets/helianaFoodEffects';
import {dishLabels,ingredientLabels,essenceLabels} from '../data/helianaCookingLabels';
import {helianaComponentLabel,helianaCreatureTypeLabel} from '../data/helianaLabels';
import {availableHelianaHarvestText} from '../publicData/library';
import {parseHelianaTypeHarvest} from '../private/helianaHarvestCatalog';
import {loadPlayerCatalog,type PlayerRecord} from '../player/catalog';
import {ranked} from '../encyclopedia/search';
import ReferenceTooltip from '../components/ReferenceTooltip';
import {referenceEffectText} from '../encyclopedia/referenceText';
import '../kitchen322.css';

// Empty parameters in a finder link mean missing stock. Standalone cards may show an example.
export function mealPreset(dish:typeof helianaDishes[number]|undefined,from:URLSearchParams,materials:ReturnType<typeof parseHelianaTypeHarvest>){
 const preset:Record<number,string>={};
 dish?.slots.forEach((slot,index)=>{
  const id=from.get('part'+index);
  if(id&&materials.some(r=>r.materialId===id&&helianaEdibleKind(r)===slot))preset[index]=id;
 });
 return {parts:preset,tier:from.has('essence')?helianaCookingTiers.findIndex(t=>t===from.get('essence')):0,
  missingTrophy:!!(from.has('essence')&&dish?.boss&&from.get('part0')!==dish.boss)};
}

// Only remember view state for this tab, never store inventory here.
type View={expanded:string;query:string;category:string;scroll:number;tier:number;choices:Record<number,string>};
const visits=new Map<string,View>();
export default function CookingReferencePage(){
 const {selected}=useWorkspace();
 const location=useLocation(),navigate=useNavigate(),nav=useNavigationType();
 const saved=useMemo(()=>nav==='POP'?visits.get(location.key):undefined,[location.key,nav]);
 const back=location.state?.fromKitchenList?<button type="button" className="back-link" onClick={()=>navigate(-1)}>← К результатам</button>:null;
 const [params,change]=useSearchParams(),key=params.get('dish');
 const book=params.has('kmeal')?'k':params.get('book')==='h'?'h':params.get('book')==='k'?'k':'all';
 const dish=helianaDishes.find(row=>helianaDishKey(row)===key);
 const [expanded,expand]=useState('');
 const [query,setQuery]=useState(''),[category,setCategory]=useState('');
 const [tier,setTier]=useState(params.has('essence')?-1:0),[choices,setChoices]=useState<Record<number,string>>({});
 const [materials,setMaterials]=useState<ReturnType<typeof parseHelianaTypeHarvest>>([]),[records,setRecords]=useState<PlayerRecord[]>([]),[error,setError]=useState('');
 const fromStock=params.has('essence');
 const paramsKey=params.toString();
 const preset=useMemo(()=>mealPreset(dish,new URLSearchParams(paramsKey),materials),[dish,paramsKey,materials]);
 const missingTrophy=preset.missingTrophy;
 const incomplete=fromStock&&(tier<0||missingTrophy||dish?.slots.some((_,i)=>!(dish.boss&&i===0)&&choices[i]===undefined));
 const noMagic=dish&&!dish.boss&&dish.slots.every((_,index)=>choices[index]==='');
 const [loading,setLoading]=useState(true);
 useEffect(()=>{
  let active=true;
  Promise.all([availableHelianaHarvestText(),loadPlayerCatalog()]).then(([text,catalog])=>{
   if(active){setMaterials(text?parseHelianaTypeHarvest(text):[]);setRecords(catalog.records);setError([...(!text?['Таблица компонентов этого источника недоступна.']:[]),...catalog.errors].join(' '));}
  }).catch(()=>{if(active)setError('Не удалось открыть компоненты блюд.');}).finally(()=>{if(active)setLoading(false);});
  return()=>{active=false;};
 },[]);
 useLayoutEffect(()=>{
  setChoices(saved?.choices??preset.parts);setTier(saved?.tier??preset.tier)
 },[preset,saved]);
 useLayoutEffect(()=>{
  expand(saved?.expanded??'');
  if(saved){setQuery(saved.query);setCategory(saved.category)}else if(nav==='POP'){setQuery('');setCategory('')}
  window.scrollTo(0,0);
 },[location.key,saved]);
 useLayoutEffect(()=>{
   if(!loading&&saved){
    const frame=requestAnimationFrame(()=>window.scrollTo(0,saved.scroll));
    return ()=>cancelAnimationFrame(frame);
   }
 },[loading,saved]);
 const current=useRef({expanded,query,category,tier,choices});
 useLayoutEffect(()=>{current.current={expanded,query,category,tier,choices}},[expanded,query,category,tier,choices]);
 // Measure before a shorter detail view can clamp the old list's scroll position.
 useLayoutEffect(()=>{
   let scroll=saved?.scroll??0;
   const remember=()=>{scroll=window.scrollY};
   window.addEventListener('scroll',remember,{passive:true});
   window.addEventListener('click',remember,true);
   return ()=>{
    window.removeEventListener('scroll',remember);
    window.removeEventListener('click',remember,true);
    visits.set(location.key,{...current.current,scroll});
    if(visits.size>40)visits.delete(visits.keys().next().value!);
   };
 },[location.key,saved]);
 const effects=useMemo(()=>{
  const bySlot=new Map<string,string>();
  for(const mat of materials){
   const slot=helianaEdibleKind(mat);
   if(!slot)continue;
   const key=slot+'/'+mat.creatureType;
   if(!bySlot.has(key))bySlot.set(key,helianaCookingTiers.map((_,t)=>referenceEffectText(helianaFoodEffect(slot,mat.creatureType,t)?.description??'')).join(' '));
  }
  return new Map(helianaDishes.map(d=>[d,[...new Set(d.slots.flatMap((s,i)=>d.boss&&i===0?helianaCookingTiers.map(t=>referenceEffectText(helianaBossMealEffect(d,t)??'')):[...bySlot].filter(([key])=>key.startsWith(s+'/')).map(x=>x[1])))].join(' ')]));
 },[materials]);
 const matching=useMemo(()=>ranked(helianaDishes.filter(row=>!category||(category==='hunt')===!!row.boss),query,
  row=>[dishLabels[row.name]??row.name,row.name,[...row.slots.map(slot=>ingredientLabels[slot]),'Эссенция',row.boss?'Трофей охоты':'',hMealSummary(row),query.trim().length>=4?effects.get(row):''].join(' ')]),[query,category,effects]);
 const reduced=book==='all'&&!category&&!query.trim()
 const toggleList=(id:string)=>expand(prev=>prev.includes(id)?prev.replace(id,''):prev+id);
 const shortH=reduced&&!expanded.includes('h');
 const focusedMeal=params.get('kmeal');
 if(!key&&focusedMeal)return <div className="page encyclopedia-detail kitchen-page">
 <p className="eyebrow gold">Кибблз · кулинария</p>
 {back??<Link className="back-link" to="/cooking?book=k">← Блюда Кибблза</Link>}
 {error&&<p role="alert">{error}</p>}
 {kMeals.some(d=>d.id===focusedMeal)?<KKitchen key={focusedMeal} focus={focusedMeal} catalog={records} query=""/>:<h1>Блюдо не найдено</h1>}
 </div>;
 if(key&&!dish)return <div className="page"><h1>Блюдо не найдено</h1><Link to="/cooking">Вернуться к кулинарии</Link></div>;
 return <div className="page encyclopedia-detail kitchen-page">
  {dish&&<p className="eyebrow gold">Хелиана · кулинария</p>}
  <h1 className="page-title">{dish?dishLabels[dish.name]??dish.name:'Блюда и ингредиенты'}</h1>
  {error&&<p role="alert">{error}</p>}
  {!dish?<><div className="meal-filters">
    <div className="roll-field meal-search">
      <div><label htmlFor="meal-search">Название, ингредиент или эффект</label>{' '}
        <ReferenceTooltip label="Поиск по эффектам">Введите название на русском или английском, ингредиент или свойство блюда. Для поиска по полным описаниям эффектов Хелианы введите от четырёх букв.</ReferenceTooltip>
      </div>
      <input id="meal-search" type="search" placeholder="Например, мясо или сопротивление" value={query} onChange={event=>setQuery(event.target.value)}/>
    </div>
    {book!=='k'&&<label className="roll-field">Вид блюда<select value={category} onChange={event=>setCategory(event.target.value)}><option value="">Все блюда</option><option value="ordinary">Обычные</option><option value="hunt">Блюда особых охот</option></select></label>}
    <div className="book-choice" role="group" aria-label="Источник рецептов">{([['all','Все источники'],['k','Кибблз'],['h','Хелиана']] as const).map(([id,name])=><button type="button" key={id} aria-pressed={book===id} onClick={()=>{setCategory('');change(id==='all'?{}:{book:id})}}>{name}</button>)}</div>
   </div>
   <div className="meal-tools">
     <Link className="text-link" to="/finder">Подбор по запасам</Link>
     <details>
       <summary>Повар и кухня</summary>
       <div className="quick-links"><Link to="/profile">Мои владения</Link><Link to="/kitchen">Открыть кухню</Link></div>
       <RestMeal/>
     </details>
   </div>
    {book!=='h'&&category!=='hunt'&&<KKitchen catalog={records} query={query} list={reduced?{short:!expanded.includes('k'),toggle:()=>toggleList('k')}:undefined}/>}
    {book!=='k'&&<section><h2>Хелиана · {matching.length} <ReferenceTooltip label="Возможные эффекты блюд Хелианы">Эффект зависит от типа существа, у которого добыт ингредиент, и редкости эссенции. Откройте блюдо и выберите состав, чтобы увидеть точные свойства.</ReferenceTooltip></h2>
    {!matching.length&&<p>Нет подходящих блюд Хелианы.</p>}
    <div className="dish-grid">{matching.slice(0,shortH?6:undefined).map(row=><Link key={row.name} state={{fromKitchenList:true}} to={'/cooking?dish='+encodeURIComponent(helianaDishKey(row))}>
    <strong>{dishLabels[row.name]??row.name}</strong>
    <span className="meal-summary">Возможные эффекты · {hMealSummary(row)}</span>
    <span>{row.slots.map((slot,i)=>row.boss&&i===0?'Трофей охоты':ingredientLabels[slot]).join(' · ')} · Эссенция</span><small>СЛ {helianaCookingDc(row)} · 1 час</small></Link>)}</div>{reduced&&matching.length>6&&<button type="button" className="quiet-button" aria-expanded={!shortH} onClick={()=>toggleList('h')}>{shortH?'Все блюда Хелианы · '+matching.length:'Свернуть список Хелианы'}</button>}</section>}
  </>:<>{back??<Link className="back-link" to="/cooking?book=h">← Блюда Хелианы</Link>}<p className="original-name">{dish.name}</p>
   <p className="meal-summary">Возможные эффекты · {hMealSummary(dish)}</p>
   <RecipeMark r={hDishRecord(dish)}/>
   <section className="panel"><dl className="recipe-reference-facts">
    <div><dt>Проверка <ReferenceTooltip label="Как сделать проверку приготовления">Бросьте к20 и прибавьте модификатор Телосложения. Если владеете кухонной утварью, прибавьте бонус мастерства. Сравните итог со сложностью рецепта (СЛ).</ReferenceTooltip></dt><dd>Телосложение (кухонная утварь), СЛ {helianaCookingDc(dish)}</dd></div>
    <div><dt>Приготовление</dt><dd>1 час · 4 порции для Средних и меньших существ. Большому нужно всё блюдо.<MealBenefit/></dd></div>
    <div><dt>Условия <RuleHint term="Владение инструментами"/></dt><dd>Кухонная утварь{dish.cold?' · без обязательного нагревания':' и источник тепла'}</dd></div>
    <div><dt>Употребление</dt><dd>На еду нужно 10 минут. Съешьте блюдо в течение часа. Эффекты действуют 8 часов.</dd></div>
   </dl></section>
   <section className="panel"><h2>Состав и эффекты <RuleHint term="Эссенция"/></h2><p>Выберите эссенцию и по одному ингредиенту каждой категории. Это пример без списания запасов.</p><label className="roll-field">Эссенция · 1 шт.<select value={tier} onChange={event=>setTier(Number(event.target.value))}>
    {tier<0&&<option value={-1} disabled>Нет в запасе</option>}
    {helianaCookingTiers.map((essence,index)=><option key={essence} value={index}>{essenceLabels[essence]}</option>)}</select></label>

    {loading&&<p role="status">Открываем компоненты блюда…</p>}
    {!loading&&dish.slots.map((slot,index)=>{
     if(index===0&&dish.boss){
      const trophy=records.find(row=>row.section==='materials'&&row.id===dish.boss);
      return <article className="material-reference" key={index}><h3>Трофей охоты · 1 шт.</h3>{trophy?<Link className="text-link" to={'/materials?entry='+encodeURIComponent(trophy.id)}>{trophy.name}</Link>:<span>{ingredientLabels[slot]}</span>}
       {missingTrophy&&<p className="missing">В запасе нет нужного трофея.</p>}
       {tier>=0&&!missingTrophy&&<p>{referenceEffectText(helianaBossMealEffect(dish,helianaCookingTiers[tier])??'Отдельный эффект этого трофея пока не представлен.')}</p>}
       <small>Замена трофея допустима по решению мастера, но лишает блюдо особого эффекта охоты.</small></article>;
     }
     const options=materials.filter(row=>helianaEdibleKind(row)===slot);
     const selected=choices[index]??(fromStock?undefined:options[0]?.materialId);
     const component=options.find(row=>row.materialId===selected);
     const hazard=component&&records.find(r=>r.id===component.materialId)?.componentGuide?.hazard;
     const effect=tier>=0&&component&&helianaFoodEffect(slot,component.creatureType,tier);
     const chosenLabel=component?helianaComponentLabel(component.name)+' · '+helianaCreatureTypeLabel(component.creatureType):selected===undefined?'Нет в запасе':'Немагическая замена';
     return <article className="material-reference" key={index}><label className="roll-field">{ingredientLabels[slot]} · 1 шт.<span className="ingredient-choice"><select value={selected??'missing'} onChange={event=>setChoices(current=>({...current,[index]:event.target.value}))}>
      {selected===undefined&&<option value="missing" disabled>Нет в запасе</option>}
      <option value="">Немагическая замена</option>{options.map(row=><option key={row.materialId} value={row.materialId}>{helianaComponentLabel(row.name)} · {helianaCreatureTypeLabel(row.creatureType)}</option>)}</select><span aria-hidden="true">{chosenLabel}</span></span></label>
      {hazard&&<small>Опасность при сборе · {hazard}</small>}<p className="dish-effect">{selected===undefined?'В запасе нет подходящего компонента.':tier<0&&component?'Выберите эссенцию, чтобы увидеть эффект.':effect?referenceEffectText(effect.description):component?'Для этого сочетания отдельный эффект не установлен.':'Немагическая замена не даёт магического эффекта.'}</p>
      {component&&<Link className="text-link" to={'/materials?entry='+encodeURIComponent(component.materialId)}>Происхождение и условия добычи →</Link>}</article>;
    })}
    {noMagic?<p role="status" className="reference-hold">Все ингредиенты заменены немагическими. Выберите хотя бы один магический компонент помимо эссенции.</p>:<p>Для волшебного блюда нужен хотя бы один магический компонент. Прочие ингредиенты можно заменить немагическими, сохранив состав категорий.</p>}
   </section>
   {incomplete&&<p role="status" className="reference-hold">В подборе неполный состав. Варианты для примера не добавляют продукты в запас.</p>}
   <details className="panel"><summary>Результат приготовления и помощь повара</summary>
    {!incomplete&&!noMagic&&<><p>Даже при провале блюдо готово, но у него появляются изъяны. <ReferenceTooltip label="Изъяны и преимущества">Число изъянов и преимуществ определяет разница между итогом проверки и СЛ. Редкость эссенции ограничивает число преимуществ. Броски по таблицам выполняет мастер.</ReferenceTooltip></p>
    <MealOutcomes dc={helianaCookingDc(dish)} tier={tier}/></>}
    <details><summary>Как помогает второй повар</summary>
      <p>Один помощник может участвовать весь час. Вместо преимущества прибавьте к проверке повара бонус мастерства помощника, если тот владеет кухонной утварью. Иначе прибавьте половину этого бонуса с округлением вниз.</p>
    </details>
   </details>
   {isSystemEnabled(selected,'heliana')?<Link className="text-link" to={'/kitchen?dish='+encodeURIComponent(helianaDishKey(dish))}>Приготовить в кухне →</Link>:<Link className="text-link" to="/systems">Включить Хелиану для готовки в кампании</Link>}
  </>}
 </div>;
}

// Heliana v2.01, PDF 143 and 152. Show the roll needed for this dish.
export function MealOutcomes({dc,tier}:{dc:number;tier:number}){
 const essence=helianaCookingTiers[tier];
 const limit=helianaMealQuirkCounts(13,essence).boons;
 const starts=[-13,-12,-8,-4,0,...[5,9,13].slice(0,limit)];
 return <dl className="recipe-reference-facts meal-outcomes">
  {starts.map((start,i)=>{
   const {flaws,boons}=helianaMealQuirkCounts(start,essence);
   const range=i===0?'до '+(dc+start)+' включительно':i===starts.length-1?'от '+(dc+start):(dc+start)+'–'+(dc+starts[i+1]-1);
   return <div key={start}><dt>Итог {range}</dt><dd>{flaws?(flaws===1?'1 изъян':flaws+' изъяна'):boons?(boons===1?'1 преимущество':boons+' преимущества'):'Без изъянов и преимуществ'}</dd></div>;
  })}
 </dl>;
}
