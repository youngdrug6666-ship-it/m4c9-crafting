import {inExample} from '../player/exampleMode';
import {abilities,useTrades,checkBonus,type Ability} from '../player/artisans';
import RuleHint from '../components/RuleHint';
import ReferenceTooltip from './ReferenceTooltip';
import {useLocation,useNavigationType} from 'react-router-dom';
import {createContext,useContext,useState,useLayoutEffect,useRef,type ReactNode} from 'react';
import {helianaCheckLabel} from '../data/helianaLabels';
import {helianaAllowsSpellcastingHarvest,helianaHarvestTiming,helianaHarvestSkills,helianaHarvestProcedure} from '../rulesets/helianaHarvesting';
import {profiles} from '../encyclopedia/anatomyStatus';
const order=['Хамунд','Хелиана','Кибблз'];
const orders=order.flatMap(first=>{const rest=order.filter(x=>x!==first);return [[first,...rest],[first,...rest.reverse()]]});
const guideViews=new Map<string,{choice:string;compare:boolean;scroll:number}>();
const channelDescriptions:Record<string,string>={'Хамунд':'Трофеи существа','Хелиана':'Части и эссенции','Кибблз':'Сырьё и добыча'};
const Active=createContext<string[]>([]);
export function Channel({name,children}:{name:string;children:ReactNode}){
 const active=useContext(Active);
 return <section data-single={active.length===1} className="book-channel" hidden={!active.includes(name)}>{children}</section>
}
export function Recommend({id,individual,hunt,heliana,essence,kibbles,children,hasTable}:{hasTable:boolean;children:ReactNode;id:string;individual:boolean;hunt:boolean;heliana:boolean;essence:boolean;kibbles:boolean}){
 const [priority,set]=useState(()=>{try{return inExample?0:Number(localStorage.getItem('m4c9:priority'))||0}catch{return 0}});
 const body=profiles[id];
 const likely=Object.values(body?.parts??{}).some(([s])=>s==='confirmed'||s==='plausible');
 const reasons=[individual?'индивидуальная таблица':null,hunt?'особая охота':heliana&&!['incorporeal','disperses','volatile'].includes(body?.body)&&(likely||essence)?likely?'есть основания для добычи частей':'проверьте условия сбора эссенции':null,kibbles&&body?.body!=='volatile'?body?.type==='humanoid'?'обыск снаряжения':body?.type==='plant'?'сбор с растения по разрешению мастера':'таблица для этого существа':null];
 const pick=(orders[priority]??order).find(x=>reasons[order.indexOf(x)]);
 const viewKey=useLocation().key+':'+id;
 const navigation=useNavigationType();
 const [last]=useState(()=>navigation==='POP'?guideViews.get(viewKey):undefined);
 const [choice,choose]=useState(last?.choice??''),[compare,toggle]=useState(last?.compare??false);
 const active=useRef({choice,compare});
 useLayoutEffect(()=>{active.current={choice,compare}},[choice,compare]);
 useLayoutEffect(()=>{
   const frame=last?requestAnimationFrame(()=>window.scrollTo(0,last.scroll)):undefined;
   return ()=>{
     if(frame!==undefined)cancelAnimationFrame(frame);
     guideViews.set(viewKey,{...active.current,scroll:window.scrollY});
     if(guideViews.size>40)guideViews.delete(guideViews.keys().next().value!);
   };
 },[viewKey,last]);
 const available=order.filter((_,i)=>[hasTable,hunt||heliana,kibbles][i]);
 const current=available.includes(choice)?choice:pick??available[0];
 return <><div className="book-nav" role="group" aria-label="Способ добычи">
 {available.map(name=><button type="button" className="book-switch" aria-pressed={!compare&&name===current} key={name} onClick={()=>{choose(name);toggle(false)}}><span>{name}{name===pick?' ★':''}</span><small>{channelDescriptions[name]}</small></button>)}
 {available.length>1&&<button type="button" className="book-switch" aria-pressed={compare} onClick={()=>toggle(!compare)}><span>Сравнить</span><small>{compare?'Вернуться к выбору':'Все способы'}</small></button>}</div>
 <details className="recommend"><summary>{pick?'Почему рекомендован способ «'+pick+'»':'Нет уверенного способа добычи · проверьте наличие тела и параметры'}</summary>
 <p>{!hasTable&&'Отдельной таблицы Хамунда в карточке нет. '}{pick&&pick+' — '+reasons[order.indexOf(pick)]+'. '}Порядок подсказок M4C9 можно менять. Это не правило книг и не разрешение на повторный сбор. Сначала подтвердите сохранность останков.</p>
 <p>Хамунд — трофеи конкретного существа. Хелиана — органы, блюда и эссенции для зачарования. Кибблз — сырьё и реагенты для ремесла. Для одного тела выберите один способ, чтобы не удвоить добычу. В одной кампании можно хранить запасы разных книг. Смотрите источник ингредиента в рецепте. Даже одноимённые эссенции несовместимы без отдельного решения мастера.</p>
 <select aria-label="Приоритет систем"  value={priority} onChange={e=>{set(+e.target.value);choose('');try{if(!inExample)localStorage.setItem('m4c9:priority',e.target.value)}catch{}}}>{orders.map((o,i)=><option value={i} key={i}>{o.join(' → ')}</option>)}</select></details><Active.Provider value={compare?available:[current]}>{children}</Active.Provider></>
}
export function CheckHelp({ability,skill}:{ability:string;skill:string}){
 const {prefs}=useTrades();
 const check=abilities.includes(ability as Ability)?checkBonus(prefs,ability as Ability,skill,skill==='кухонная утварь'?'cook':undefined):undefined;
 const text='Бросьте к20. Прибавьте модификатор характеристики «'+ability+'» и бонус мастерства при владении («'+skill+'»). Пример: 12 + 3 + 3 = 18. Не прибавляйте обычную характеристику навыка второй раз. Компетентность удваивает только бонус мастерства. При преимуществе берите больший из двух к20, при помехе — меньший. Вместе они отменяются.';
 return <span className="check-hint"><ReferenceTooltip titleButton label={ability+' ('+skill+')'}>{text}</ReferenceTooltip>{check?.bonus!==undefined&&<small> · {prefs.name} · 1к20 {check.bonus<0?'−':'+'} {Math.abs(check.bonus)}</small>}</span>
}
export function HelianaGuide({type,size,dc}:{type?:Parameters<typeof helianaHarvestProcedure>[0];size?:Parameters<typeof helianaHarvestProcedure>[1];dc?:number}){
 const skill=type?helianaCheckLabel(helianaHarvestSkills[type]):'навык по типу существа';
 const timing=size?helianaHarvestTiming(size):undefined;
 const [previous,setPrevious]=useState('');
 const prior=Number(previous);
 const high=dc!==undefined&&dc>=35;
 const medium=dc!==undefined&&dc>=30;
 const total=high?50:medium?32:27;
 return <><p className="check-formula">Оценщик и добытчик бросают по к20 один раз на весь список. К каждому броску прибавьте модификатор характеристики. При владении навыком добавьте бонус мастерства, при компетентности — удвоенный.</p>
 <div className="steps"><div>① Оценить<RuleHint term="Оценка"/><CheckHelp ability="Интеллект" skill={skill}/></div>
 <div>② Извлечь<RuleHint term="Извлечение"/><CheckHelp ability="Ловкость" skill={skill}/>{type&&helianaAllowsSpellcastingHarvest(type)&&<small>Можно заменить Ловкость заклинательной характеристикой.</small>}</div>
 <div>③ Сложить итоги<strong>Пример · {high?'25 + 25 = 50':medium?'17 + 15 = 32':'14 + 13 = 27'}</strong></div></div>
 {high&&<p>Пример для двух специалистов. Каждый выбросил 16, прибавил 4 за характеристику и 5 за владение. Это два результата по 25, ещё до помощи.</p>}
 {dc!==undefined&&<div className="action-row threshold"><label className="roll-field">Сумма СЛ предыдущих частей<input type="number" min="0" placeholder="0" value={previous} onChange={e=>setPrevious(e.target.value)}/></label>
 <span><ReferenceTooltip titleButton label="Накопительная СЛ">Каждая единица повышает порог на свою сложность. При СЛ 5 и 25 нужны итоги 5 и 30 соответственно. Поставьте самый важный компонент первым.</ReferenceTooltip>
 {Number.isSafeInteger(prior)&&prior>=0?<strong> {prior} + {dc} = {prior+dc} · {total>=prior+dc?'в примере хватает':'в примере не хватает'}</strong>:' Укажите целое число от нуля'}</span></div>}
 <p className="solo-check"><strong>{timing?timing.minutes+' мин':'Время зависит от размера'}</strong> · В одиночку обе проверки с <ReferenceTooltip titleButton label="помехой">Бросьте два к20 и возьмите меньший. При преимуществе берите больший. Если действуют оба, бросьте один к20.</ReferenceTooltip>. Собирайте несколько частей по порядку. Сумма должна покрыть СЛ этой части и всех предыдущих.</p>
 <details><summary>Помощь, сроки и расходники</summary><p>При СЛ 5, 5 и 30 пороги равны 5, 10 и 40. Суммы 35 хватит только на первые две части. {timing?'Помощников по размеру тела — до '+timing.helpers+'. ':''}Помощник с владением навыком или чертой «Знаток разделки» добавляет бонус мастерства, остальные — половину с округлением вниз. Начните в течение минуты после гибели (24 часа при связанной душе). Если опоздать или прервать процесс, компоненты испортятся.</p><p>При дополнительном правиле хранения расходники стоят по 1 зм за единицу СЛ каждой начатой части. Отдельно учитывайте указанные у трофея ёмкости и опасности.</p></details></>
}
export function KibblesGuide(){
 return <details><summary>Как использовать добычу Кибблза</summary>
 <p><RuleHint term="Реагент" inline/> входит в составы. Сверяйте разновидность и редкость с рецептом: лечебный и ядовитый реагенты не взаимозаменяемы. Покровы служат сырьём для обработки и изготовления снаряжения.</p>
 <p><RuleHint term="Эссенция" inline/> нужна для магического ремесла Кибблза. Не подставляйте вместо них эссенции Хелианы. Особый материал учитывайте только в рецепте, который допускает его свойства.</p></details>
}
