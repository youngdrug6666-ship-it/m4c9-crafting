import {resolveHelianaCraftQuirks} from '../rulesets/helianaCraftQuirks';
import KibblesHarvestReference from '../components/KibblesHarvestReference';
import HarvestReference,{HelianaHarvestSkillTable,HelianaHarvestTimingTable} from '../components/HarvestReference';
import {useLocation,useSearchParams} from 'react-router-dom';
import {harvestRuleReferences as rules} from '../encyclopedia/harvestReferences';
import {playerSourceName} from '../player/catalog';
import ReferenceTooltip from '../components/ReferenceTooltip';
import HarvestFlow from '../components/HarvestFlow';
export default function ReferenceRulesPage(){
 const [params,setParams]=useSearchParams();const location=useLocation();
 const requested=params.get('source');const anchor=location.hash.slice(1);
 const heliana=requested==='heliana-en-v2';
 const kibbles=requested==='kibbles-ru';
 const rule=requested?rules.find(rule=>rule.bookId===requested):anchor?rules.find(rule=>rule.id===anchor):rules[0];
 return <div className="page encyclopedia-detail"><p className="eyebrow gold">Справочник</p><h1 className="page-title">Добыча и ремесло</h1>
  <label className="reference-variant">Источник<select value={heliana||kibbles?requested:rule?.bookId??''} onChange={event=>setParams({source:event.target.value})}><option value="" disabled>Выберите источник</option>{rules.map(row=><option key={row.id} value={row.bookId}>{playerSourceName(row.bookId)}</option>)}<option value="heliana-en-v2">{playerSourceName("heliana-en-v2")}</option><option value="kibbles-ru">{playerSourceName("kibbles-ru")}</option></select></label>
  {(rule||heliana||kibbles)&&<HarvestFlow system={heliana?'heliana':kibbles?'kibbles':'hamund'}/>}
  {(rule||heliana||kibbles)&&<details key={requested} className="panel craft-rule-guide">
   <summary>Изготовление · сроки, проверки и неудачи</summary>
   {heliana?<HelianaCraftGuide/>:kibbles?<KibblesCraftGuide/>:<HamundCraftGuide third={rule?.bookId==='hamund-v3-ru'}/>}
  </details>}
  {heliana&&<section className="panel reference-rule-page"><h2>{playerSourceName("heliana-en-v2")}</h2><HarvestReference bookId="heliana-en-v2"/><HelianaHarvestTimingTable/><HelianaHarvestSkillTable/></section>}
  {kibbles&&<KibblesHarvestReference/>}
  {!rule&&!heliana&&!kibbles&&<p className="reference-hold">Правила выбранного источника пока не подключены к справочнику.</p>}
  {rule&&<section className="panel reference-rule-page" id={rule.id}>
   <h2>{playerSourceName(rule.bookId)}</h2><p>{rule.summary}</p>
   <h3>Оценка и проверка</h3><ul className="reference-conditions">{[...rule.checks,...rule.proficiency].map(text=><li key={text}>{text}</li>)}</ul>
   <h3>Инструменты</h3><ul className="reference-conditions">{rule.tools.map(text=><li key={text}>{text}</li>)}</ul>
   <dl className="recipe-reference-facts"><div><dt>Сложность <ReferenceTooltip label="СЛ">СЛ — целевой результат проверки. Условия и применимые модификаторы задаёт выбранная книжная система.</ReferenceTooltip></dt><dd>{rule.difficulty}</dd></div>
    <div><dt>Время</dt><dd>{rule.duration}</dd></div><div><dt>Результат</dt><dd>{rule.outcome}</dd></div><div><dt>Неудача</dt><dd>{rule.failure}</dd></div></dl>
   <h3>Особые условия</h3><ul className="reference-conditions">{[...rule.restrictions,...rule.supplies].map(text=><li key={text}>{text}</li>)}</ul>
   {!!rule.tableValues?.length&&<><h3>Цена и вес добычи</h3><ul className="reference-conditions">{rule.tableValues.map(text=><li key={text}>{text}</li>)}</ul></>}
  </section>}
 </div>;
}

function HamundCraftGuide({third}:{third:boolean}){
 return <>
  <p>Выберите профессию из рецепта. Проверьте владение инструментами, наличие помещения и оборудования, количество компонентов и особые условия. Если мастер разрешил дополнительное правило мастерства, сверьте ещё и бонус мастерства.</p>
  <p>Редкость определяет затраты и число рабочих недель. {third?'Для зелий, свитков и других отмеченных расходуемых предметов':'Для зелий и свитков'} время и стоимость уменьшаются вдвое. В карточке показан результат расчёта. Повторно делить его не нужно.</p>
  <p>Общей СЛ изготовления, числа часов в неделе и универсальной потери компонентов при неудаче нет. Следуйте условиям конкретного предмета. СЛ разделки относится только к получению добычи.</p>
 </>;
}
function KibblesCraftGuide(){
 return <>
  <p>В рецепте найдите инструмент или навык, СЛ и требуемое число успехов. Сверьте категории и редкость ингредиентов. Эссенции и реагенты разных видов не заменяют друг друга без указания рецепта.</p>
  <p>Одна проверка занимает два часа. Итог не ниже СЛ даёт два часа прогресса и прерывает серию провалов. Неудача тратит время. Три провала подряд прекращают работу с потерей материалов.</p>
  <p>Например, для Кольца хождения по воде нужны четыре успеха при СЛ 14. Без провалов это восемь часов. С одной неудачей до завершения получится десять часов.</p>
 </>;
}
function HelianaCraftGuide(){
 const dc=15;
 const thresholds=[2,3,7,11,15,20,24,28];
 return <>
  <p>Для изготовления основы проверьте инструмент, сырьё и время. Для зачарования выберите вариант рецепта, подходящую основу, компоненты и эссенцию, если она требуется. При совмещении возьмите больший срок и оцените две проверки отдельно.</p>
  <h3>Пример для основы со СЛ {dc}</h3>
  <dl className="recipe-reference-facts">{thresholds.map((total,i)=>{
   const outcome=resolveHelianaCraftQuirks(total,dc,{kind:'manufacturing'});
   const upper=thresholds[i+1];
   const range=i===0?'до '+total+' включительно':upper?total+'–'+(upper-1):'от '+total;
   return <div key={total}><dt>Итог {range}</dt><dd>{outcome.status==='destroyed'?'Изделие уничтожено':outcome.flaws?'Изъяны · '+outcome.flaws:outcome.boons?'Преимущества · '+outcome.boons:'Без изъянов и преимуществ'}</dd></div>;
  })}</dl>
  <p>Вычтите СЛ из итога своей проверки. При той же разнице результат для основы такой же. При зачаровании число преимуществ дополнительно ограничено эссенцией. Для блюд действует отдельная таблица кулинарии.</p>
 </>;
}
