// Player-facing explanations only. Verification remains on the description.
const limitations = new Map<string,string>([
  ['hamund-v2-item-soul-destroyer-dagger-barghest-fangs', 'Тип дополнительного урона не указан.'],
  ['hamund-v1-item-distorted-time-cloak-androsphinx', 'Лимит в семь целей требует уточнения.'],
  ['hamund-v1-item-basilisk-gaze-poison', 'Срок действия эффекта не указан.'],
  ['hamund-v1-item-petrifying-dagger', 'Ограничение на выбор цели неоднозначно.'],
  ['hamund-v1-item-polluted-breath-potion', 'Длительность действия зелья не указана.'],
  ['hamund-v1-item-detect-thoughts', 'СЛ спасброска для зелья не указана.'],
  ['hamund-v1-item-rage', 'Длительность действия зелья не указана.'],
  ['hamund-v1-item-mystery-lenses', 'Не установлено, какому заклинанию соответствует «Подглядывание».'],
  ['hamund-v1-item-celestial-crown-held', 'Не указан порядок восстановления зарядов.'],
  ['hamund-v1-item-lycanthropy-cloud-held', 'Уточните момент смены мировоззрения и действие на негуманоидов.'],
  ['hamund-v1-item-siege-potion', 'Длительность действия зелья не указана.'],
  ['hamund-v1-item-defiled-soul-stone-held', 'Не указано, какое действие нужно для активации ловушки.'],
  ['hamund-v1-item-sensory-potion', 'Длительность действия зелья не указана.'],
  ['hamund-v1-item-horror-skull-held', 'Для заклинания «Ужас» не указана СЛ спасброска от черепа.'],
  ['hamund-v1-item-desert-tyrant-amulet', 'Условие отмены восстановления тела допускает разные толкования.'],
  ['hamund-v1-item-divine-justice-held', 'Формулировка СЛ ауры неоднозначна.'],
  ['hamund-v2-item-forest-amulet', 'Не указаны дальность чувств дерева и особые виды восприятия.'],
  ['hamund-v2-item-healer-bane-poison', 'Не указан срок действия состояния «отравленный».'],
  ['hamund-v2-item-swarm-charms', 'Неясно, передаётся ли по цепочке уже повышенный Интеллект.'],
  ['kibbles-enchanting-0ac0939fc5ed', 'Неясно, как сочетаются бонусы +5 и +10.'],
  ['kibbles-psionics-4c373be98b4d', 'Требования к настройке неоднозначны.'],
  ['hamund-v3-item-dragon-influence-quill', 'Согласуйте выбор дополнительных целей для «Массового внушения».'],
  ['hamund-v3-item-demonic-tongue-staff', 'Не заданы восстановление зарядов и СЛ спасброска от демонического разложения.'],
  ['hamund-v3-item-dark-reach-helm', 'СЛ дополнительных спасбросков не указана.'],
  ['hamund-v3-item-natures-wrath', 'СЛ дополнительных спасбросков не указана.'],
  ['hamund-v3-item-artifact-grazzt-heart', 'Не указана характеристика спасброска от развращающего очарования.'],
  ['hamund-v3-item-crown-of-draconic-dominion', 'Для иммунитета к очарованию указаны два срока — 1 час и 24 часа.'],
  ['broodslinger', 'Не указано, какая болезнь соответствует каждому результату к6.'],
  ['reference-hamund-v2-shadow-hunter-bow', 'Не указаны редкость и требование настройки.'],
  ['reference-hamund-v2-endless-fear-curse', 'Условие непрерывной видимости в течение 24 часов требует уточнения.'],
]);
export const itemLimitation = (id:string) => limitations.get(id);

// Completeness of the transcription is independent of whether the rule
// supplies every parameter. Never infer a DC or ability from this map.
const originalOmissions = new Map<string,number>([
  ['hamund-v3-item-demonic-tongue-staff',97],
  ['hamund-v3-item-dark-reach-helm',91],
  ['hamund-v3-item-natures-wrath',99],
  ['hamund-v3-item-artifact-grazzt-heart',101],
  ['broodslinger',474],
]);
export const omissionPage = (id:string) => originalOmissions.get(id);
// A translation alone cannot establish that the author omitted a value.
const translationNotes = new Map<string,['missing'|'ambiguous', string]>([
  ['hamund-v1-item-horror-skull-held',['missing','СЛ спасброска для черепа отдельно не указана']],
  ['hamund-v1-item-mystery-lenses',['ambiguous','«Подглядывание» — название из перевода']],
  ['hamund-v2-item-soul-destroyer-dagger-barghest-fangs',['missing','Тип дополнительного урона']],
  ['hamund-v1-item-distorted-time-cloak-androsphinx',['ambiguous','на 7 существ']],
  ['hamund-v1-item-basilisk-gaze-poison',['missing','Точная скорость']],
  ['hamund-v1-item-petrifying-dagger',['ambiguous','неясное определение цели']],
  ['hamund-v1-item-polluted-breath-potion',['missing','Продолжительность в этом']],
  ['hamund-v1-item-detect-thoughts',['missing','СЛ зелья']],
  ['hamund-v1-item-rage',['missing','Общая продолжительность']],
  ['hamund-v1-item-celestial-crown-held',['missing','нет правила восстановления']],
  ['hamund-v1-item-lycanthropy-cloud-held',['ambiguous','Последствия для иных']],
  ['hamund-v1-item-siege-potion',['missing','Длительность действия зелья']],
  ['hamund-v1-item-defiled-soul-stone-held',['missing','Какое действие требуется']],
  ['hamund-v1-item-sensory-potion',['missing','Длительность в описании']],
  ['hamund-v1-item-desert-tyrant-amulet',['ambiguous','в русском переводе неоднозначно']],
  ['hamund-v1-item-divine-justice-held',['ambiguous','СЛ ауры']],
  ['hamund-v2-item-forest-amulet',['missing','Дальность его чувств']],
  ['hamund-v2-item-healer-bane-poison',['missing','Продолжительность самого отравления']],
  ['hamund-v2-item-swarm-charms',['missing','уже повышенного Интеллекта']],
  ['reference-hamund-v2-shadow-hunter-bow',['missing','Редкость в проверенном']],
  ['reference-hamund-v2-endless-fear-curse',['ambiguous','непрерывной прямой видимости']],
]);
export function translationFinding(id:string){
  const note=translationNotes.get(id);
  if(note)return note[0]==='missing'?'translation-omission':'translation-ambiguity';
}
export function translatedEffect(id:string,effect:string){
  const note=translationNotes.get(id);
  if(!note || !effect.includes(note[1]))return;
  const label=note[0]==='missing'?'В переводе нет уточнения.':'Требуется сверка с оригиналом.';
  const text=effect.replace(/; приложение (?:её )?не [^.]+\./g,'.')
    .replace(/ Приложение не [^.]+\./g,'')
    .replace(' и не назначена приложением','')
    .replace('на этой странице','в описании')
    .replace('Книга не уточняет','Перевод не уточняет')
    .replace('в книге не указана','в переводе не указана')
    .replace('Это необычное число пока не подтверждено английским оригиналом.','')
    .replace('Применимость необходимо уточнить по английскому оригиналу.','')
    .replace('Последнее условие необычно и нуждается в сверке с английским оригиналом; оно не заменено на отсутствие видимости.','')
    .trim();
  return {label,text};
}
export function sourceFinding(id:string){
  if(id==='kibbles-enchanting-0ac0939fc5ed')return 'target-interpretation';
  if(id==='kibbles-psionics-4c373be98b4d')return 'table-only';
  if(id==='hamund-v3-item-crown-of-draconic-dominion')return 'original-conflict';
  if(id==='hamund-v3-item-dragon-influence-quill')return 'target-interpretation';
  if(omissionPage(id))return 'original-omission';
}
