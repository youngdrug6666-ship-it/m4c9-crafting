import { expect, test } from 'vitest';
import {findItemDescription} from '../src/encyclopedia/descriptions';

test('Оба каталога ссылаются на один Молот грома без обязательной настройки базового бонуса',()=>{
 const card=findItemDescription('hammer-of-thunderbolts')!;
 expect(card).toBeDefined();
 expect(findItemDescription('kibbles-enchanting-6b5eb72231e8')).toBe(card);
 expect(card.references[0]).toMatchObject({bookId:'srd-5.1',pdfPage:224});
 expect(card.attunement).toMatchObject({status:'confirmed',value:{required:false}});
 expect(card.effects.join(' ')).toContain('СЛ 17');
});
test('Разновидности конструкта не наследуют действия друг друга',()=>{
 const rolly=findItemDescription('rolly-turrit')!;
 const crawly=findItemDescription('crawly-turrit')!;
 const r=rolly.effects.join(' '),c=crawly.effects.join(' ');
 expect(r).toContain('44 хита');
 expect(r).toContain('инструментами СЛ 15');
 expect(c).toContain('инструментами СЛ 16');
 expect(c).toContain('60 хитов');
 expect(c).not.toContain('Мультиатака');
 expect(r).not.toContain('Паучье лазание');
 expect(crawly.references.map(x=>x.pdfPage)).toEqual([487,486]);
});
test('Магические заряды, вместимость и пары самоцветов описаны отдельно',()=>{
 const spray=findItemDescription('splinterspray-tommybow')!.effects.join(' ');
 expect(spray).toContain('6 магических зарядов');
 expect(spray).toContain('три атаки');
 expect(spray).toContain('225 зм');
 const fury=findItemDescription('felines-fury')!;
 expect(fury.effects.join(' ')).toContain('100 зм');
 expect(fury.references.map(x=>x.pdfPage)).toEqual(expect.arrayContaining([483,516,517,125]));
 const symbiote=findItemDescription('broodslinger')!;
 expect(symbiote.verificationStatus).toBe('partial');
 expect(symbiote.effects.join(' ')).toContain('Костей Хитов');
});
