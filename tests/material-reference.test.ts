import {it,expect,beforeAll} from 'vitest';
import {IDBFactory} from 'fake-indexeddb';
import {installPublicRuntime} from '../src/privateRuntime/tables';
import {findMaterialProperties,harvestValueBasis,materialRuleGroups,referenceMaterialPrice} from '../src/encyclopedia/materials';
import {findCreatureMetadata} from '../src/encyclopedia/creatures';
import {referenceAmount,referenceRarity} from '../src/encyclopedia/format';
beforeAll(()=>{globalThis.indexedDB=new IDBFactory();installPublicRuntime();});
it('formats fractional requirements while keeping invalid or unknown amounts explicit',()=>{
 expect(referenceAmount(1/3,'раковины')).toBe('⅓ раковины');
 for(const value of [undefined,NaN,Infinity,-1,0])expect(referenceAmount(value)).toBe('Количество не подтверждено');
 expect(referenceRarity('uncommon / very-rare')).toBe('Необычный / Очень редкий');
});
it('preserves independent heart and blood uses with source-specific targets and timing',()=>{
 const heart=findMaterialProperties('hamund-v1-vampire-spawn-heart')!;
 expect(heart.independentUses.join(' ')).toContain('семь дней подряд');
 expect(heart.independentUses.join(' ')).toContain('300 футов');
 expect(heart.references[0]).toMatchObject({bookId:'hamund-v1-ru',pdfPage:16});
 expect(referenceMaterialPrice(heart.materialId)).toBe('Варьируется');
 const blood=findMaterialProperties('hamund-v1-vampire-blood')!.independentUses.join(' ');
 expect(blood).toContain('Благословение');expect(blood).toContain('из крови которого изготовлено средство');
 expect(blood).toContain('не универсальное средство');
});
it('uses the confirmed Hamund unit conventions without extending them to other systems',()=>{
 for(const field of ['price','weight'] as const){
  expect(harvestValueBasis('hamund-v1-ru',field)).toMatchObject({status:'confirmed',value:'per-unit'});
  for(const book of ['heliana-en-v2','kibbles-ru'])expect(harvestValueBasis(book,field).status).toBe('missing');
 }
 expect(findMaterialProperties('unknown-material')).toBeUndefined();
 expect(materialRuleGroups(['hamund-v1-vampire-spawn-fangs','hamund-v1-vampire-spawn-heart'])).toHaveLength(1);
 expect(materialRuleGroups(['heliana:undead:heart'])).toEqual([]);
 expect(findCreatureMetadata('unknown','vampire spawn')?.size).toBe('medium');
 expect(findCreatureMetadata('unknown','vampire spawn variant')).toBeUndefined();
});
it('enriches reviewed creature metadata and leaves inventory/campaign storage untouched',async()=>{
 const {loadPlayerCatalog}=await import('../src/player/catalog');const {records}=await loadPlayerCatalog();
 expect(records.find(row=>row.section==='monsters'&&row.id==='hamund-v1-vampire-spawn')).toMatchObject({size:'medium',creatureType:'undead',challenge:'5'});
 expect(records.find(row=>row.section==='materials'&&row.id==='hamund-v1-vampire-spawn-fangs')?.harvest).toMatchObject({quantity:2,price:'60 зм',weight:'2 фнт'});
 const {loadWorkspace}=await import('../src/storage/workspace');expect((await loadWorkspace()).campaigns).toEqual([]);
});
it('retains the source heart-detection limits and refuses unknown food donors instead of inventing an effect',async()=>{
 const {helianaFoodEffect}=await import('../src/rulesets/helianaFoodEffects');
 const effect=helianaFoodEffect('heart','undead',1)!;
 expect(effect.pdf).toBe(151);
 for(const condition of ['но не расстояние','240','1 фут камня','1 дюйм обычного металла','тонкий лист свинца','3 фута дерева или земли'])expect(effect.description).toContain(condition);
 expect(effect.description).not.toContain('PDF');
 expect(helianaFoodEffect('heart','unknown',1)).toBeUndefined();
 expect(helianaFoodEffect('heart','ooze',1)).toBeUndefined();
 expect(helianaFoodEffect('heart','undead',NaN)).toBeUndefined();
});
it('keeps demon conditions distinct from vampire curses and other systems',()=>{
 const groups=materialRuleGroups(['hamund-v1-vrock-cords']);
 expect(groups).toHaveLength(1);
 expect(groups[0].references[0]).toMatchObject({bookId:'hamund-v1-ru',pdfPage:39});
 expect(groups[0].summary).toContain('10 или меньше');
 expect(groups[0].summary).toContain('Бездне');
 expect(groups[0].effects).toHaveLength(9);
 expect(materialRuleGroups(['heliana:fiend:phial-of-blood'])).toEqual([]);
});

it('preserves partial ritual knowledge instead of promoting a known pointer to a full rule',()=>{
 expect(findMaterialProperties('hamund-v1-beholder-eyestalk-1')?.verificationStatus).toBe('partial');
 expect(findMaterialProperties('hamund-v1-beholder-membrane')?.verificationStatus).toBe('confirmed');
 expect(findMaterialProperties('hamund-v1-beholder-eyestalk-1')?.independentUses.join(' ')).toContain('Четыре');
});
