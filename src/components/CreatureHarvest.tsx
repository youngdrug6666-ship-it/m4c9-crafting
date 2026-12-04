import { Link } from 'react-router-dom';
import {useState} from 'react';
import BookHarvest from './BookHarvest';
import BookHarvestV2 from './BookHarvestV2';
import BookHarvestV3 from './BookHarvestV3';
import SystemAccess from './SystemAccess';

const forms = {
  'hamund-v1-ru':BookHarvest,
  'hamund-v2-ru':BookHarvestV2,
  'hamund-v3-ru':BookHarvestV3,
};
export function hasInlineHarvest(source:string): source is keyof typeof forms {
  return Object.hasOwn(forms,source);
}

export default function CreatureHarvest({source,monsterId}: {source:keyof typeof forms;monsterId:string}) {
  const [open,setOpen] = useState(false);
  const [opened,setOpened] = useState(false);
  const Form = forms[source];
  return <section className="stack play-surface">
    <button className="action-button" type="button" onClick={()=>{setOpened(true);setOpen(value=>!value);}} aria-expanded={open}>
      {open?'Свернуть форму разделки':'Начать разделку'}
    </button>
    <Link className="quiet-button"
      to={'/harvest?' + new URLSearchParams({mode:'group', personalMonster:monsterId})}>Открыть групповую разделку</Link>
    {opened && <div hidden={!open}><SystemAccess system="hamund">
      <Form fixedMonsterId={monsterId}/>
    </SystemAccess></div>}
  </section>;
}
