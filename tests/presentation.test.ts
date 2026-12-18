import {expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {playerText,playerProps} from '../src/player/text';
it('keeps familiar names and real game values while removing service labels',()=>{
 expect(playerText('Меч стоимостью не менее 1,000 зм')).toBe('Меч стоимостью не менее 1 000 зм');
 expect(playerText('0,125 зм · 1,000 фнт')).toBe('0,125 зм · 1,000 фнт');
 expect(playerText('Хамунд · том III · печатная с. 83')).toBe('Хамунд · том III');
 expect(playerText('Любовное зелье · dnd.su 5e14')).not.toMatch(/dnd\.su/i);
 expect(playerText('СЛ 17 · 500 зм · ⅓ раковины · PDF 79')).toBe('СЛ 17 · 500 зм · ⅓ раковины');
 expect(playerText('Проверка терминологии завершена.')).toBe('');
});
it('changes labels without changing links, IDs or entered data',()=>{
 const source={children:'Свойства · dnd.su',href:'https://5e14.dnd.su/items/test',value:'heliana:beast:eye'};
 const display=playerProps('a',source) as typeof source;
 expect(display.href).toBe(source.href);expect(display.value).toBe(source.value);expect(source.children).toContain('dnd.su');
});
it('preserves the required verbatim attribution in the dedicated page',()=>{
 const about=readFileSync(new URL('../src/pages/AboutPage.tsx',import.meta.url),'utf8');
 expect(about).toContain('This work includes material taken from the System Reference Document 5.1');
 expect(about).toContain('Creative Commons Attribution 4.0 International License');
 expect(about).toContain('https://www.kthomebrew.com/permissions');
 expect(about).toContain('dangerouslySetInnerHTML');
});
