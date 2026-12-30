const rarityNames:Record<string,string>={'обычная':'Обычный','необычная':'Необычный','редкая':'Редкий','очень редкая':'Очень редкий','легендарная':'Легендарный',common:'Обычный',uncommon:'Необычный',rare:'Редкий','very rare':'Очень редкий',legendary:'Легендарный',artifact:'Артефакт',nonmagical:'Немагический',mundane:'Немагический'};
export const referenceRarity=(value:string)=>value.split('/').map(part=>rarityNames[part.trim().toLowerCase().replaceAll('-',' ')]??part.trim()).join(' / ');
export function referenceAmount(quantity:number|undefined,unit?:string):string {
 if(quantity===undefined||!Number.isFinite(quantity)||quantity<=0)return 'Количество не подтверждено';
 const fraction=Math.abs(quantity-1/3)<1e-10?'⅓':Math.abs(quantity-2/3)<1e-10?'⅔':
  Math.abs(quantity-.5)<1e-10?'½':Math.abs(quantity-.25)<1e-10?'¼':String(Number(quantity.toPrecision(10)));
 return fraction+(unit?' '+unit:'');
}
