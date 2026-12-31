import {test,expect} from 'vitest';
import {IDBFactory} from 'fake-indexeddb';
import {installPublicRuntime} from '../src/privateRuntime/tables';
import {buildDirectory,searchDirectory,keyFor,type DirectoryRow} from '../src/player/directory';

globalThis.indexedDB=new IDBFactory();
installPublicRuntime();
const {loadUnifiedCatalog}=await import('../src/player/catalog');
const {records,errors}=await loadUnifiedCatalog();
const rows=buildDirectory(records);
test('Указатель содержит только адреса реальных карточек, включая варианты',()=>{
  expect(errors).toEqual([]);
  expect(rows.length).toBeGreaterThan(8000);
  expect(rows.map(r=>r[0]+'/'+r[1])).toEqual(records.map(keyFor));
  expect(new Set(records.map(keyFor)).size).toBe(rows.length);
  expect(rows.every(r=>r[2]&&(!r[4]||!/(undefined|NaN|PDF)/i.test(r[4])))).toBe(true);
});
test('До загрузки полной карточки доступен первый трофей на обоих языках',()=>{
  const first=searchDirectory(rows,' ЗОМБИ ')[0];
  expect(first[0]).toBe('monsters');
  expect(first[2]).toBe('Зомби');
  expect(first[4]).toContain('Сок Зомби · СЛ 5 · 1 флакон');
  expect(searchDirectory(rows,'Zombie').some(r=>r[1]===first[1])).toBe(true);
});
test('Поиск сохраняет независимые результаты и убирает только дубли по ссылке на предмет',()=>{
  const sample:DirectoryRow[]=[
    ['items','a','Зелье','Potion',''],
    ['recipes','b','Зелье','Приготовить','',0],
    ['recipes','c','Зелье','',''],
    ['items','d','Зелье огня','',''],
  ];
  expect(searchDirectory(sample,'Зелье').map(r=>r[1])).toEqual(['a','c','d']);
  expect(searchDirectory(sample,'приготовить').map(r=>r[1])).toEqual(['b']);
  expect(searchDirectory(sample,'  ')).toEqual([]);
});
