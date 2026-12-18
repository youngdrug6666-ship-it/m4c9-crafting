// Measure the evidence shown by material cards separately from playable actions.
export function materialRoute(row, monsters) {
 const donors=monsters.filter(m=>m.source===row.source && row.related?.includes(m.id));
 if(/^hamund-v[123]-ru$/.test(row.source)){
  if(!row.harvest || !donors.length)return 'missing';
  return donors.some(m=>m.action?.startsWith('/harvest?'))?'donor-action':'donor-reference';
 }
 if(row.source!=='heliana-en-v2')return 'missing';
 const [path,query]=(row.action??'').split('?');
 const params=new URLSearchParams(query);
 if(path==='/workshop'&&params.get('activity')==='processing'&&params.get('helianaResource'))return row.kind==='Сырьё'?'gather':'refine';
 if(path!=='/harvest')return 'missing';
 if(params.get('helianaHunt')&&params.get('helianaPart')&&donors.length)return 'hunt';
 if(params.get('helianaType')&&params.get('helianaComponent'))return 'anatomy';
 if(params.get('helianaEssence')&&params.get('helianaCr'))return 'essence';
 return 'missing';
}
