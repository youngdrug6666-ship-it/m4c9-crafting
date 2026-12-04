import SystemAccess from './SystemAccess';
import {hasRuleData} from '../privateRuntime/tables';
import PrivateSourceNotice from './PrivateSourceNotice';
import HamundV3Craft from './HamundV3Craft';
import HamundV2Craft from './HamundV2Craft';
import {useSearchParams} from 'react-router-dom';
import BookCraft from './BookCraft';
import HamundCraft from './HamundCraft';
export default function BookWorkshop() {
  const [params, setParams] = useSearchParams();
  const explicit = params.get('craftSystem');
  const system = explicit === 'kibbles' || explicit === 'hamund' || explicit === 'hamund2' || explicit === 'hamund3'
    ? explicit : params.has('hamundV3Recipe') ? 'hamund3'
      : params.has('hamundV2Recipe') ? 'hamund2' : params.has('hamundRecipe') ? 'hamund' : 'kibbles';
  return <>
    <label className="roll-field">Система книжного крафта
      <select aria-label="Система книжного крафта" value={system} onChange={event => setParams({activity:'books', craftSystem:event.target.value})}>
        <option value="kibbles">Кибблз</option>
        <option value="hamund">Хамунд · том I</option>
        <option value="hamund2">Хамунд · том II</option>
        <option value="hamund3">Хамунд · том III</option>
      </select>
    </label>
    <SystemAccess system={system === 'kibbles' ? 'kibbles' : 'hamund'}>
      {system === 'kibbles' ? <BookCraft/> : !hasRuleData() ? <PrivateSourceNotice/>
        : system === 'hamund' ? <HamundCraft/> : system === 'hamund2' ? <HamundV2Craft/> : <HamundV3Craft/>}
    </SystemAccess>
  </>;
}
