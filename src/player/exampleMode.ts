const examples = ['zombie','forest','potion','artisan'] as const;
const selected = typeof location==='undefined' ? null : new URLSearchParams(location.search).get('example');
export const example = examples.find(key=>key===selected);
export const inExample = !!example;
