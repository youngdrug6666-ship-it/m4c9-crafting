import {referenceRarity} from '../encyclopedia/format';
/** Display-only projection. Source strings, forms, identifiers and stored records are untouched. */
export function playerText(value: string): string {
  const citation = /PDF\s*(?:с\.?\s*)?\d|печатная\s*(?:с\.\s*)?\d/i.test(value);
  const result = value
    .replace(/\brequires-attunement\b/g,'требует настройки')
    .replace(/(^|[·:|]\s*)(common|uncommon|rare|very-rare|very rare|legendary|artifact|nonmagical)(?=\s*(?:$|[·|()]))/g,
      (_,prefix,grade)=>prefix+referenceRarity(grade))
    .replace(/\b[1-9]\d{0,2}(?:,\d{3})+(?=\s+зм(?:\s|[.,;:)]|$))/g, price=>price.replaceAll(',', ' '))
    .replace(/Сок Зомби/g, 'Сок зомби')
    .replace(/https?:\/\/media\.wizards\.com\/\S*#page=\d+/gi, 'официальный источник')
    .replace(/(?:\s*[·,;—–]\s*)?(?:(?:EN|RU|английский|русский)\s+)?PDF\s*(?:с\.?\s*)?\d+(?:\s*[-–—,/]\s*\d+(?!\d)(?!\s*(?:зм|см|мм|ч|мин|шт\.?|фнт\.?|gp|sp|cp|lb)(?=\s|[.,;:]|$)))*(?:\s*\/\s*печатная\s*(?:с\.\s*)?\d+)?/gi, '')
    .replace(/(?:\s*[·,;—–/]\s*)?печатная\s*(?:с\.\s*)?\d+/gi, '')
    .replace(/\b(?:source-verified|source_verified)\b/g, 'проверено')
    .replace(/dnd\.su(?:\s*(?:5e14|2014))?/gi, 'справочник')
    .replace(/(?:Сопоставление|Проверка)\s+(?:русской\s+)?терминологии[^.!?]*(?:[.!?]|$)/gi, '')
    .replace(/(?:Русские названия|Терминология)\s+(?:сверены|проверены)[^.!?]*(?:[.!?]|$)/gi, '')
    .replace(/(^|[.!?]\s+)(?:Сверено|Сверена|Сверены|Проверено по источнику|Проверено по оригиналу)[^.!?]*(?:[.!?]|$)/gi, '$1')
    .replace(/\bGM-DECISION\b/gi,'по решению мастера')
    .replace(/IndexedDB/g, 'локальном хранилище')
    .replace(/\bOCR\b/g, 'распознанный текст')
    .replace(/\b(?:hamund|kibbles|heliana)(?::[a-z0-9_-]+){1,}|\b(?:hamund-v[123]|kibbles)-(?:[a-z0-9]+-)*[a-z0-9]+/gi, 'запись без названия')
    .replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi, '')
    .replace(/\bmaterialId\b/g,'материал').replace(/\bmonsterId\b/g,'существо').replace(/\brecipeId\b/g,'рецепт')
    .replace(/\bsourceBookId\b/g,'книга').replace(/\bruleSetId\b/g,'правила')
    .replace(/\s*·\s*·\s*/g, ' · ');
  return citation ? result.replace(/^\s*\.(?=\s|$)\s*/, '').replace(/^[\s·,;]+|[\s·,;]+$/g, '') : result;
}

export function playerChildren(children: unknown): unknown {
  if (typeof children === 'string') return playerText(children);
  if (!Array.isArray(children)) return children;
  const result: unknown[] = [];
  let text = '';
  const flush = () => { if (text) result.push(playerText(text)); text = ''; };
  for (const child of children.flat(Infinity)) {
    if (typeof child === 'string' || typeof child === 'number') text += String(child);
    else { flush(); result.push(child); }
  }
  flush();
  return result;
}

export function playerProps(type: unknown, props: unknown) {
  if (!props || typeof props !== 'object') return props;
  const view = { ...props } as Record<string, unknown>;
  if ('children' in view) view.children = playerChildren(view.children);
  if (typeof type !== 'string') return view;
  if (typeof view.className === 'string' && view.className.split(/\s+/).includes('rarity')) {
    const label = (Array.isArray(view.children) ? view.children.join('') : String(view.children ?? '')).trim().toLocaleLowerCase('ru');
    const rarities: Record<string,string> = {'обычный':'common','common':'common','необычный':'uncommon','uncommon':'uncommon','редкий':'rare','rare':'rare','редкая':'rare','обычная':'common','необычная':'uncommon','легендарная':'legendary','очень редкая':'very-rare','очень редкий':'very-rare','very rare':'very-rare','легендарный':'legendary','legendary':'legendary','артефакт':'artifact','artifact':'artifact'};
    if (rarities[label]) view['data-rarity'] = rarities[label];
  }

  for (const key of ['title', 'aria-label', 'placeholder']) {
    if (typeof view[key] === 'string') view[key] = playerText(view[key] as string);
  }
  return view;
}
