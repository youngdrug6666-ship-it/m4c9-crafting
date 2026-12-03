/** Original PDF186, rechecked: start within1 minute; successful paper ritual takes10.
 * Correct display of legacy source notes without rewriting stored operations/batches.
 */
export function hamundConditionText(text:string):string {
 return text.replace(/1 минута на успешное завершение/g,'10 минут на успешное завершение');
}
export function hamundSourceNote(text:string,hasWorkingRecipe:boolean):string {
 if(!hasWorkingRecipe)return text;
 return text.replace(/Применение компонентов и рецепты из колонки «Крафт» не автоматизированы[.;]/g,'Применение компонентов проводится вручную; проверенные рецепты доступны по ссылкам.').replace('Крафт/чернила/заклинания/применение не автоматизированы','Чернила/заклинания/применение не автоматизированы; проверенные рецепты доступны по ссылкам').replace('Только разделка, применение и колонка «Крафт» пока не автоматизированы.','Применение проводится мастером; проверенные рецепты доступны по ссылкам.').replace('Указатель сохранён, но рецепт по нему не создан;','Проверенный рецепт доступен по ссылке;');
}

/** Original16: creation does not perform attunement or a long rest. */
export function hamundCraftUseWarnings(recipe:{ingredients:Array<{materialId:string}>}):string[]{
 return recipe.ingredients.some(i=>/^hamund-v1-vampire(?:-spawn)?-/.test(i.materialId))?['Вампирические останки: проклятие при настройке и длительном отдыхе поPDF16 не автоматизировано. Изготовление не выполняет настройку или отдых; эти действия проводятся отдельно мастером.']:[];
}
