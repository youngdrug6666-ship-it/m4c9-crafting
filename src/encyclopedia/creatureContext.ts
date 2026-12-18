/** Variable stat blocks are presentation data. Never feed their labels to CR or loot calculations. */
export interface CreatureContext {
  aliases: string;
  challengeLabel: string;
  note: string;
  creatureType?: string;
  size?: string;
  source: string;
}
const ages: Record<string,string> = {
  wyrmling:'Shadow Dragon Wyrmling', young:'Young Shadow Dragon',
  adult:'Adult Shadow Dragon', ancient:'Ancient Shadow Dragon',
};
export function creatureContext(id:string): CreatureContext | undefined {
  const ancestry = /^hamund-v1-half-(white|black|green|blue|red|gold|copper|silver|brass|bronze)-dragon$/.exec(id)?.[1];
  if (ancestry) return {
    aliases:'Half-'+ancestry[0].toUpperCase()+ancestry.slice(1)+' Dragon',
    challengeLabel:'По исходному существу и шаблону',
    source:'SRD 5.1, 320–321',
    note:'Цвет обозначает происхождение. Размер и тип сохраняются от исходного зверя, гуманоида, великана или монстра. Для сохранения ПО без пересчёта у существ не крупнее Большого исходный ПО должен быть не ниже 2, у Огромных — не ниже 7, у Громадных — не ниже 8. Иначе пересчитайте ПО после применения шаблона.',
  };
  const age = /^hamund-v1-(wyrmling|young|adult|ancient)-shadow-dragon$/.exec(id)?.[1];
  if (age) return {
    aliases:ages[age], creatureType:'dragon', challengeLabel:'По характеристикам дракона',
    source:'Monster Manual 2014, RU PDF 100–101',
    note:'Теневой дракон сохраняет базовые характеристики исходного дракона с изменениями по шаблону. Для разделки берите размер и ПО конкретного существа. Один возраст не определяет его ПО.',
  };
  if(id==='hamund-v1-mephit') return {
    aliases:'Mephit', creatureType:'elemental', size:'small', challengeLabel:'1/4 или 1/2 по виду',
    source:'Monster Manual 2014, 5e14.dnd.su/bestiary/228–233',
    note:'ПО 1/4 у грязевого, дымового и парового мефитов. ПО 1/2 у пылевого, ледяного и магмового. Таблица разделки общая.',
  };
}
