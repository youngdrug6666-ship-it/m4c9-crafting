import {test} from 'node:test';
import assert from 'node:assert/strict';
import {catalogLinks,classifyCard} from './catalog-links.mjs';

const item={source:'a',id:'x',section:'items',related:['x']};
const recipe={source:'a',id:'x',section:'recipes'};
test('an item cannot substitute for its recipe or match a different volume',()=>{
  const foreign={...recipe,source:'b'};
  const check=catalogLinks([item,foreign]);
  assert.deepEqual(check(item).broken,['x']);
  assert.deepEqual(check(foreign).issues,['missing-product']);
});
test('shared identifiers are allowed across sections only within a source',()=>{
  const check=catalogLinks([item,recipe,recipe]);
  assert.deepEqual(check(item),{broken:[],issues:[]});
  assert.deepEqual(check(recipe).issues,['duplicate-card']);
});
test('only blocked reference items may substitute a material link',()=>{
  const material={source:'a',section:'materials',id:'m'};
  const ref={...item,related:['m'],blocked:true};
  const check=catalogLinks([ref,material]);
  assert.deepEqual(check(ref).broken,[]);
  assert.deepEqual(check({...ref,blocked:false}).broken,['m']);
});

test('contextual stats do not hide unrelated missing fields or broken links',()=>{
 const row={section:'monsters',variableStats:'host',missing:['missing-size','missing-challenge'],broken:[]};
 assert.equal(classifyCard(row).needsReview,false);
 assert.equal(classifyCard({...row,variableStats:undefined}).needsReview,true);
 assert.equal(classifyCard({...row,broken:['lost']}).needsReview,true);
 assert.deepEqual(classifyCard({...row,missing:[...row.missing,'missing-hunt-table']}).unresolved,['missing-hunt-table']);
 assert.equal(classifyCard({...row,section:'materials',missing:[],kibblesOrigin:'insufficient-example'}).acquisitionReview,'insufficient-example');
 assert.deepEqual(row.missing,['missing-size','missing-challenge']);
});

import {materialRoute} from './material-route.mjs';
test('material provenance separates donor links and actions by book',()=>{
 const row={source:'hamund-v1-ru',related:['a'],harvest:{dc:null}};
 const donor={id:'a',source:row.source};
 assert.equal(materialRoute(row,[{...donor,source:'hamund-v2-ru'}]),'missing');
 assert.equal(materialRoute(row,[donor]),'donor-reference');
 assert.equal(materialRoute(row,[{...donor,action:'/harvest?personalMonster=a'}]),'donor-action');
});
test('hunt parts need a linked creature, unlike anatomical tables',()=>{
 const source='heliana-en-v2';
 const row={source,related:['a'],action:'/harvest?helianaHunt=h&helianaPart=p'};
 assert.equal(materialRoute(row,[]),'missing');
 assert.equal(materialRoute(row,[{id:'a',source}]),'hunt');
 assert.equal(materialRoute({...row,action:'/harvest?helianaType=t&helianaComponent=p'},[]),'anatomy');
});
