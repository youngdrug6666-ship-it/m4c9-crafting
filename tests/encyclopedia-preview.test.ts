import {test,expect} from 'vitest';
import {IDBFactory} from 'fake-indexeddb';
import {installPublicRuntime} from '../src/privateRuntime/tables';

test('Предпросмотр использует каталог без кампании и сохраняет границы источников',async()=>{
 globalThis.indexedDB=new IDBFactory();
 installPublicRuntime();
 const {loadPlayerCatalog}=await import('../src/player/catalog');
 const {catalogPreview}=await import('../src/encyclopedia/catalogPreview');
 const {records}=await loadPlayerCatalog();
 const get=(section:string,id:string)=>catalogPreview(records.find(r=>r.section===section&&r.id===id)!,records,s=>s);
 const dagger=get('recipes','hamund-v1-craft-life-stealing-dagger');
 for(const word of ['Необычный','Нужна настройка','20 на к20','5 урона','конструкт','нежить','× 2 шт'])expect(dagger).toContain(word);
 const bracers=get('items','bracers-of-defense');
 for(const word of ['хитин','эссенция','+2','настройка','Редкий'])expect(bracers).toContain(word);
 const braid=get('materials','hamund-v1-hobgoblin-captain-braid');
 expect(braid).toContain('СЛ 10');
 expect(braid).toContain('1 зм');
 expect(braid).toContain('1 шт');
 expect(get('monsters','hamund-v1-vampire-spawn')).toContain('Добыча:');
 for(const monster of records.filter(r=>r.section==='monsters'&&r.source==='heliana-en-v2')){
  expect(catalogPreview(monster,records,s=>s)).toContain('Добыча:');
 }
});
