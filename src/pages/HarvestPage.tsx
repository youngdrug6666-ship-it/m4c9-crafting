import {hasPrivateLibrary} from '../privateRuntime/tables';
import PrivateSourceNotice from '../components/PrivateSourceNotice';
import GmHarvest from '../components/GmHarvest';
import { Link, useSearchParams } from 'react-router-dom';
import BookHarvest from '../components/BookHarvest';
import BookHarvestV2 from '../components/BookHarvestV2';
import BookHarvestV3 from '../components/BookHarvestV3';
import BookHarvestHeliana from '../components/BookHarvestHeliana';
import CampaignPicker from '../components/CampaignPicker';
export default function HarvestPage() {
  const [params,setParams]=useSearchParams();
  const current=params.get('source')==='gm'||(!hasPrivateLibrary()&&!params.has('hamundVolume')&&!params.has('personalMonster')&&!params.has('helianaHunt')&&!params.has('helianaType'))?'gm':[...params.keys()].some(key=>key.startsWith('heliana'))||params.get('source')==='heliana'?'heliana':params.get('hamundVolume')??(params.get('personalMonster')?.startsWith('hamund-v3-')?'3':params.get('personalMonster')?.startsWith('hamund-v2-')?'2':'1');
  return <div className="page play-surface"><Link className="back-link" to="/monsters">← Бестиарий</Link><h1 className="page-title">Разделка и добыча</h1>
    <label className="roll-field">Правила<select value={current} onChange={event=>setParams(['heliana','gm'].includes(event.target.value)?{source:event.target.value}:{hamundVolume:event.target.value})}><option value="gm">Добыча по решению мастера</option><option value="1">Хамунд · том I</option><option value="2">Хамунд · том II</option><option value="3">Хамунд · том III</option><option value="heliana">Heliana</option></select></label>
    {current==='gm'?<GmHarvest/>:!hasPrivateLibrary()?<PrivateSourceNotice/>:current==='heliana'?<><CampaignPicker/><BookHarvestHeliana/></>:current==='3'?<BookHarvestV3/>:current==='2'?<BookHarvestV2/>:<BookHarvest/>}
  </div>;
}
