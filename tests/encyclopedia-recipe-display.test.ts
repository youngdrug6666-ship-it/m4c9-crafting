import {test,expect} from 'vitest';
import {distinctRecipeNote,ingredientOrigin} from '../src/encyclopedia/recipeDisplay';

test('Одинаковый состав не печатается дважды, особые условия и расхождения сохраняются',()=>{
 const parts=[{name:'Рог',quantity:2,unit:'шт'},{name:'Линза',quantity:1,unit:'шт'}];
 const note='Нужные компоненты: Рог: 2 шт; Линза: 1 шт';
 expect(distinctRecipeNote(note,parts)).toBeUndefined();
 expect(distinctRecipeNote(note+'; только ночью',parts)).toContain('ночью');
 expect(distinctRecipeNote(note,[parts[0]])).toBe(note);
 expect(distinctRecipeNote(note,[{...parts[0],quantity:undefined},parts[1]])).toBe(note);
});

test('Для эссенции показываем ПО, для хитина тип донора, без подстановок между книгами',()=>{
 const essence={id:'heliana:essence:robust',source:'heliana-en-v2',kind:'Эссенция',facts:[{label:'Показатель опасности',value:'7–11'},{label:'Сложность компонента',value:'СЛ 30'}]};
 expect(ingredientOrigin(essence)).toBe('ПО 7–11 · СЛ 30');
 expect(ingredientOrigin({...essence,source:'hamund-v1-ru'})).toBe('Условия получения');
 expect(ingredientOrigin({...essence,id:'heliana:monstrosity:chitin',kind:'монстр',creatureType:'monstrosity',facts:[{label:'Сложность добычи',value:'СЛ 20'}]})).toBe('монстр · СЛ 20');
});

import {componentVariants} from '../src/encyclopedia/recipeDisplay';
import {referenceRarity} from '../src/encyclopedia/format';
test('Группа палочек различает стебли и не скрывает разные количества',()=>{
 const rows=['Страх','Паралич'].map((effect,i)=>({name:'Палочка',ingredients:[{name:'Стебель · '+effect,id:String(i),quantity:1,unit:'шт'}]}));
 expect(componentVariants(rows,new Map())).toEqual(['Страх','Паралич']);
 expect(componentVariants([rows[0],rows[0]],new Map())).toBeUndefined();
 rows[1].ingredients[0].quantity=2;
 expect(componentVariants(rows,new Map())).toBeUndefined();
 expect(referenceRarity('редкая')).toBe('Редкий');
});
