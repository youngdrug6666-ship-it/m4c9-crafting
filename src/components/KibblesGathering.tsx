import {expeditionChecks} from '../encyclopedia/kibblesAcquisition';
import {useMemo,useState} from 'react';
import {Link,useSearchParams} from 'react-router-dom';
import {useWorkspace} from '../storage/WorkspaceProvider';
import {expeditionBiomes,expeditionFind,expeditionTargets,expeditionKinds,ubiquitousMaterials,ubiquitousFind,type ExpeditionKind} from '../rulesets/kibblesGathering';
import {recordKibblesHarvest} from '../rulesets/kibblesRemains';

type Search = {roll:string;check:string;second:string;quantities:Record<string,string>};
const blank=():Search=>({roll:'',check:'',second:'',quantities:{}});

export default function KibblesGathering() {
  const [params]=useSearchParams();
  const {selected,state,saving,commit}=useWorkspace();
  const [kind,setKind]=useState<ExpeditionKind>(()=>params.get('kind')==='materials'?'materials':params.get('kind')==='hunting'?'hunting':'reagents');
  const biomes=expeditionBiomes(kind);
  const [biome,setBiome]=useState(()=>biomes.find(item=>item===params.get('biome'))??biomes[0]);
  const [mode,setMode]=useState<'stationary'|'travel'|'target'|'ubiquitous'>(()=>params.get('mode')==='ubiquitous'?'ubiquitous':'stationary');
  const [targetId,setTargetId]=useState(()=>params.get('material')??'');
  const travel=mode==='travel';
  const targets=useMemo(()=>mode==='target'?expeditionTargets(kind,biome):mode==='ubiquitous'?ubiquitousMaterials.map(row=>({...row,dc:8})):[],[mode,kind,biome]);
  const target=targets.find(row=>row.id===targetId);
  const [searches,setSearches]=useState([blank(),blank()]);
  const [id,setId]=useState(()=>crypto.randomUUID());
  const saved=state.campaigns.some(campaign=>campaign.history.some(operation=>operation.id===id));
  const results=(mode==='stationary'?searches:searches.slice(0,1)).map(search=>{
    const result=mode==='ubiquitous' ? ubiquitousFind(targetId) : mode==='target'
      ? target && {dc:target.dc,drops:[{...target,die:1,multiplier:1}],issue:undefined}
      : expeditionFind(kind,biome,Number(search.roll));
    const checks=[search.check,...(travel?[search.second]:[])];
    const validCheck=checks.every(value=>value.trim()&&Number.isFinite(Number(value)));
    const passed=result && result.dc!==null && validCheck && Math.min(...checks.map(Number))>=result.dc;
    const drops=passed ? result.drops.map(drop=>({...drop,rolled:drop.die===1?1:Number(search.quantities[drop.id])})) : [];
    const ready=!!result && !result.issue && (!result.drops.length || validCheck &&
      drops.every(drop=>Number.isInteger(drop.rolled)&&drop.rolled>=1&&drop.rolled<=drop.die));
    return {result,passed,drops,ready};
  });
  const ready=results.every(row=>row.ready);
  const loot=results.flatMap(row=>row.drops.map(drop=>({...drop,quantity:drop.rolled*drop.multiplier})));
  function update(index:number,patch:Partial<Search>) {
    setSearches(current=>current.map((row,i)=>i===index?{...row,...patch}:row));
  }
  return <section className="panel stack">
    <h2>Сбор и охота · Кибблз</h2>
    <p>За восемь часов целенаправленного сбора можно дважды бросить по таблице. При медленном переходе по дикой местности доступна одна попытка с помехой. {kind==='reagents'?'Проверка Мудрости. При наличии набора травника и владении им добавьте бонус мастерства.':kind==='materials'?'Проверка Силы, Ловкости или Мудрости. При владении Выживанием добавьте бонус мастерства.':'Проверка Ловкости или Мудрости. При владении Выживанием добавьте бонус мастерства.'}</p>
    <fieldset className="stack" disabled={saved||saving}>
      <legend>Вылазка</legend>
      <label className="roll-field">Занятие<select value={kind} onChange={event=>{
        const next=event.target.value as ExpeditionKind;
        const options=expeditionBiomes(next);
        setKind(next); if(!options.includes(biome)) setBiome(options[0]); setSearches([blank(),blank()]);setTargetId('');
      }}>{Object.entries(expeditionKinds).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
      <label className="roll-field">Биом<select value={biome} onChange={event=>{setBiome(event.target.value);setSearches([blank(),blank()]);setTargetId('');}}>
        {biomes.map(item=><option key={item}>{item}</option>)}
      </select></label>
      <p>{expeditionChecks[kind]}</p>
      <label className="roll-field">Способ поиска<select value={mode} onChange={event=>{
        setMode(event.target.value as typeof mode);setSearches([blank(),blank()]);setTargetId('');
      }}>
        <option value="stationary">Восемь часов сбора · две случайные находки</option>
        <option value="travel">Медленный переход · одна попытка с помехой</option>
        <option value="ubiquitous">Восемь часов сбора · 1к12 повсеместного ресурса</option>
        <option value="target">Восемь часов поиска одного ресурса</option>
      </select></label>
      {(mode==='target'||mode==='ubiquitous') && <label className="roll-field">Подходящий ресурс<select value={targetId} onChange={event=>{
        const id=event.target.value;setSearches([blank(),blank()]);setTargetId(id);
      }}>
        <option value="">Выберите ресурс</option>
        {targets.map(row=><option key={row.id} value={row.id}>{row.name} · СЛ {row.dc}</option>)}
      </select></label>}
      {results.map(({result,passed,drops},index)=><div className="workshop-need" key={index}>
        <h3>Попытка {index+1}</h3>
        {(mode==='stationary'||travel)&&<><label className="roll-field">Результат к100<input type="number" min="1" max="100" value={searches[index].roll} onChange={event=>update(index,{roll:event.target.value,quantities:{}})}/></label>
        <button className="quiet-button" onClick={()=>update(index,{roll:String(1+Math.floor(Math.random()*100)),quantities:{}})}>Бросить к100</button></>}
        {!!result?.drops.length && <>
          {result.drops.map(drop=><Link className="ref-link" key={drop.id} to={'/materials?entry='+drop.id}>{drop.name}</Link>)}
          <label className="roll-field">Итог проверки · СЛ {result.dc}<input type="number" value={searches[index].check} onChange={event=>update(index,{check:event.target.value})}/></label>
          {travel && <label className="roll-field">Второй итог с помехой<input type="number" value={searches[index].second} onChange={event=>update(index,{second:event.target.value})}/></label>}
          {passed && drops.map(drop=><div key={drop.id}>
            {drop.die>1 && <label className="roll-field">{drop.name} · 1к{drop.die}{drop.multiplier>1?' × '+drop.multiplier:''}
              <input type="number" min="1" max={drop.die} value={searches[index].quantities[drop.id]??''}
                onChange={event=>update(index,{quantities:{...searches[index].quantities,[drop.id]:event.target.value}})}/>
            </label>}
            {drop.die>1 && <button className="quiet-button" onClick={()=>update(index,{quantities:{
              ...searches[index].quantities,[drop.id]:String(1+Math.floor(Math.random()*drop.die)),
            }})}>Бросить к{drop.die}</button>}
            {drop.rolled>0 && <p>{drop.name} · {drop.rolled*drop.multiplier} шт.</p>}
          </div>)}
        </>}
        {result && !result.drops.length && <p>{result.issue??'Ничего не найдено.'}</p>}
      </div>)}
    </fieldset>
    {!selected && <p>Выберите кампанию, чтобы записать добычу.</p>}
    <div className="action-row">
      <button className="action-button" disabled={!selected||!ready||saved||saving} onClick={()=>{
        if(selected) void commit(current=>recordKibblesHarvest(current,selected.id,id,'kibbles-gather-'+kind,
          expeditionKinds[kind]+' · '+biome,'8 часов',new Date().toISOString(),loot));
      }}>{saved?'Сбор сохранён':'Подтвердить сбор'}</button>
      {saved && <button className="quiet-button" onClick={()=>{setSearches([blank(),blank()]);setTargetId('');setId(crypto.randomUUID());}}>Новая вылазка</button>}
    </div>
  </section>;
}
