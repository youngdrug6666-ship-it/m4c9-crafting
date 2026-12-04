// Kibbles PDF 17, 20. Unmodified yields, chosen to match the creature's anatomy.
export const basicSizes = ['Крошечный','Маленький','Средний','Большой','Огромный','Громадный'] as const;
export const basicCovers = ['Шкура','Панцирь','Чешуя','Без покрова'] as const;
export const basicMaterials = {
  scraps:{id:'kibbles-hide-scraps',name:'Обрезки шкур'},
  hide:{id:'kibbles-hide',name:'Шкура'},
  shell:{id:'kibbles-medium-shell',name:'Средний панцирь'},
  largeShell:{id:'kibbles-material-3d5a2626a3e6',name:'Большой панцирь'},
  scales:{id:'kibbles-scales',name:'Чешуя'},
  meat:{id:'kibbles-common-meat',name:'Обычное мясо'},
  produce:{id:'kibbles-fresh-ingredients',name:'Обычные свежие ингредиенты'},
};

export type BasicYield = {id:string;name:string;dice:number;sides:number;fixed:number};
const fixed = (material: keyof typeof basicMaterials, count: number): BasicYield =>
  ({...basicMaterials[material],fixed:count,dice:0,sides:0});
const roll = (material: keyof typeof basicMaterials, dice: number, sides: number): BasicYield =>
  ({...basicMaterials[material],fixed:0,dice,sides});

export function kibblesBasicPlan(size: typeof basicSizes[number], cover: typeof basicCovers[number], plant: boolean) {
  const index = basicSizes.indexOf(size);
  if (index < 1) return {dc:null,yields:[]};
  const dc = [0,12,10,12,14,14][index];
  if (index === 1) return {dc,yields: !plant && cover === 'Шкура' ? [roll('scraps',1,4)] : []};
  const food = plant ? 'produce' : 'meat';
  const yields = [index===2 ? fixed(food,1) : index===3 ? roll(food,1,4) : index===4 ? roll(food,2,6) : roll(food,3,8)];
  if (!plant && cover==='Шкура') yields.unshift(fixed('hide',[0,0,1,5,10,15][index]));
  if (!plant && cover==='Панцирь') yields.unshift(fixed(index===2?'shell':'largeShell',Math.max(1,index-2)));
  if (!plant && cover==='Чешуя') yields.unshift(roll('scales',[0,0,2,3,6,9][index],6));
  return {dc,yields};
}

// Special meat upgrades replace part of the ordinary yield rather than adding to it.
export const kibblesMeatGrades = [
  {id:'kibbles-uncommon-meat',name:'Необычное мясо',minCr:5,extraDc:3},
  {id:'kibbles-rare-meat',name:'Редкое мясо',minCr:10,extraDc:5},
  {id:'kibbles-very-rare-meat',name:'Очень редкое мясо',minCr:17,extraDc:7},
  {id:'kibbles-legendary-meat',name:'Легендарное мясо',minCr:21,extraDc:9},
] as const;

export function upgradeKibblesMeat(drops: readonly {id:string;name:string;quantity:number}[], gradeId: string,
  quantity: number, challenge: number, check: number, baseDc: number) {
  const grade = kibblesMeatGrades.find(row => row.id === gradeId);
  const meat = drops.find(row => row.id === basicMaterials.meat.id);
  if (!grade || !meat || !Number.isFinite(challenge) || challenge < grade.minCr ||
      !Number.isSafeInteger(quantity) || quantity < 1 || quantity > Math.floor(meat.quantity / 2)) {
    throw new Error('Проверьте ПО и количество особого мяса. Заменить можно до половины обычного мяса.');
  }
  if (!Number.isFinite(check) || check < baseDc + grade.extraDc) return drops;
  return [...drops.map(row => row === meat ? {...row,quantity:row.quantity-quantity} : row),
    {id:grade.id,name:grade.name,quantity}];
}

// Kibbles p.20. A failed modifier preserves the ordinary harvested material.
export const kibblesCoverModifiers = {
  sturdy:{name:'Прочная', minCr:8, extraDc:4},
  resistant:{name:'Стойкая', minCr:8, extraDc:5},
  dragon:{name:'Драконья', minCr:14, extraDc:8},
} as const;

export function resolveKibblesCoverModifier(input: {
  modifier:keyof typeof kibblesCoverModifiers;
  ordinaryQuantity:number; replacementQuantity:number; challenge:number; check:number; baseDc:number;
  cover:'Шкура'|'Чешуя'; armorClass?:number; resistanceType?:string; dragonConfirmed?:boolean;
}) {
  if (input.cover !== 'Шкура' && input.cover !== 'Чешуя') throw new Error('Для особого покрова нужна шкура или чешуя.');
  const rule = kibblesCoverModifiers[input.modifier];
  if (!rule || !Number.isSafeInteger(input.ordinaryQuantity) || input.ordinaryQuantity < 1 ||
      !Number.isSafeInteger(input.replacementQuantity) || input.replacementQuantity < 1 ||
      input.replacementQuantity > Math.floor(input.ordinaryQuantity / 2) ||
      !Number.isFinite(input.challenge) || input.challenge < rule.minCr ||
      !Number.isFinite(input.check) || !Number.isFinite(input.baseDc) || input.baseDc < 1) {
    throw new Error('Проверьте ПО, итог проверки и количество. Особый материал заменяет не более половины добычи.');
  }
  if (input.modifier === 'sturdy' && (!Number.isFinite(input.armorClass) || input.armorClass! < 16)) {
    throw new Error('Для прочного материала нужен КД существа не ниже 16.');
  }
  if (input.modifier === 'resistant' && (!input.resistanceType || !Object.hasOwn(kibblesElementLabels,input.resistanceType))) {
    throw new Error('Укажите подтверждённое сопротивление стихии.');
  }
  if (input.modifier === 'dragon' && (input.cover !== 'Чешуя' || !input.dragonConfirmed || !input.resistanceType || !Object.hasOwn(kibblesElementLabels,input.resistanceType))) {
    throw new Error('Подтвердите дракона, чешую и соответствующий тип сопротивления.');
  }
  const upgraded = input.check >= input.baseDc + rule.extraDc ? input.replacementQuantity : 0;
  return {ordinary:input.ordinaryQuantity-upgraded, special:upgraded,
    extraDc:rule.extraDc, resistanceType:input.modifier==='sturdy'?undefined:input.resistanceType?.trim()};
}

export const kibblesSturdyCovers = [
  {id:'kibbles-sturdy-hide',name:'Прочная шкура'},
  {id:'kibbles-sturdy-scales',name:'Прочная чешуя'},
] as const;

export const kibblesElementLabels: Record<string,string> = {
  fire:'огонь', cold:'холод', acid:'кислота', lightning:'электричество', thunder:'звук',
};
export const kibblesResistantCovers = Object.entries(kibblesElementLabels).flatMap(([type,label]) => [
  {id:'kibbles-resistant-'+type+'-hide',name:'Стойкая шкура · '+label,kind:'resistant'},
  {id:'kibbles-resistant-'+type+'-scales',name:'Стойкая чешуя · '+label,kind:'resistant'},
  {id:'kibbles-dragon-'+type+'-scales',name:'Драконья чешуя · '+label,kind:'dragon'},
]);
