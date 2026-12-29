import KibblesGathering from '../components/KibblesGathering';
import KibblesTreasure from '../components/KibblesTreasure';
import SystemAccess from '../components/SystemAccess';
import KibblesBasic from '../components/KibblesBasic';
import KibblesRemains from '../components/KibblesRemains';
import GroupHarvest from '../components/GroupHarvest';
import {hasRuleData} from '../privateRuntime/tables';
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
  if (params.get('mode') === 'group') return <div className="page play-surface stack"><h1>Разделка после боя</h1><SystemAccess system="hamund"><GroupHarvest/></SystemAccess></div>;
  if (params.get('source') === 'kibbles') return <div className="page play-surface stack"><Link className="back-link" to="/harvest">← Разделка и добыча</Link><details className="other-harvest"><summary>Другие способы добычи Кибблза</summary><div className="action-row"><Link className="quiet-button" to="/harvest?source=kibbles&method=basic">Шкуры и мясо</Link><Link className="quiet-button" to="/harvest?source=kibbles&method=exotic">Экзотическая разделка</Link><Link className="quiet-button" to="/harvest?source=kibbles">Экзотические останки</Link><Link className="quiet-button" to="/harvest?source=kibbles&method=treasure">Добыча с гуманоидов</Link><Link className="quiet-button" to="/harvest?source=kibbles&method=hoard">Сокровищницы</Link><Link className="quiet-button" to="/harvest?source=kibbles&method=gather">Сбор по биомам</Link></div></details><SystemAccess system="kibbles">{params.get('method') === 'gather' ? <KibblesGathering key={params.toString()}/> : params.get('method') === 'basic' ? <KibblesBasic/> : ['treasure','hoard'].includes(params.get('method') ?? '') ? <KibblesTreasure key={params.toString()}/> : <KibblesRemains key={params.toString()}/>}</SystemAccess></div>;
  const source = params.get('source');
  const volume = params.get('hamundVolume');
  const monster = params.get('personalMonster');
  const explicitVolume = volume === '1' || volume === '2' || volume === '3' ? volume : undefined;
  const inferredVolume = params.has('hamundV3Monster') || monster?.startsWith('hamund-v3-') ? '3' :
    monster?.startsWith('hamund-v2-') ? '2' : monster ? '1' : undefined;
  const current = source === 'gm' ? 'gm' : source === 'heliana' || [...params.keys()].some(key => key.startsWith('heliana'))
    ? 'heliana' : explicitVolume ?? inferredVolume ?? (hasRuleData() ? '1' : 'gm');
  return <div className="page play-surface"><Link className="back-link" to="/monsters">← Бестиарий</Link><h1 className="page-title">Разделка и добыча</h1><div className="action-row">{hasRuleData() && <Link className="action-button" to="/harvest?mode=group">Начать групповую разделку</Link>}
    <Link className="quiet-button" to="/harvest?source=kibbles">Добыча по Кибблзу</Link></div>
    <label className="roll-field">Правила<select value={current} onChange={event=>setParams(['heliana','gm'].includes(event.target.value)?{source:event.target.value}:{hamundVolume:event.target.value})}><option value="gm">Добыча по решению мастера</option><option value="1">Хамунд · том I</option><option value="2">Хамунд · том II</option><option value="3">Хамунд · том III</option><option value="heliana">Heliana</option></select></label>
    <SystemAccess system={current==='gm'?undefined:current==='heliana'?'heliana':'hamund'}>{current==='gm'?<GmHarvest/>:!hasRuleData()?<PrivateSourceNotice/>:current==='heliana'?<><CampaignPicker/><BookHarvestHeliana/></>:current==='3'?<BookHarvestV3/>:current==='2'?<BookHarvestV2/>:<BookHarvest/>}</SystemAccess>
  </div>;
}
