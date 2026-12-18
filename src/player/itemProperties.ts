import {findItemDescription,descriptionSourceName} from '../encyclopedia/descriptions';
export interface ItemProperties {attunement:boolean|undefined;incomplete:boolean;attunementRestrictions?:string;source:string;page:number;effects:string[]}
/** Compatibility projection; all screens resolve the same structured description. */
export function itemProperties(id:string,englishName='',related:readonly string[]=[]):ItemProperties|undefined {
 const description=findItemDescription(id,englishName,related);
 if(!description)return undefined;
 const source=description.references[0];
 return {incomplete:description.verificationStatus!=='confirmed',attunement:description.attunement.status==='confirmed'?description.attunement.value.required:undefined,attunementRestrictions:description.attunement.status==='confirmed'?description.attunement.value.restrictions:undefined,source:descriptionSourceName(source.bookId),page:source.pdfPage!,effects:description.effects};
}
