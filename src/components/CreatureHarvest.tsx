import {onHarvestToggle} from './harvestFocus';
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
  const [opened,setOpened] = useState(false);
  const Form = forms[source];
  return <details className="optional-roll optional-hamund" onToggle={event=>{
    if(event.currentTarget.open)setOpened(true);
    onHarvestToggle(event);
  }}>
    <summary>Начать разделку</summary>
    {opened&&<SystemAccess system="hamund">
      <Form fixedMonsterId={monsterId}/>
    </SystemAccess>}
    <Link className="text-link" to={'/harvest?' + new URLSearchParams({mode:'group', personalMonster:monsterId})}>
      Открыть групповую разделку
    </Link>
  </details>;
}
