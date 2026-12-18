import data from './materialProperties.json';
import groups from './materialRuleGroups.json';
import type {FieldState,MaterialProperties,SourceReference} from './types';
const basisReferences:Record<string,Record<'price'|'weight',SourceReference[]>>={
 'hamund-v1-ru':{price:[{bookId:'hamund-v1-ru',edition:'v1-ru-1.9',pdfPage:7,printedPage:6}],weight:[{bookId:'hamund-v1-ru',edition:'v1-ru-1.9',pdfPage:8,printedPage:7}]},
 'hamund-v2-ru':{price:[{bookId:'hamund-v2-ru',edition:'volume-ii-ru-1.1',pdfPage:7,printedPage:6}],weight:[{bookId:'hamund-v2-ru',edition:'volume-ii-ru-1.1',pdfPage:8,printedPage:7}]},
 'hamund-v3-ru':{price:[{bookId:'hamund-v3-en',edition:'1.0',pdfPage:7,printedPage:6}],weight:[{bookId:'hamund-v3-en',edition:'1.0',pdfPage:8,printedPage:7}]},
};
/** Unit means the listed component, vial or entire package; never subdivide a bag into its contents. */
export function harvestValueBasis(bookId:string,field:'price'|'weight'):FieldState<'per-unit'|'whole-yield'|'variable'> {
 const references=basisReferences[bookId]?.[field];
 return references?{status:'confirmed',value:'per-unit',references}:
  {status:'missing',reason:'Единичная или общая база не сверена для этого источника.'};
}
export function harvestValueIsPerUnit(bookId:string,field:'price'|'weight'):boolean {
 const basis=harvestValueBasis(bookId,field);return basis.status==='confirmed'&&basis.value==='per-unit';
}
const spectatorRitual=[
 'Четыре глаза бехолдера на стеблях входят в состав ритуала призыва наблюдателя с другого плана. Время проведения и стоимость ритуала в описании не указаны.',
 'По «Бестиарию» призыватель выбирает место или сокровище. Наблюдатель охраняет его 101 год и по умолчанию пропускает только призывателя. Тот может изменить порядок доступа.',
 'Если охраняемый предмет украден или уничтожен раньше срока, наблюдатель исчезает. Иначе он остаётся на посту до конца службы, после чего свободен.',
];
const isBeholderStalk=(id:string)=>/^hamund-v1-beholder-eyestalk-(?:[1-9]|10)$/.test(id);
export const materialProperties:MaterialProperties[]=data.map(row=>({
 materialId:row.materialId,summary:row.summary,independentUses:isBeholderStalk(row.materialId)?[...spectatorRitual]:row.independentUses,
 quantityBasis:{status:'confirmed',value:'whole-yield',references:[{bookId:row.bookId,edition:row.edition,pdfPage:row.pdfPage}]},
 priceBasis:harvestValueBasis(row.bookId,'price'),weightBasis:harvestValueBasis(row.bookId,'weight'),
 references:[{bookId:row.bookId,edition:row.edition,pdfPage:row.pdfPage},
   ...(isBeholderStalk(row.materialId)?[{bookId:'mm-2014',edition:'2014',pdfPage:162,printedPage:160}]:[])],verificationStatus:row.verificationStatus as MaterialProperties['verificationStatus'],
}));
const byId=new Map(materialProperties.map(row=>[row.materialId,row]));
const prices=new Map(data.filter(row=>'priceDisplay' in row).map(row=>[row.materialId,row.priceDisplay]));
export const findMaterialProperties=(id:string)=>byId.get(id);
export const referenceMaterialPrice=(id:string)=>prices.get(id);
export const materialRuleGroups=(ids:readonly string[])=>groups.filter(group=>group.materialIds.some(id=>ids.includes(id)));
