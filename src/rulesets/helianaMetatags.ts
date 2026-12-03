// EN PDF 93, 127. The GM chooses how a matching source affects a recipe.
export function helianaMetatagEligibility(
  allowedTags: readonly string[],
  harvestedTags: readonly string[],
  policy: 'off' | 'advantage' | 'required',
) {
  const matched = allowedTags.length > 0 && allowedTags.some(tag => harvestedTags.includes(tag));
  return {
    allowed: policy !== 'required' || allowedTags.length === 0 || matched,
    advantage: policy === 'advantage' && matched,
  };
}
