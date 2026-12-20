import {BaseBenefit,TradeNote,readSettings} from './Trades';
import {Link} from 'react-router-dom';
import {baseTrades,baseUses,tailoringReference,type BaseFormula} from '../encyclopedia/kibblesBaseFormulas';
import type {PlayerRecord} from '../player/catalog';

export function KibblesBaseReferences({entry,records,showFormula=false}:{showFormula?:boolean;entry:PlayerRecord;records:readonly PlayerRecord[]}){
 const formulas=entry.baseFormulas??[];
 const trade=formulas.length?baseTrades[formulas[0].page]:undefined;
 const cut=entry.gemCutting;
 const comparison=entry.source==='kibbles-ru'&&tailoringReference(entry.id,entry.name)?.base;
 const available=new Set(records.filter(r=>r.section==='materials'&&r.source==='kibbles-ru').map(r=>r.id));
 return <>
  {(comparison||entry.componentGuide?.valuation)&&<details key={entry.id}>
   <summary>Как повысить стоимость основы{comparison?' · Портняжное дело':''}</summary>
   {comparison&&<p>Обычная основа стоит {comparison.price} {comparison.currency} и не подходит по цене. Для сравнения, на неё нужны {comparison.parts.map(p=>p.name+' × '+p.quantity).join(', ')}. Инструменты ткача, Ловкость, СЛ {comparison.dc}, успешных проверок — {comparison.checks}.</p>}
   <p>Согласуйте применимость отделки и итоговую стоимость с мастером до начала работы. Требования к виду, цвету и свойствам предмета сохраняются.</p>
   <ul className="formula-parts">
    <li>Инкрустация. За каждый драгоценный камень увеличьте СЛ на 1 и прибавьте к цене вещи стоимость камня.</li>
    <li>Позолота. Нужны 10 золотых обрезков. СЛ увеличивается на 2, стоимость — на 20 зм.</li>
    <li>Тонкая работа. До начала работы можно повысить СЛ или увеличить время изготовления, либо сделать и то и другое. Для оценки сложите стоимость материалов с учётом множителя риска и оплату всех проверок по таблице труда.</li>
   </ul>
   {entry.componentGuide?.swordExample&&<p>Пример из книги. Длинный меч за 15 зм с камнем за 985 зм стоит 1 000 зм. Инкрустация повышает СЛ на 1. Вместо этого автор предлагает пять проверок СЛ 20.</p>}
  </details>}
  {trade&&<details key={entry.id+String(showFormula)} open={showFormula}>
   <summary>Как изготовить · {trade[0]}</summary>
   <p>Проверка каждые 2 часа. К к20 прибавьте модификатор Ловкости и бонус мастерства при владении инструментами {trade[1]}. При провале прогресс не растёт. Три провала подряд означают потерю материалов и провал изготовления.</p>
   {formulas[0].page===131&&<p>Для работы со стеклом обычно требуется мощный источник тепла, например специальная печь, кузница или магический источник. Стеклянная заготовка стоит 1 см.</p>}
   {formulas[0].page===133&&<p>Рулон ткани стоит 1 см, катушка ниток — 1 мм. Чтобы соткать один рулон, возьмите одну единицу сырого хлопка или сырой шерсти и пройдите одну проверку Ловкости с инструментами ткача, СЛ 8. На каждый рулон потребуется ещё минимум 2 часа.</p>}
   {formulas[0].page===130&&<p>Цены материалов за единицу — дублёная кожа 3 зм, обрезки кожи 1 см, пряжка 2 см.</p>}
   {readSettings().enabled&&<TradeNote recipe={entry} prefs={readSettings()}/>}
   {formulas.map((f:BaseFormula)=><div key={f.name}>
    <strong>{f.name}{f.count>1?' × '+f.count:''} · {f.price.toLocaleString('ru-RU')} {f.currency??'зм'}</strong>
    <p>СЛ {f.dc} · успешных проверок {f.checks} · минимум {f.checks*2} ч</p>
    <BaseBenefit name={f.name} checks={f.checks}/>
    <ul>{f.parts.map(p=><li key={p.name}>{p.id&&available.has(p.id)?
     <Link className="text-link" to={'/materials?entry='+encodeURIComponent(p.id)}>{p.name}</Link>:p.name} × {p.quantity}</li>)}</ul>
   </div>)}
   <small>Цена относится к готовому результату. Проверки и расход этих материалов учитывайте за игровым столом.</small>
  </details>}
  {cut&&<details><summary>Огранка камня · Ювелирное дело</summary>
   <p>Понадобятся один необработанный камень и две успешные проверки Ловкости с инструментами ювелира. Простая огранка — СЛ 14, стоимость × 1,25. Экзотическая — СЛ 18, стоимость × 1,5.</p>
   <p>Пример простой огранки за один камень — необработанный {cut.raw} за {cut.simpleInput} зм даёт результат за {cut.target} зм. Рецепт требует {cut.minimum?'не менее':'ровно'} {cut.target} зм за штуку. Огранка не меняет вид камня.</p>
   {cut.batches.map(count=><p key={count}>Для рецепта на {count} шт. при простой огранке потребуется {count} необработанных камней общей стоимостью {cut.minimum?'от ':''}{(count*cut.simpleInput).toLocaleString('ru-RU')} зм. Каждый камень должен соответствовать цене за штуку. Без провалов — {count*2} проверок, минимум {count*4} ч.</p>)}
   <p>Добычу исходного камня определяет мастер. При провале на 5 и более камень раскалывается и теряется. Повторно гранить камень нельзя.</p>
  </details>}
 </>;
}

const inkRecipes=new Set(['d4cc875a9bc6','ae974aab66f7','1180f925869f','c3198e5ecca8','ad39103a098b'].map(id=>'kibbles-alchemy-'+id));
export function kibblesApplications(entry:PlayerRecord,records:readonly PlayerRecord[]){
 if(entry.source!=='kibbles-ru'||entry.section!=='materials')return;
 const materials=records.filter(r=>r.section==='materials'&&r.source===entry.source);
 const ids=new Set(materials.map(r=>r.id));
 const uses=baseUses(entry.id).filter(r=>ids.has(r.id));
 const outputs=entry.magicSource?.outputs.filter(p=>ids.has(p.id))??[];
 const inks=materials.filter(r=>r.magicSource?.inkOptions?.some(p=>p.id===entry.id));
 const inkUses=inks.length?records.filter(r=>r.section==='recipes'&&r.source===entry.source&&inkRecipes.has(r.id)
  &&r.ingredients?.some(i=>inks.some(ink=>ink.id===i.id)&&i.quantity===1)):[];
 if(!uses.length&&!outputs.length&&!inks.length)return;
 return <>
  {!!outputs.length&&<details><summary>Для каких эссенций подходит</summary>
   <p>Расход на одну эссенцию. Откройте её карточку, чтобы увидеть полный состав.</p>
   {outputs.map(p=><Link className="ref-link" key={p.id} to={'/materials?entry='+encodeURIComponent(p.id)}>{p.name} · нужно {p.quantity} шт.</Link>)}
  </details>}
  {!!inks.length&&<details><summary>Магические чернила</summary>
   <p>Этот реагент подходит на место алхимического реагента той же редкости только в рецептах чернил. Выбор делается вручную.</p>
   {inkUses.map(r=><Link className="ref-link" key={r.id} to={'/recipes?entry='+encodeURIComponent(r.id)}>{r.name} · нужно 1 шт.</Link>)}
   {inks.map(p=><Link className="ref-link" key={p.id} to={'/materials?entry='+encodeURIComponent(p.id)}>{p.name} · варианты реагента</Link>)}
  </details>}
  {!!uses.length&&<details><summary>Что можно изготовить вручную</summary>
   {uses.map(r=><Link className="ref-link" key={r.id+':'+r.product} to={'/materials?entry='+encodeURIComponent(r.id)}>
     {r.product===r.name?r.name:r.product+' · '+r.name} · расход {r.quantity} шт.
   </Link>)}
  </details>}
 </>;
}
