import ReferenceTooltip from './ReferenceTooltip';
import {createContext,useContext,useState,type ReactNode} from 'react';
import {helianaCheckLabel} from '../data/helianaLabels';
import {helianaHarvestProcedure} from '../rulesets/helianaHarvesting';
import {profiles} from '../encyclopedia/anatomyStatus';
const order=['Хамунд','Хелиана','Кибблз'];
const orders=order.flatMap(first=>{const rest=order.filter(x=>x!==first);return [[first,...rest],[first,...rest.reverse()]]});
const Active=createContext<string[]>([]);
export function Channel({name,children}:{name:string;children:ReactNode}){
 const active=useContext(Active);
 return <section data-single={active.length===1} className="book-channel" hidden={!active.includes(name)}>{children}</section>
}
export function Recommend({id,individual,hunt,heliana,essence,kibbles,children,hasTable}:{hasTable:boolean;children:ReactNode;id:string;individual:boolean;hunt:boolean;heliana:boolean;essence:boolean;kibbles:boolean}){
 const [priority,set]=useState(()=>{try{return Number(localStorage.getItem('m4c9:priority'))||0}catch{return 0}});
 const body=profiles[id];
 const likely=Object.values(body?.parts??{}).some(([s])=>s==='confirmed'||s==='plausible');
 const reasons=[individual?'индивидуальная таблица':null,hunt?'особая охота':heliana&&!['incorporeal','disperses','volatile'].includes(body?.body)&&(likely||essence)?likely?'есть основания для добычи частей':'проверьте условия сбора эссенции':null,kibbles&&body?.body!=='volatile'?body?.type==='humanoid'?'обыск снаряжения':body?.type==='plant'?'сбор с растения по разрешению мастера':'таблица для этого существа':null];
 const pick=(orders[priority]??order).find(x=>reasons[order.indexOf(x)]);
 const [choice,choose]=useState(''),[compare,toggle]=useState(false);
 const available=order.filter((_,i)=>[hasTable,hunt||heliana,kibbles][i]);
 const current=available.includes(choice)?choice:pick??available[0];
 return <><div className="book-nav" role="group" aria-label="Способ добычи">
 {available.map(name=><button type="button" className="book-switch" aria-pressed={!compare&&name===current} key={name} onClick={()=>{choose(name);toggle(false)}}>{name}{name===pick?' ★':''}</button>)}
 {available.length>1&&<button type="button" className="book-switch" aria-pressed={compare} onClick={()=>toggle(!compare)}>Сравнить</button>}</div>
 <details className="recommend"><summary>{pick?'Рекомендация · '+pick:'Нет уверенного способа добычи · проверьте наличие тела и параметры'}</summary>
 <p>{!hasTable&&'Отдельной таблицы Хамунда в карточке нет. '}{pick&&pick+' — '+reasons[order.indexOf(pick)]+'. '}Порядок подсказок M4C9 можно менять. Это не правило книг и не разрешение на повторный сбор. Сначала подтвердите сохранность останков.</p>
 <select aria-label="Приоритет систем" value={priority} onChange={e=>{set(+e.target.value);choose('');try{localStorage.setItem('m4c9:priority',e.target.value)}catch{}}}>{orders.map((o,i)=><option value={i} key={i}>{o.join(' → ')}</option>)}</select></details><Active.Provider value={compare?available:[current]}>{children}</Active.Provider></>
}
export function CheckHelp({ability,skill}:{ability:string;skill:string}){
 const text='к20 + модификатор указанной характеристики + бонус мастерства при владении. Пример: 12 + 3 + 2 = 17. Не прибавляйте обычную характеристику навыка второй раз. Компетентность удваивает только бонус мастерства. При преимуществе берите больший из двух к20, при помехе — меньший. Вместе они отменяются.';
 return <span className="check-hint"><ReferenceTooltip titleButton label={ability+' ('+skill+')'}>{text}</ReferenceTooltip></span>
}
export function HelianaGuide({type,size}:{type:Parameters<typeof helianaHarvestProcedure>[0];size:Parameters<typeof helianaHarvestProcedure>[1]}){
 const p=helianaHarvestProcedure(type,size,false);
 const skill=helianaCheckLabel(p.assessment.skill);
 return <><p className="check-formula">Каждый бросок · к20 + модификатор + бонус мастерства при владении навыком.</p><div className="steps"><div>① Оценить<CheckHelp ability="Интеллект" skill={skill}/></div>
 <div>② Извлечь<CheckHelp ability="Ловкость" skill={skill}/>{p.carving.allowsSpellcastingAbility&&<small>Можно использовать заклинательную характеристику.</small>}</div>
 <div>③ Сложить итоги<strong title="18 + 17 = 35. Если предыдущая часть стоит 10, то для следующей со СЛ 30 нужно уже 40.">Например, 18 + 17 = 35</strong></div></div>
 <p>{p.minutes} мин · В одиночку обе проверки с помехой. Сначала берите важные части. Сумма проверок должна покрыть сумму их сложностей.</p>
 <details><summary>Частичный успех и помощь</summary><p>Например, при СЛ 5, 5 и 30 пороги равны 5, 10 и 40. Суммы 35 хватит только на первые две части. Помощников по размеру тела — до {p.helpers}. Владеющий навыком добавляет бонус мастерства, остальные — половину с округлением вниз. Начните не позднее минуты после гибели (24 часа при связанной душе). Если опоздать или прервать процесс, компоненты испортятся.</p></details></>
}
export function KibblesGuide(){
 return <details><summary>Как использовать добычу Кибблза</summary>
 <p>Реагенты идут в составы. Сверяйте разновидность и редкость с рецептом: лечебный и ядовитый реагенты не взаимозаменяемы. Покровы служат сырьём для обработки и изготовления снаряжения.</p>
 <p>Эссенции используются в магическом ремесле Кибблза. Не подставляйте вместо них эссенции Хелианы. Особый материал учитывайте только в рецепте, который допускает его свойства.</p></details>
}
