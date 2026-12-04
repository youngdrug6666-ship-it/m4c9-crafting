import {useWorkspace} from '../storage/WorkspaceProvider';
import {gameSystems,isSystemEnabled} from '../features/gameSystems';

const descriptions = {
  hamund: { name:'Хамунд I–III', harvest:'Добыча по таблице конкретного существа. У компонентов свои сложности и условия сбора.',
    craft:'Книжные рецепты с требованиями к профессии, инструментам, затратам и времени.',
    limits:'Групповая разделка доступна для обычных таблиц всех трёх томов. Особые случаи открываются в отдельных формах.' },
  heliana: { name:'Хелиана', harvest:'Компоненты зависят от типа, анатомии и ПО существа. Есть отдельные сценарии для особых охот.',
    craft:'Изготовление основы, зачарование, обработка сырья, кулинария и торговля.',
    limits:'Книжные противоречия и некоторые совмещённые способы остаются заблокированными и отмечены в карточках.' },
  kibbles: { name:'Кибблз', harvest:'Шкуры и мясо по размеру, экзотическая разделка по типу и ПО, сбор останков по к100.',
    craft:'Книжные рецепты с запасами этой системы, временем и сериями проверок.',
    limits:'Каталог рецептов частичный. Поддерживаются прочные и стойкие шкуры и чешуя, драконья чешуя и особое мясо. Добыча с гуманоидов доступна во всех диапазонах ПО. Поддерживается замена ценностей в сокровищницах. Доступны сбор реагентов, поиск материалов и охота по таблицам биомов.' },
};

export default function GameSystemsPage() {
  const {selected,commit,saving} = useWorkspace();
  return <div className="page stack">
    <h1>Игровые системы</h1>
    <p>{selected ? 'Настройки кампании «'+selected.name+'».' : 'Выберите кампанию в верхней панели, чтобы настроить доступные правила.'}
      {' '}У каждой системы свои материалы и рецепты. Отключение скрывает игровые формы для кампании и сохраняет её запасы и историю.</p>
    {gameSystems.map(system=>{
      const info = descriptions[system];
      return <section className="panel stack" key={system}>
        <h2>{info.name}</h2>
        <p>{info.harvest}</p><p>{info.craft}</p><p>{info.limits}</p>
        {selected && <label className="checkbox-label"><input type="checkbox" checked={isSystemEnabled(selected,system)} disabled={saving}
          onChange={event=>{
            const enabled = event.target.checked;
            void commit(current=>({...current,campaigns:current.campaigns.map(campaign=>campaign.id!==selected.id?campaign:{
              ...campaign,gameSystems:gameSystems.filter(candidate=>candidate===system ? enabled : isSystemEnabled(campaign,candidate)),
            })}));
          }}/>Использовать в этой кампании</label>}
      </section>;
    })}
  </div>;
}

