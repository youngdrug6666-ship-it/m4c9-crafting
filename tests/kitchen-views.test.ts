import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {MemoryRouter} from 'react-router-dom';
import {expect,test} from 'vitest';
import {installPublicRuntime} from '../src/privateRuntime/tables';
import type {GameSystem} from '../src/features/gameSystems';

installPublicRuntime();
const {createCampaign,emptyWorkspace}=await import('../src/features/engine');
const {WorkspaceContext}=await import('../src/storage/WorkspaceProvider');
const {default:WorkshopPage}=await import('../src/pages/WorkshopPage');
const {default:CookingReferencePage}=await import('../src/pages/CookingReferencePage');

function render(route:string,systems?:GameSystem[]){
  const state=systems?createCampaign(emptyWorkspace(),'a','Лагерь'):emptyWorkspace();
  const selected=state.campaigns[0];
  if(selected)selected.gameSystems=systems;
  const value={state,selected,loading:false,saving:false,dismissError(){},commit:async()=>false,replace:async()=>false};
  const page=route.startsWith('/cooking')?createElement(CookingReferencePage)
    :createElement(WorkshopPage,route.startsWith('/kitchen')?{dedicatedActivity:'cooking'}:{});
  return renderToStaticMarkup(createElement(WorkspaceContext.Provider,{value},
    createElement(MemoryRouter,{initialEntries:[route]},page)));
}

test.each([
  {systems:['kibbles','heliana'],k:true,h:true},
  {systems:['kibbles'],k:true,h:false},
  {systems:['heliana'],k:false,h:true},
  {systems:['hamund'],k:false,h:false},
  {systems:undefined,k:true,h:true},
] satisfies {systems?:GameSystem[];k:boolean;h:boolean}[])('Кухня и мастерская независимо учитывают системы $systems',({systems,k,h})=>{
  for(const path of ['/kitchen','/workshop?activity=cooking']){
    const view=render(path,systems);
    expect(view.includes('Поиск блюд Кибблза')).toBe(k);
    expect(view.includes('Итог проверки повара')).toBe(h);
    expect(view.includes('Открыть игровые системы')).toBe(!k&&!h);
    if(path==='/kitchen'&&k&&!h)expect(view).toMatch(/<details[^>]*open=""[^>]*><summary>Кулинария · Кибблз/);
  }
});

test('Прямая ссылка на отключённую систему не открывает её форму и не скрывает другую кухню',()=>{
  const k=render('/kitchen?dish=keyebob',['kibbles']);
  expect(k).toContain('Поиск блюд Кибблза');
  expect(k).toContain('Открыть игровые системы');
  expect(k).not.toContain('Итог проверки повара');
  const h=render('/kitchen?kmeal=mint',['heliana']);
  expect(h).toContain('Итог проверки повара');
  expect(h).toContain('Открыть игровые системы');
  expect(h).not.toContain('Поиск блюд Кибблза');
});

test('Справочник сохраняет обе книги и показывает эффекты до открытия форм',()=>{
  const view=render('/cooking',['hamund']);
  expect(view).toContain('Все источники');
  expect(view).toContain('Все блюда</option>');
  expect(view).toContain('/cooking?kmeal=common');
  expect(view).toContain('/cooking?dish=keyebob');
  expect(view).toContain('Дополнительные Кости Хитов');
  expect(view).toContain('Возможные эффекты');
  expect(view).toContain('<details><summary>Повар и кухня</summary>');
  expect(view.indexOf('Название, ингредиент или эффект')).toBeLessThan(view.indexOf('Повар и кухня'));
  expect(render('/cooking?kmeal=mint',['heliana'])).not.toContain('Выберите правило');
  expect(render('/cooking?kmeal=mint')).toContain('Выберите правило');
  expect(render('/cooking?dish=keyebob',['kibbles'])).toContain('Включить Хелиану для готовки');
  expect(render('/cooking?dish=keyebob')).toContain('/kitchen?dish=keyebob');
});
