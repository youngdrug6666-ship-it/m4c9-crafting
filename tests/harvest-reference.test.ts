import {it,expect} from 'vitest';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {findHarvestRule,harvestSkill,harvestRuleReferences} from '../src/encyclopedia/harvestReferences';
import {harvestValueBasis,harvestValueIsPerUnit} from '../src/encyclopedia/materials';
it('keeps the third-volume original distinct from one-minute appraisal in the Russian first and second volumes',()=>{
 expect(harvestRuleReferences).toHaveLength(3);
 for(const book of ['hamund-v1-ru','hamund-v2-ru'])expect(findHarvestRule(book)!.checks[0]).toContain('1 минуту');
 const third=findHarvestRule('hamund-v3-ru')!;
 expect(third.checks[0]).toContain('Длительность оценки в общем правиле не указана');
 expect(third.checks[0]).not.toContain('1 минуту');
 expect(third.references.every(r=>r.bookId==='hamund-v3-en'&&r.edition==='1.0')).toBe(true);
 expect(findHarvestRule('unknown')).toBeUndefined();
});
it('resolves exact Russian or English creature-type enums without guessing an unknown skill',()=>{
 for(const book of ['hamund-v1-ru','hamund-v2-ru','hamund-v3-ru']){
  expect(harvestSkill(book,'Исчадие')).toBe('Магия');expect(harvestSkill(book,'fiend')).toBe('Магия');
  expect(harvestSkill(book,' Гуманоид ')).toBe('Медицина');expect(harvestSkill(book,'Аберрант')).toBe('Магия');
  expect(harvestSkill(book,'unknown')).toBeUndefined();expect(harvestSkill(book)).toBeUndefined();
 }
 expect(harvestSkill('unknown','beast')).toBeUndefined();
});
it('preserves ordinary failed-check danger and the scope of source-listed price and weight units',()=>{
 for(const book of ['hamund-v2-ru','hamund-v3-ru']){
  const r=findHarvestRule(book)!;expect(r.restrictions.join(' ')).toContain('ниже СЛ');
  expect(r.tableValues!.join(' ')).toContain('Мешок или пучок оценивается целиком');
  for(const field of ['price','weight'] as const){expect(harvestValueBasis(book,field).status).toBe('confirmed');expect(harvestValueIsPerUnit(book,field)).toBe(true);}
 }
 expect(harvestValueBasis('hamund-v3-ru','weight')).toMatchObject({references:[{bookId:'hamund-v3-en',pdfPage:8}]});
 expect(harvestValueIsPerUnit('heliana-en-v2','price')).toBe(false);
 expect(harvestValueBasis('unknown','price').status).toBe('missing');
});
it('selects one rulebook and keeps old anchor links while refusing an unsupported source',async()=>{
 const {installPublicRuntime}=await import('../src/privateRuntime/tables');installPublicRuntime();
 const {MemoryRouter}=await import('react-router-dom');const {default:Page}=await import('../src/pages/ReferenceRulesPage');
 const render=(url:string)=>renderToStaticMarkup(createElement(MemoryRouter,{initialEntries:[url]},createElement(Page)));
 const second=render('/rules?source=hamund-v2-ru');expect(second).toContain('Хамунд · том 2');expect(second.match(/reference-rule-page/g)).toHaveLength(1);
 expect(render('/rules#hamund-v3-harvest')).toContain('Длительность оценки в общем правиле не указана');
 expect(second).toContain('Общей СЛ изготовления');
 expect(second).not.toContain('Три провала подряд');
 expect(render('/rules?source=kibbles-ru')).toContain('Три провала подряд');
 expect(render('/rules?source=heliana-en-v2')).toContain('Изделие уничтожено');
 const unknown=render('/rules?source=missing');expect(unknown).not.toContain('craft-rule-guide');expect(unknown).toContain('Правила выбранного источника пока не подключены');expect(unknown).not.toContain('reference-rule-page');
});
it('removes the unsupported one-minute duration only from the third-volume tool helper',async()=>{
 const {installPublicRuntime}=await import('../src/privateRuntime/tables');installPublicRuntime();
 const {default:Appraisal}=await import('../src/components/HamundV2Appraisal');
 const third=renderToStaticMarkup(createElement(Appraisal,{volume:3}));
 expect(third).toContain('Длительность оценки в общем правиле не указана');expect(third).not.toContain('Оценка занимает одну минуту');
 expect(renderToStaticMarkup(createElement(Appraisal,{volume:2}))).toContain('Оценка занимает одну минуту');
});
