import type {RecipeReferenceVariant} from './types';
import {hamundCraftReference} from '../player/hamundCraftReference';
import {referenceRarity} from './format';

type Entry=[page:number,ingredient:string,quantity:number|undefined,unit:string,reason:string,rarity?:string];
const angel='Для останков ангелов отдельно разрешите риск проклятия при разделке. Обычные останки другого существа не заменяют этот компонент.';
const empyrean='Владелец останков или сделанного из них предмета автоматически проваливает спасбросок против «Наблюдения» божественного родителя эмпирея. Мастер отслеживает владельца и действие эффекта вручную.';
const artisan='В рецепте назван ремесленник. Его соответствие одной из шести профессий книги не установлено. Мастер определяет исполнителя отдельно.';
const spine='В запасах учитывается набор оставшихся позвоночников, а нужен один. Уточните фактическое количество до ручного расхода.';
const lycan='Сохраните вид ликантропа и согласуйте получение крови с мастером. Кровь обычного зверя не подходит.';
const deathKnight='Запишите конкретного рыцаря смерти, от которого получен компонент. Эффект связан с ним, а общий запас не хранит личность донора.';
const refs:Record<string,Entry>={
 'titanic-ship':[180,'Панцирь тараска',1,'шт.','Для артефакта нет базовой цены и срока. До изготовления отдельно согласуйте этапы извлечения панциря.'],
 'dragon-stone-adult-held':[158,'Сердце взрослого дракона',1,'шт.','В таблице добычи взрослого дракона сердца нет. СЛ и выход определяет мастер. Сердце древнего дракона относится к легендарному варианту.'],
 'celestial-power-potion-held':[161,'Кровь эмпирея',1,'флакон',empyrean],
 'dragon-strength-wyrmling-held':[160,'Кровь дракона-вирмлинга',1,'флакон','Для необычного варианта нужна кровь вирмлинга. Получение компонента для этого возраста не подтверждено.'],
 'defilement-held':[162,'Проклятая кровь',1,'флакон',deathKnight],
 'sahuagin-held':[162,'Кровь сахуагина',1,'флакон','В строке изготовления приведена только кровь. В описании дополнительно названы три ингредиента без количества. Их расход определяет мастер.'],
 'lich-censer-held':[163,'Дым лича',1,'флакон','В таблице добычи указан прах лича, в рецепте — дым. Способ превращения праха в дым не установлен. Сохраните связь с личом и его филактерией.'],
 'celestial-crown-held':[165,'Сердце эмпирея',1,'шт.',empyrean],
 'negative-energy-crystal-held':[166,'Глаз тирана смерти',1,'шт.',artisan,'very-rare'],
 'dracolich-censer-held':[166,'Дым демилича',1,'флакон','Рецепт называет демилича, но действие курильницы связано с исходным драколичем. Мастер должен разрешить расхождение до выбора донора.'],
 'moon-concealment-held':[169,'Кровь ликантропа',1,'флакон',lycan],
 'celestial-helmet-held':[170,'Глаз солара',2,'шт.',angel],
 'lycanthropy-cloud-held':[170,'Кровь ликантропа',1,'флакон',lycan+' СЛ заражения относится к применению яда.'],
 'defiled-soul-stone-held':[172,'Камень души',1,'шт.','До изготовления подтвердите происхождение камня у ночной карги и отдельно запишите заключённую душу.'],
 'gargoyle-wing-cloak-held':[175,'Крыло горгульи',2,'шт.','Разделка даёт общую запись «Крылья горгульи». Проверьте, сколько отдельных крыльев в ней учтено, прежде чем списывать пару.'],
 'ancient-roar-horn-held':[178,'Голосовые связки андросфинкса',1,'комплект',artisan],
 'angel-robe-held':[155,'Кожа девы',undefined,'',angel+' Количество кожи в рецепте не указано.'],
 'divine-justice-held':[155,'Кость планетара',1,'шт.',angel],
 'fire-arrow-held':[171,'Игольчатый позвоночник дьявола',1,'шт.',spine],
 'fire-bolt-held':[171,'Игольчатый позвоночник дьявола',1,'шт.',spine],
 'black-heart-held':[182,'Сердце рыцаря смерти',1,'шт.',deathKnight],
 'transmission-helmet-held':[183,'Голова эттина',1,'шт.','Указан расход на один шлем. Для связанной пары нужны две разные головы одного эттина. Отметьте общего донора до изготовления.'],
 'dragon-fury-held':[185,'Мешок дыхания',1,'шт.','Рецепт называет мешок дыхания, а описание — вторичный мешок. Мастер определяет нужный орган. Возраст сам по себе противоречие не разрешает.'],
};
// References only. A matching component never implies that the operation
// is executable or that a stock unit can be converted automatically.
const verifiedParts=new Map<string,[string,number]>([
 ['titanic-ship',['tarrasque-carapace',121]],
 ['celestial-power-potion-held',['empyrean-blood',139]],
 ['celestial-crown-held',['empyrean-heart',139]],
 ['defilement-held',['death-knight-blood',107]],
 ['negative-energy-crystal-held',['death-tyrant-eye',14]],
 ['ancient-roar-horn-held',['androsphinx-cords',118]],
 ['black-heart-held',['death-knight-heart',107]],
 ['transmission-helmet-held',['ettin-heads',140]],
]);
const ages=[['вирмлинга','uncommon'],['молодого дракона','rare'],['взрослого дракона','very-rare'],['древнего дракона','legendary']] as const;
type Held={id:string;bookId?:string;profession?:string;rarity?:string;kind?:string;status?:string;pdfPage?:number;ingredients:readonly unknown[]};
export function hamundHeldVariants(r:Held):RecipeReferenceVariant[]|undefined{
 const prefix='hamund-v1-craft-';
 if(r.bookId!=='hamund-v1-ru'||r.status!=='blocked'||r.ingredients.length||!r.id.startsWith(prefix))return;
 const key=r.id.slice(prefix.length);
 if(!Object.hasOwn(refs,key))return;
 const [page,name,quantity,unit,reason,corrected]=refs[key];
 if(r.pdfPage!==page)return;
 const choices:readonly (readonly [string,string|undefined])[]=key==='dragon-fury-held'?ages:[['',corrected??r.rarity]];
 return choices.map(([age,rarity])=>{
  const facts=hamundCraftReference({...r,rarity});
  if(key==='titanic-ship')facts.push({label:'Профессия',value:'Артефактор'});
  if(reason===artisan)facts.push({label:'Профессия',value:'Ремесленник'});
  const ingredients:RecipeReferenceVariant['ingredients']=[{name:age?name+' '+age:name,quantity,unit}];
  const part=verifiedParts.get(key);
  if(part)ingredients[0].id='hamund-v1-'+part[0];
  if(key==='sahuagin-held')for(const extra of ['Морские водоросли','Ракушки','Рыбья чешуя'])ingredients.push({name:extra});
  return {id:r.id+':reference:'+page+':'+rarity,label:referenceRarity(rarity??''),rarity,ingredients,facts,conditions:[],
   references:(part?[page,part[1]]:[page]).map(pdfPage=>({bookId:'hamund-v1-ru',edition:'v1-ru-1.9',pdfPage})),status:'blocked',blockedReason:reason};
 });
}
