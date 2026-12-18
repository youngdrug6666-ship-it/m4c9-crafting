import {expect,test} from 'vitest';
import {heldHamundUse} from '../src/encyclopedia/heldHamundUse';
import {HamundStorage} from '../src/components/HamundStorage';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';

test('Ограничения Хамунда III не переносятся на другой том и другие органы',()=>{
 expect(heldHamundUse('hamund-v3-astral-dreadnought-claw')).toContain('Таран +3');
 expect(heldHamundUse('hamund-v3-drow-matron-mother-blood')).toContain('разрешения мастера');
 expect(heldHamundUse('hamund-v3-drow-matron-mother-heart')).toBeUndefined();
 expect(heldHamundUse('hamund-v1-drow-mage-blood')).toBeUndefined();
});
test('Общий срок хранения не отменяет особые условия добычи',()=>{
 const html=renderToStaticMarkup(createElement(HamundStorage));
 expect(html).toContain('особый срок');
 expect(html).toContain('не меньше месяца');
 expect(html).toContain('бессрочно');
});
