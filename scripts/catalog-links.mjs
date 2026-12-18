export function catalogLinks(records) {
  const key = (source, section, id) => JSON.stringify([source, section, id]);
  const counts = new Map(), products = new Set();
  for (const row of records) {
    const k = key(row.source, row.section, row.id);
    counts.set(k, (counts.get(k) ?? 0) + 1);
    if (row.section === 'items') {
      for (const id of row.related ?? []) products.add(key(row.source,'recipes',id));
    }
  }
  return row => {
    const {source,section,id,related=[]} = row;
    const k = key(source,section,id);
    const has = (type,target) => counts.has(key(source,type,target));
    const issues = [];
    if (counts.get(k)>1) issues.push('duplicate-card');
    if (new Set(related).size !== related.length) issues.push('duplicate-link');
    if (section==='recipes' && !products.has(k)) issues.push('missing-product');
    if (section==='items' && !related.length) issues.push('missing-recipe-link');
    // Reference-only items can point back to a source material instead of a recipe.
    const broken = related.filter(target => {
      if (section==='items') return !has('recipes',target) &&
        !(row.blocked && has('materials',target));
      if (section==='materials') return !has('monsters',target) &&
        !(target!==id && has('materials',target)) && !has('items',target);
      return !['items','materials','recipes','monsters'].some(type=>has(type,target));
    });
    return {issues,broken};
  };
}

// Preserve the original diagnostics. Only fields explained by explicit
// creature context are exempt from the fixed-stat completeness count.
export function classifyCard(row){
 const contextual=[],unresolved=[];
 for(const issue of row.missing){
  if(row.section==='monsters'&&row.variableStats&&/^missing-(challenge|size|creatureType)$/.test(issue))contextual.push(issue);
  else unresolved.push(issue);
 }
 const route=row.kibblesOrigin;
 return {contextual,unresolved,broken:row.broken,
  needsReview:!!(unresolved.length||row.broken.length),
  acquisitionReview:['unconfirmed','insufficient-example'].includes(route)?route:undefined};
}
