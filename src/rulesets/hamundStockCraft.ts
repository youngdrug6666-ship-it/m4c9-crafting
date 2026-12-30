import type {HamundRecipe} from '../private/hamundRecipes';
import referenceHarvest from '../encyclopedia/hamundV1ReferenceHarvest.json';

// Tome I, checked both ways against the harvest and crafting tables. These
// parts can already be recorded in inventory. No automatic harvest or reward.
interface Review {
  name: string;
  entry: number;
  donor: string;
  part: string;
  sourcePage: number;
  recipePage: number;
  profession: 'wonderworker'|'artificer';
  rarity: 'rare'|'uncommon';
}
const reviews = new Map<string, Review>([
  ['hamund-v1-craft-troll-amulet-held', {name:'Амулет Тролля',entry:2,donor:'troll',part:'heart',sourcePage:124,recipePage:155,profession:'artificer',rarity:'rare'}],
  ['hamund-v1-craft-night-hag-dreamcatcher-held', {name:'Ловец Снов Ночной Карги',entry:7,donor:'night-hag',part:'hair',sourcePage:72,recipePage:167,profession:'wonderworker',rarity:'uncommon'}],
  ['hamund-v1-craft-nightmare-skull-held', {name:'Череп Кошмаров',entry:4,donor:'night-hag',part:'skull',sourcePage:72,recipePage:181,profession:'wonderworker',rarity:'rare'}],
  ['hamund-v1-craft-deception-skull-held', {name:'Череп Обмана',entry:5,donor:'green-hag',part:'skull',sourcePage:71,recipePage:181,profession:'artificer',rarity:'uncommon'}],
  ['hamund-v1-craft-horror-skull-held', {name:'Череп Ужаса',entry:7,donor:'sea-hag',part:'skull',sourcePage:72,recipePage:181,profession:'artificer',rarity:'rare'}],
]);

export function reviewedStockPart(id:string) {
  const review = reviews.get(id);
  if (!review) return;
  const donor = referenceHarvest.find(row=>row.id==='hamund-v1-'+review.donor);
  const part = donor?.materials.find(row=>row.key===review.part);
  const unit=review.part==='hair'?'мешочек':'шт.';
  if (!donor || !part || part.pdfPage!==review.sourcePage || part.quantity!==1 || part.unit!==unit) return;
  const materialId = donor.id+'-'+part.key;
  const condition = review.part==='heart'
    ? 'Используйте сердце тролля. По книге из отделённого сердца новый тролль не вырастает.'
    : 'Подтвердите вид карги и получение трофея у мастера. При полном провале разделки есть риск заразиться болезнью карги.';
  const requirementOriginal='Нужен подтверждённый трофей в запасах. '+condition;
  const reviewId='hamund-v1-stock-'+review.sourcePage+'-'+review.recipePage+'-'+review.entry;
  return {review,donor,requirementOriginal,reviewId,ingredient:{materialId,name:part.name,sourcePdfPage:part.pdfPage,quantity:1,unit:part.unit}};
}

function matchesReview(row:HamundRecipe,review:Review) {
  return row.name===review.name && row.bookId==='hamund-v1-ru' && row.ruleSetId==='hamund-v1-crafting'
    && row.verification==='source-verified' && row.pdfPage===review.recipePage && row.printedPage===review.recipePage-1
    && row.itemId===row.id.replace('-craft-','-item-') && !row.variant && !row.itemChoice
    && row.familyId==='hamund-v1-craft-source-'+review.recipePage+'-'+review.entry
    && row.profession===review.profession && row.kind==='other';
}

export function restoreStockRecipe(row:HamundRecipe):HamundRecipe {
  const part = reviewedStockPart(row.id);
  if (!part || row.status!=='blocked' || row.ingredients.length || !matchesReview(row,part.review)) return row;
  // The earlier reference view already corrected the troll amulet to rare (I, p. 155).
  const previousRarity=part.review.donor==='troll'?'uncommon':part.review.rarity;
  if(row.rarity!==previousRarity) return row;
  const {blockedReason: _hold,...rest} = row;
  return {...rest, status:'available', rarity:part.review.rarity, ingredients:[part.ingredient],
    requirementOriginal:part.requirementOriginal,reviewId:part.reviewId};
}

// Re-validate the exact source, dose and donor before debiting stock.
// Never let an imported variation silently broaden the reviewed allowance.
export function checkStockRecipe(row:HamundRecipe) {
  const part = reviewedStockPart(row.id);
  if (!part) return false;
  const i=row.ingredients[0], expected=part.ingredient;
  if (row.status!=='available' || row.blockedReason || !matchesReview(row,part.review)
    || row.rarity!==part.review.rarity || row.ingredients.length!==1
    || row.requirementOriginal!==part.requirementOriginal || row.reviewId!==part.reviewId
    || i.materialId!==expected.materialId || i.unit!==expected.unit || i.quantity!==expected.quantity
    || i.sourcePdfPage!==expected.sourcePdfPage || i.name!==expected.name)
    throw new Error('Вид трофея, расход или условия изготовления расходятся с проверенной записью Хамунда.');
  return true;
}
