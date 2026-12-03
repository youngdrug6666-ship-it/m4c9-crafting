import {availableV3HarvestRows as loadV3HarvestRows,availableV3Recipes as loadV3Recipes} from '../publicData/library';
import { privateTable } from "../privateRuntime/tables";
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {type VerifiedV3Row} from '../private/hamundV3Catalog';
import type { VerifiedV3Recipe } from '../private/hamundV3Recipes';
import { v3PaperId, v3VialId } from '../rulesets/hamundV3Inventory';
import { corpseFlowerMuskId, ironCobraVenomId } from '../rulesets/hamundVol3';

const planeConditions = privateTable<{ abyss: string; 'nine-hells': string; gehenna: string; }>("src/components/HamundV3MaterialDetail.tsx#planeConditions@b55f459bf2c4");

export default function HamundV3MaterialDetail({ id }: { id: string }) {
  if (id === v3PaperId || id === v3VialId) {
    const paper = id === v3PaperId;
    return <main className="page">
      <Link className="back-link" to="/inventory">← Инвентарь</Link>
      <section className="panel">
        <h1>{paper ? 'Духовная бумага' : 'Зачарованный флакон'}</h1>
        <p>Хамунд · том III · PDF 133 · печатная с. 132</p>
        <p>{paper ? '1 зм за лист' : '3 зм за флакон'} · вес не указан</p>
        <p>Сбор начинают в течение минуты после гибели существа.</p>
        <p>{paper ? 'Обычный сбор занимает 10 минут. При успешной проверке лист расходуется.' :
          privateTable<string>("src/components/HamundV3MaterialDetail.tsx#text@0e824825409b5fd0")}</p>
        <Link to="/harvest?hamundVolume=3">Разделка · том III</Link>
      </section>
    </main>;
  }
  return <HarvestMaterialDetail id={id}/>;
}

function HarvestMaterialDetail({ id }: { id: string }) {
  const [data, setData] = useState<{ row?: VerifiedV3Row; recipes: VerifiedV3Recipe[] }>();
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    Promise.all([loadV3HarvestRows(), loadV3Recipes()]).then(([rows, recipes]) => {
      if (active) setData({ row: rows.find(row => row.id === id),
        recipes: recipes.filter(recipe => recipe.ingredients.some(ingredient => ingredient.materialId === id)) });
    }).catch(reason => { if (active) setError(String(reason)); });
    return () => { active = false; };
  }, [id]);

  const row = data?.row;
  return <main className="page">
    <Link className="back-link" to="/inventory">← Инвентарь</Link>
    {error ? <p role="alert">{error}</p> : !data ? <p role="status">Загрузка материала…</p> : !row ?
      <><h1>Запись не найдена</h1><Link to="/harvest?hamundVolume=3">Личная библиотека</Link></> :
      <section className="panel">
        <h1>{row.name}</h1>
        <p>Хамунд · том III · PDF {row.source.pdfPage} · печатная с. {row.source.printedPage}</p>
        <p>{row.quantity} {row.unit} · {row.dc === null ? 'решение мастера' : `СЛ ${row.dc}${row.container === 'spirit-paper' ? ' · Мудрость (Религия)' : ''}`}{row.uses !== undefined && ` · применений: ${row.uses}`}</p>
        <p>Цена за единицу: {row.priceGp === null ? 'не указана' : row.priceGp + ' зм'} · Вес: {row.weightLb === null ? 'не указан' : row.weightLb + ' фнт'}</p>
        {row.collectionPlane && <p>{planeConditions[row.collectionPlane]}</p>}
        {row.container === 'spirit-paper' && <p>Нужна духовная бумага. Начните сбор в первую минуту после гибели. Сбор занимает 10 минут · PDF 133.</p>}
        {row.container === 'enchanted-vial' && <p>Нужен зачарованный флакон. Начните сбор в первую минуту после гибели · PDF 133.</p>}
        {row.repeatSpiritCollection && <p>После успеха можно повторить сбор со СЛ на 2 выше. Первый провал завершает сбор.</p>}
        {row.requiresPhoenixInvestigation && <p>Перед сбором найдите осколок проверкой Интеллекта (Анализ), СЛ 15.</p>}
        {row.requiresLightningDischarge && <p>В момент гибели существа должен быть доступен Электрический Разряд.</p>}
        {row.monsterId === 'hamund-v3-star-spawn-larva-mage' && <p>Перед сбором уничтожьте рой, оставшийся после превращения личиночного мага.</p>}
        {row.id === 'hamund-v3-eidolon-enchanted-rubble' && <p>Нужна разрушенная священная статуя, в которую эйдолон вселялся в течение последнего часа.</p>}
        {row.id === 'hamund-v3-steel-predator-target-spoor' && <p>Корпус Стального Хищника должен уцелеть. Мастер указывает найденный предмет.</p>}
        {row.id === corpseFlowerMuskId && <p>Мускус сохраняет свойства 2к4 игровых дня с гибели Трупного Цветка.</p>}
        {row.id === 'hamund-v3-corpse-collector-oil' && <p>{privateTable<string>("src/components/HamundV3MaterialDetail.tsx#text@de53b7a76220c100")}</p>}
        {row.id === ironCobraVenomId && <p>Вид добытого яда определяется случайным результатом 1–3.</p>}
        {row.id === 'hamund-v3-howler-teeth' && <p>{privateTable<string>("src/components/HamundV3MaterialDetail.tsx#text@dd5af0c357914b2c")}</p>}
        {row.id === 'hamund-v3-rot-troll-blood' && <p>{privateTable<string>("src/components/HamundV3MaterialDetail.tsx#text@fecb7e2734a6ca33")}</p>}
        {row.id === 'hamund-v3-astral-dreadnought-claw' && <p><Link to="/workshop?craftSystem=hamund3&hamundV3Status=blocked">Таран +3 · требования не подтверждены</Link></p>}
        {row.monsterId.startsWith('hamund-v3-drow-') && row.id === `${row.monsterId}-blood` &&
          <p><Link to="/workshop?craftSystem=hamund3&hamundV3Status=blocked">Яд дроу · формула изготовления не подтверждена</Link></p>}
        <details>
          <summary>Хранение добычи · EN PDF 6</summary>
          <p>{privateTable<string>("src/components/HamundV3MaterialDetail.tsx#text@1bea540e34185928")}</p>
        </details>
        <Link to={`/harvest?hamundVolume=3&hamundV3Monster=${encodeURIComponent(row.monsterId)}`}>Разделка · {row.monsterName}</Link>
        {data.recipes.map(recipe => <Link className="ref-link" key={recipe.id}
          to={`/workshop?craftSystem=hamund3&hamundV3Recipe=${encodeURIComponent(recipe.id)}`}>{recipe.name}</Link>)}
      </section>}
  </main>;
}
