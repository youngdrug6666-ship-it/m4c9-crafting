import {ranked} from '../encyclopedia/search';
import { Link } from 'react-router-dom';
import type {ComponentOffer} from './HelianaTrade';
import {useEffect,useState} from 'react';
import {loadPlayerCatalog, type PlayerRecord} from '../player/catalog';
import {useWorkspace} from '../storage/WorkspaceProvider';
import {lineKey} from '../features/engine';
import {recordMaterialTrade} from '../features/materialTrade';

const rules: Record<string,string> = {'hamund-v1-ru':'hamund-v1','hamund-v2-ru':'hamund-v2','hamund-v3-ru':'hamund-v3','heliana-en-v2':'heliana','kibbles-ru':'kibbles'};

export default function MaterialTrade({offer,materialId,initialQuantity,returnRecipe}: {offer?:ComponentOffer;materialId?:string;initialQuantity?:string;returnRecipe?:string}) {
  const {selected,commit,saving} = useWorkspace();
  const [direction,setDirection] = useState<'buy'|'sell'>(materialId?'buy':'sell');
  const [records,setRecords] = useState<PlayerRecord[]>([]);
  const [query,setQuery] = useState('');
  const [key,setKey] = useState(materialId??'');
  const [amount,setAmount] = useState(()=>initialQuantity && Number.isFinite(Number(initialQuantity)) && Number(initialQuantity)>0 ? initialQuantity : '1');
  const [price,setPrice] = useState('');
  const [message,setMessage] = useState('');
  const [operation,setOperation] = useState(()=>crypto.randomUUID());
  useEffect(()=>{
    if(direction!=='buy' && !offer) return;
    let active=true;
    loadPlayerCatalog().then(result=>{
      if (active) {
        setRecords(result.records.filter(row=>row.section==='materials'&&row.unit&&rules[row.source]));
        setMessage(result.errors.join(' '));
      }
    }).catch(()=>{if(active)setMessage('Не удалось загрузить каталог материалов.');});
    return ()=>{active=false;};
  },[direction,offer]);
  const candidates = direction==='sell' ? (selected?.entries??[]).filter(row=>row.quantity>0).map(row=>({
    key:lineKey(row),material:row,label:(row.materialName??'Материал')+(row.instance?' · отдельный экземпляр':''),quantity:row.quantity,
  })) : records.map(row=>({
    key:row.id,label:row.name,quantity:undefined,
    material:{materialId:row.id,materialName:row.name,ruleSetId:rules[row.source],sourceBookId:row.source,unit:row.unit!},
  }));
  const chosen=candidates.find(row=>row.key===key);
  const catalogMaterial = chosen && records.find(row=>row.id===chosen.material.materialId);
  const tradeKind = catalogMaterial?.id.startsWith('heliana:essence:')
    ? catalogMaterial.id.split(':').at(-1)
    : catalogMaterial?.facts?.find(fact=>fact.label==='Сложность добычи')?.value.match(/^СЛ (\d+)$/)?.[1];
  const suggested = offer && chosen?.material.sourceBookId === 'heliana-en-v2' && tradeKind === offer.component &&
    (!offer.demand || offer.demand === catalogMaterial?.creatureType) ? offer[direction] : undefined;
  const visible=ranked<typeof candidates[number]>(candidates,query,row=>[row.label]);
  const options=(direction==='buy'&&!query.trim()?[]:visible).slice(0,100);
  if(chosen&&!options.some(r=>r.key===key))options.push(chosen);
  const individual = direction==='sell' && !!(chosen?.material && 'instance' in chosen.material && chosen.material.instance);
  const quantity=individual?1:Number(amount), gp=Number(price);
  const valid=chosen && Number.isFinite(quantity)&&quantity>0&&price.trim()&&Number.isFinite(gp)&&gp>=0
    &&(chosen.quantity===undefined || quantity<=chosen.quantity);
  return <section className="panel stack">
    <h2>Сделка с материалами</h2>
    {returnRecipe && <Link className="text-link" to={'/recipes?entry='+encodeURIComponent(returnRecipe)}>Вернуться к рецепту</Link>}
    <p>Введите согласованную цену. Подтверждение изменяет запас и добавляет запись в историю. Расчёты монет ведёт мастер.</p>
    <form className="stack" onSubmit={async event=>{
      event.preventDefault();
      if(!valid || !selected || saving) return;
      const ok=await commit(current=>recordMaterialTrade(current,selected.id,operation,direction,chosen.material,quantity,gp,new Date().toISOString()));
      if(ok){setMessage('Сделка записана в историю.');setKey('');setOperation(crypto.randomUUID());}
    }}>
      <label className="roll-field">Действие<select value={direction} onChange={e=>{setDirection(e.target.value==='buy'?'buy':'sell');setKey('');setMessage('');}}>
        <option value="sell">Продать из общего запаса</option><option value="buy">Купить материал</option>
      </select></label>
      <label className="roll-field">Найти материал<input type="search" value={query} onChange={e=>setQuery(e.target.value)}/></label>
      <label className="roll-field">Материал или предмет<select value={key} onChange={e=>setKey(e.target.value)} required>
        <option value="">Выберите материал</option>
        {options.map(row=><option key={row.key} value={row.key}>{row.label} · {row.material.unit}{row.quantity===undefined?'':' · в запасе '+row.quantity}</option>)}
      </select></label>
      <label className="roll-field">Количество<input type="number" step="any" min="0" value={individual?'1':amount} disabled={individual} onChange={e=>setAmount(e.target.value)} required/></label>
      <label className="roll-field">Согласованная цена единицы (зм)<input type="number" step="any" min="0" value={price} onChange={e=>setPrice(e.target.value)} required/></label>
      {suggested !== undefined && <button type="button" className="quiet-button" onClick={()=>setPrice(String(suggested))}>
        Подставить предложение Хелианы · {suggested.toLocaleString('ru-RU')} зм за единицу
      </button>}
      {valid && <p>Итог сделки: {(quantity*gp).toLocaleString('ru-RU',{maximumFractionDigits:3})} зм</p>}
      {!selected && <p>Выберите кампанию для записи сделки.</p>}
      <button className="action-button" disabled={!valid || !selected || saving}>Подтвердить сделку</button>
    </form>
    {message && <p role="status">{message}</p>}
  </section>;
}
