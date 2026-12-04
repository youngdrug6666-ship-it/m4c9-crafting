import {useState} from 'react';
import {Link} from 'react-router-dom';
import CampaignPicker from '../components/CampaignPicker';
import CharacterStock from '../components/CharacterStock';
import {useWorkspace} from '../storage/WorkspaceProvider';
import type {CampaignInventory} from '../types/catalog';

function CampaignRow({campaign,active}: {campaign:CampaignInventory;active:boolean}) {
  const {commit,saving}=useWorkspace();
  const [name,setName]=useState(campaign.name);
  const [deleting,setDeleting]=useState(false);
  const [confirmation,setConfirmation]=useState('');
  return <section className="panel stack">
    <h2>{campaign.name}</h2>
    <p>{active?'Активная кампания · ':''}{campaign.characters?.length??0} персонажей · {campaign.entries.length} позиций в общем запасе</p>
    <div className="action-row">
      {!active&&!campaign.archived&&<button className="action-button" disabled={saving}
        onClick={()=>void commit(current=>({...current,selectedCampaignId:campaign.id}))}>Выбрать</button>}
      <button className="quiet-button" disabled={saving} onClick={()=>void commit(current=>({
        ...current, selectedCampaignId:current.selectedCampaignId===campaign.id?undefined:current.selectedCampaignId,
        campaigns:current.campaigns.map(row=>row.id===campaign.id?{...row,archived:row.archived?undefined:true}:row),
      }))}>{campaign.archived?'Вернуть из архива':'В архив'}</button>
    </div>
    <details><summary>Переименовать или удалить</summary>
      <form className="action-row" onSubmit={event=>{
        event.preventDefault();
        const renamed=name.trim();
        if(renamed) void commit(current=>({...current,campaigns:current.campaigns.map(row=>row.id===campaign.id?{...row,name:renamed}:row)}));
      }}>
        <label className="roll-field">Название<input value={name} onChange={event=>setName(event.target.value)} maxLength={100} required/></label>
        <button className="quiet-button" disabled={saving||!name.trim()||name.trim()===campaign.name}>Сохранить название</button>
      </form>
      {deleting ? <div className="stack">
        <p>Удаление уберёт запасы, персонажей и историю этой кампании. Сохраните копию, если хотите восстановить их позже.</p>
        <Link className="ref-link" to="/library">Резервное копирование</Link>
        <label className="roll-field">Введите название кампании<input value={confirmation} onChange={event=>setConfirmation(event.target.value)}/></label>
        <div className="action-row">
          <button className="danger-button" disabled={saving||confirmation!==campaign.name} onClick={()=>void commit(current=>{
            if (!current.campaigns.some(row=>row.id===campaign.id && row.name===confirmation)) return current;
            return {...current, selectedCampaignId:current.selectedCampaignId===campaign.id?undefined:current.selectedCampaignId,
              campaigns:current.campaigns.filter(row=>row.id!==campaign.id)};
          })}>Удалить кампанию</button>
          <button className="quiet-button" onClick={()=>{setDeleting(false);setConfirmation('');}}>Отмена</button>
        </div>
      </div> : <button className="quiet-button" onClick={()=>setDeleting(true)}>Начать удаление</button>}
    </details>
  </section>;
}

export default function CampaignsPage() {
  const {state,selected}=useWorkspace();
  const archived=state.campaigns.filter(row=>row.archived);
  return <div className="page stack">
    <h1>Кампании и персонажи</h1>
    <CampaignPicker/>
    <div className="action-row">
      <Link className="quiet-button" to="/inventory">Запасы и история</Link>
      <Link className="quiet-button" to="/systems">Игровые системы</Link>
      <Link className="quiet-button" to="/library">Резервное копирование</Link>
    </div>
    <CharacterStock key={selected?.id}/>
    {state.campaigns.filter(row=>!row.archived).map(row=><CampaignRow key={row.id} campaign={row} active={row.id===selected?.id}/>)}
    {archived.length>0&&<details className="stack"><summary>Архив · {archived.length}</summary>
      {archived.map(row=><CampaignRow key={row.id} campaign={row} active={false}/>)}
    </details>}
  </div>;
}
