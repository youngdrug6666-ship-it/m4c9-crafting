import {helianaFoodEffect} from '../rulesets/helianaFoodEffects';
import {helianaBossMealEffect} from '../rulesets/helianaCooking';
import {availableHelianaHarvestText as loadHelianaHarvestText} from '../publicData/library';
import { privateTable } from "../privateRuntime/tables";
import { helianaComponentLabel, helianaCreatureTypeLabel } from '../data/helianaLabels';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import {parseHelianaTypeHarvest} from '../private/helianaHarvestCatalog';
import { confirmHelianaCooking, consumeHelianaMeal, helianaCookingDc, helianaCookingFlawLabel, helianaCookingTiers, helianaDishes, helianaEdibleKind, helianaDishKey } from '../rulesets/helianaCooking';
import { useWorkspace } from '../storage/WorkspaceProvider';
import HelianaPetitFours from './HelianaPetitFours';

export default function HelianaCooking({ dishId, expanded=false }: {dishId?:string;expanded?:boolean} = {}) {
  const { selected, commit, saving, loading } = useWorkspace();
  const pending = useRef(false);
  const eatersId = useId();
  const [index, setIndex] = useState(() => Math.max(0,helianaDishes.findIndex(dish=>helianaDishKey(dish)===dishId)));
  const [previewTier,setPreviewTier] = useState(0);
  const [previewIngredients,setPreviewIngredients] = useState<Record<number,string>>({});
  const [dishSearch, setDishSearch] = useState('');
  const [dishCategory, setDishCategory] = useState('');
  const [ingredientKind, setIngredientKind] = useState('');
  const [availableOnly, setAvailableOnly] = useState(false);
  const [availableTier,setAvailableTier] = useState('');
  const [replaceTrophy, setReplaceTrophy] = useState(false);
  const [rows, setRows] = useState<ReturnType<typeof parseHelianaTypeHarvest>>([]);
  const [message, setMessage] = useState('');
  const [mealChoice, setMealChoice] = useState('');
  const dish = helianaDishes[index];
  const stock = selected?.entries.filter(line => line.ruleSetId === 'heliana' && line.sourceBookId === 'heliana-en-v2' &&
    !line.instance && line.unit === 'шт.' && line.quantity >= 1) ?? [];
  const meals = selected?.entries.filter(line => line.ruleSetId === 'heliana' &&
    line.materialId.startsWith('heliana:meal:') && line.instance) ?? [];
  const chosenMeal = meals.find(line => line.instance?.id === mealChoice) ?? meals[0];
  const normalize = (value:string) => value.toLocaleLowerCase('ru').replaceAll('ё','е');
  const matchingDishes = helianaDishes.map((item,position)=>({item,position})).filter(({item})=>
    (!dishCategory || (dishCategory==='hunt') === !!item.boss) &&
    (!ingredientKind || item.slots.some(slot=>slot===ingredientKind)) &&
    (!dishSearch.trim() || normalize([item.name,dishLabels[item.name],...item.slots.map(slot=>ingredientLabels[slot])].join(' ')).includes(normalize(dishSearch.trim()))) &&
    (!availableOnly || (helianaCookingTiers.some(tier=>(!availableTier || tier===availableTier) && stock.some(line=>line.materialId===`heliana:essence:${tier}`)) &&
      (!item.boss || stock.some(line=>line.materialId===item.boss)))));

  useEffect(() => {
    let active = true;
    loadHelianaHarvestText().then(text => {
      if (active && text) setRows(parseHelianaTypeHarvest(text));
    }).catch(error => { if (active) setMessage(String(error)); });
    return () => { active = false; };
  }, []);

  async function cook(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || loading || saving || pending.current) return;
    const data = new FormData(event.currentTarget);
    const essence = helianaCookingTiers.find(tier => tier === data.get('essence'));
    if (!essence) return;
    const operationId = crypto.randomUUID();
    const helper = String(data.get('helper') ?? '').trim();
    pending.current = true;
    const saved = await commit(state => confirmHelianaCooking(state, selected.id, operationId, dish, rows, {
      ingredients: dish.slots.map((_, position) => position === 0 && dish.boss && !replaceTrophy
        ? dish.boss : String(data.get(`ingredient-${position}`) ?? '') || null),
      essence, hasHeat: data.has('heat'), hasUtensils: data.has('tools'), checkTotal: Number(data.get('roll')),
      quirkRolls: String(data.get('quirkRolls') ?? '').split(/[ ,]+/).filter(Boolean).map(Number),
      portions: Number(data.get('portions')),
      cuisineIngredientId: String(data.get('cuisineIngredient') ?? '') || undefined,
      allowBossSubstitution: replaceTrophy,
      ...(helper ? { helper: { proficiency: Number(helper), proficient: data.has('helperProficient') } } : {}),
    }, new Date().toISOString()));
    pending.current = false;
    if (saved) setMessage('Блюдо и расход записаны в кампанию.');
  }

  async function eat(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || loading || saving || pending.current) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const operationId = crypto.randomUUID();
    pending.current = true;
    const saved = await commit(state => consumeHelianaMeal(state, selected.id, operationId, String(data.get('meal')), {
      eater: String(data.get('eater')), size: data.get('size') === 'large' ? 'large' : 'medium-or-smaller',
      minutesBeforeEating: Number(data.get('wait')),
      delayedRolls: { 5: Number(data.get('flawDelay5')) || undefined, 6: Number(data.get('flawDelay6')) || undefined },
    }, new Date().toISOString()));
    pending.current = false;
    if (saved) {
      form.reset();
      setMessage('Употребление записано в кампанию.');
    }
  }

  return <details className="panel" open={expanded || undefined}>
    <summary>Heliana · волшебная кулинария</summary>
    <details><summary>Отдельные угощения</summary><HelianaPetitFours/></details>
    <details className="panel"><summary>Найти блюдо · {matchingDishes.length}</summary>
      <label className="roll-field">Название или ингредиент<input type="search" value={dishSearch} onChange={event=>setDishSearch(event.target.value)}/></label>
      <label className="roll-field">Вид блюда<select value={dishCategory} onChange={event=>setDishCategory(event.target.value)}><option value="">Все блюда</option><option value="ordinary">Обычные</option><option value="hunt">Особые блюда охот</option></select></label>
      <label className="roll-field">Тип ингредиента<select value={ingredientKind} onChange={event=>setIngredientKind(event.target.value)}><option value="">Любой</option>{Object.entries(ingredientLabels).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
      <label><input type="checkbox" checked={availableOnly} disabled={!selected} onChange={event=>setAvailableOnly(event.target.checked)}/> Есть эссенция и обязательный трофей</label>
      <label className="roll-field">Редкость доступной эссенции<select value={availableTier} disabled={!availableOnly || !selected} onChange={event=>setAvailableTier(event.target.value)}><option value="">Любая</option>{helianaCookingTiers.map(tier=><option key={tier} value={tier}>{essenceLabels[tier]}</option>)}</select></label>
      <p>Обычные ингредиенты допускают немагическую замену без эффекта. Инструменты и условия приготовления проверяются отдельно. Редкость блюда определяется выбранной эссенцией.</p>
      {!matchingDishes.length && <p>Подходящих блюд нет. Измените условия поиска.</p>}
    </details>
    <label className="roll-field">Рецепт<select value={index} onChange={event => {
      setIndex(Number(event.target.value)); setMessage(''); setReplaceTrophy(false); setPreviewIngredients({});
    }}>
      {!matchingDishes.some(entry=>entry.position===index) && <option value={index}>{dishLabels[dish.name] ?? dish.name} · выбранное блюдо вне фильтра</option>}
      {matchingDishes.map(({item, position}) => <option key={item.name} value={position}>
        {dishLabels[item.name] ? `${dishLabels[item.name]} · ${item.name}` : item.name}
      </option>)}
    </select></label>
    <p>1 ч · СЛ {helianaCookingDc(dish)} · Телосложение (кухонная утварь).</p>
    <p>{privateTable<string>("src/components/HelianaCooking.tsx#text@421dca94008b4fcc")}</p>
    <details className="panel cooking-effect-preview"><summary>Эффекты и редкость ингредиентов</summary>
      <p>Справочный расчёт без расхода запасов. При успешном приготовлении эффект зависит от типа каждого компонента и эссенции. Немагическая замена не даёт эффекта. Приём пищи — 10 минут; эффект — 8 часов.</p>
      <label className="roll-field">Эссенция для справочного расчёта<select value={previewTier} onChange={event=>setPreviewTier(Number(event.target.value))}>{helianaCookingTiers.map((tier,position)=><option value={position} key={tier}>{essenceLabels[tier]}</option>)}</select></label>
      {dish.slots.map((slot,position)=>{
        if(position===0 && dish.boss) return <p key={position}>{helianaBossMealEffect(dish,helianaCookingTiers[previewTier]) ?? 'Особый эффект описан в условиях охоты.'}</p>;
        const ingredient=rows.find(row=>row.materialId===previewIngredients[position]);
        const effect=ingredient && helianaFoodEffect(slot,ingredient.creatureType,previewTier);
        return <div key={position} className="stack"><label className="roll-field">{ingredientLabels[slot]}<select value={previewIngredients[position] ?? ''} onChange={event=>setPreviewIngredients(current=>({...current,[position]:event.target.value}))}><option value="">Немагическая замена</option>{rows.filter(row=>helianaEdibleKind(row)===slot).map(row=><option key={row.materialId} value={row.materialId}>{helianaComponentLabel(row.name)} · {helianaCreatureTypeLabel(row.creatureType)}</option>)}</select></label><p>{effect?.description ?? (ingredient ? 'Для этого сочетания отдельный эффект не установлен.' : 'Без магического эффекта.')}</p></div>;
      })}
    </details>
    {!rows.length && <p>Не удалось открыть список компонентов. Проверьте доступность источника в библиотеке.</p>}
    <form key={index} onSubmit={event => void cook(event)}>
      {dish.boss && <label><input type="checkbox" checked={replaceTrophy} onChange={event => setReplaceTrophy(event.target.checked)}/>
        Мастер разрешает заменить трофей компонентом той же категории. Эффект охоты пропадёт · PDF 146
      </label>}
      {dish.slots.map((slot, position) => {
        const replacingBoss = position === 0 && !!dish.boss && replaceTrophy;
        if (position === 0 && dish.boss && !replacingBoss) {
          const trophy = stock.find(line => line.materialId === dish.boss);
          return <p key={position}>Трофей охоты: {trophy?.materialName ?? dish.boss} · {trophy?.quantity ?? 0} в запасе</p>;
        }
        const options = rows.filter(row => helianaEdibleKind(row) === slot && stock.some(line => line.materialId === row.materialId));
        return <label className="roll-field" key={position}>Ингредиент · {ingredientLabels[slot]}
          <select name={`ingredient-${position}`} required={replacingBoss}>
            <option value="">{replacingBoss ? 'Выберите магический компонент' : 'Немагическая замена без эффекта'}</option>
            {options.map(row => <option key={row.materialId} value={row.materialId}>{helianaComponentLabel(row.name)} · {helianaCreatureTypeLabel(row.creatureType)}</option>)}
          </select>
        </label>;
      })}
      <label className="roll-field">Эссенция<select name="essence" required>
        <option value="">Выберите эссенцию из запаса</option>
        {helianaCookingTiers.filter(tier => stock.some(line => line.materialId === `heliana:essence:${tier}`))
          .map(tier => <option key={tier} value={tier}>{essenceLabels[tier]}</option>)}
      </select></label>
      <label className="roll-field">Дополнительный ингредиент · Коллегия кулинарного искусства, PDF 181
        <select name="cuisineIngredient">
          <option value="">Без дополнительного ингредиента</option>
          {rows.filter(row => helianaEdibleKind(row) && stock.some(line => line.materialId === row.materialId))
            .map(row => <option key={row.materialId} value={row.materialId}>{helianaComponentLabel(row.name)} · {helianaCreatureTypeLabel(row.creatureType)}</option>)}
        </select>
      </label>
      <label><input type="checkbox" name="tools" required/> Есть кухонная утварь</label>
      {!dish.cold && <label><input type="checkbox" name="heat" required/> Есть источник тепла</label>}
      <label className="roll-field">Итог проверки повара<input type="number" name="roll" step="1" required/></label>
      <label className="roll-field">Порции · больше четырёх по решению мастера
        <input type="number" name="portions" min="4" step="1" defaultValue="4" required/>
      </label>
      <label className="roll-field">Бонус мастерства помощника за полный час<input type="number" name="helper" min="0" step="1"/></label>
      <label><input type="checkbox" name="helperProficient"/> Помощник владеет кухонной утварью</label>
      <label className="roll-field">Секретные броски мастера d8 для изъянов или преимуществ · PDF 152–153
        <input name="quirkRolls" placeholder="Например: 2, 5"/>
      </label>
      <p>{privateTable<string>("src/components/HelianaCooking.tsx#text@f5db8f065207042a")}</p>
      <button className="primary" disabled={!selected || loading || saving}>Записать приготовление</button>
    </form>
    {meals.length > 0 && <details>
      <summary>Употребить приготовленное блюдо</summary>
      <form onSubmit={event => void eat(event)}>
        <label className="roll-field">Блюдо<select name="meal" required value={chosenMeal?.instance?.id ?? ''}
          onChange={event => setMealChoice(event.target.value)}>
          {meals.map(line => <option key={line.instance!.id} value={line.instance!.id}>
            {line.materialName} · осталось {line.instance!.helianaMeal?.remaining ?? 4}
          </option>)}
        </select></label>
        <label className="roll-field">Кто ест<input name="eater" list={eatersId} required/></label>
        <datalist id={eatersId}>{selected?.characters?.map(character=><option key={character.id} value={character.name}/>)}</datalist>
        <label className="roll-field">Размер<select name="size">
          <option value="medium-or-smaller">Средний или меньше</option><option value="large">Большой</option>
        </select></label>
        <label className="roll-field">Игровых минут от готовности до начала еды
          <input name="wait" type="number" min="0" step="any" required/>
        </label>
        {chosenMeal?.instance?.helianaMeal?.delayedFlaws?.map(flaw => <label className="roll-field" key={flaw}>
          Закрытый бросок мастера для свежей порции · {helianaCookingFlawLabel(flaw)}, {flaw === 5 ? 'd8' : 'd4'}
          <input name={`flawDelay${flaw}`} type="number" min="1" max={flaw === 5 ? 8 : 4} step="1"/>
        </label>)}
        <button className="primary" disabled={!selected || loading || saving}>Списать порцию</button>
      </form>
    </details>}
    {message && <p role="status">{message}</p>}
  </details>;
}
const ingredientLabels = privateTable<{ blood: string; bone: string; brain: string; egg: string; eye: string; fat: string; flesh: string; heart: string; liver: string; spice: string; }>("src/components/HelianaCooking.tsx#ingredientLabels@9de8dfffbaeb");
const essenceLabels = privateTable<{ frail: string; robust: string; potent: string; mythic: string; }>("src/components/HelianaCooking.tsx#essenceLabels@a4a00c5ffe23");
export const dishLabels: Readonly<Partial<Record<string, string>>> = privateTable<Readonly<Partial<Record<string, string>>>>("src/components/HelianaCooking.tsx#dishLabels@9d99beaae7c7");
