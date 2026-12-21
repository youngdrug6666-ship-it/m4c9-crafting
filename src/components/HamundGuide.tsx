import {Link} from 'react-router-dom';
import {useState} from 'react';
import {type PlayerRecord} from '../player/catalog';
import {creatureHarvestOptions,sizeLabels} from '../player/creatureHarvestOptions';
import {CheckHelp} from './FieldGuide';
import HarvestReference from './HarvestReference';
import {helianaCreatureTypeLabel} from '../data/helianaLabels';

export function hamundMethod(m:PlayerRecord,donor:PlayerRecord){
 if(m.harvest?.dc===null)return m.harvest.difficultyCondition==='Без проверки'?'none':'master';
 if(m.harvest?.supplies==='Духовная бумага')return 'paper';
 if(donor.creatureContext&&!donor.creatureType)return 'template';
 return 'normal';
}
export default function HamundGuide({entry,donor}:{entry:PlayerRecord;donor:PlayerRecord}){
 const method=hamundMethod(entry,donor);
 const [type,pick]=useState(''),[size,resize]=useState('');
 return <div><Link className="text-link" to={'/monsters?entry='+encodeURIComponent(donor.id)}>{donor.name}</Link>
 {method==='none'?<p>По таблице этого существа проверка не нужна. Учитывайте отдельные условия трофея.</p>:
 method==='master'?<p>Фиксированной СЛ нет. Для получения трофея требуется разрешение мастера. Проверьте место гибели и условия в карточке.</p>:
 method==='paper'?<p>Отдельная проверка · <CheckHelp ability="Мудрость" skill="Религия"/> · СЛ {entry.harvest?.dc}. Начните в течение минуты после гибели. Сбор занимает 10 минут. Чистый лист духовной бумаги расходуется при успехе.</p>:
 <>{method==='template'&&<div className="donor-fields"><label className="roll-field">Исходный тип полудракона<select value={type} onChange={e=>pick(e.target.value)}><option value="">Выберите тип</option>{['beast','humanoid','giant','monstrosity'].map(v=><option key={v} value={v}>{helianaCreatureTypeLabel(v)}</option>)}</select></label>
 <label className="roll-field">Размер исходного существа<select value={size} onChange={e=>resize(e.target.value)}><option value="">Выберите размер</option>{Object.entries(sizeLabels).map(([v,n])=><option key={v} value={v}>{n}</option>)}</select></label></div>}
 <HarvestReference bookId={entry.source} creatureType={type||donor.creatureType} size={size||creatureHarvestOptions(donor).size||donor.size}/>
 {entry.harvest?.supplies==='Зачарованный флакон'&&<p>Подготовьте зачарованный флакон. Начните сбор в первую минуту после гибели.</p>}</>}
 </div>
}
