// Thieves’ Gallery and Shadow of the Dragon Queen, legacy profiles only.
// 5e.tools/bestiary/{holga-kilgore,forge-fitzwilliam}-hattg.html;
// onyx5e.com/en/bestiary/{edgin-darvis,simon-aumar,doric,xenk-yendar,amelia-ghallen}/
const people=new Map([
 ['APhCDixH5wsW2TcM','Edgin Darvis',110,5,[14,16,14,14,16,18]],
 ['JNkaGRKV37XbPyce','Holga Kilgore',120,5,[19,14,16,11,16,13]],
 ['NbMuQNvJCfHTAJpy','Forge Fitzwilliam',110,8,[11,14,13,15,17,20]],
 ['QWTim3yMNOuOMm76','Simon Aumar',99,5,[8,14,13,16,12,17]],
 ['eYIZfCE6jR5LU3FA','Doric',104,5,[12,16,14,16,19,10]],
 ['fMWIy93cpFq0JBns','Xenk Yendar',157,10,[19,11,16,14,16,17]],
 ['udx0dIR7rfI3pz83','Amelia Ghallen',58,3,[16,13,14,10,11,10],'DSotDQ'],
].map(([id,title,hp,cr,scores,book='D&D:HaT'])=>['tracker-'+id,{title,hp,cr,scores,book}]));

import {readFileSync as read, writeFileSync as write} from 'node:fs';
import {join} from 'node:path';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {IDBFactory} from 'fake-indexeddb';

// node scripts/import-tracker.mjs TRACKER_ROOT RUNTIME_SNAPSHOT PRIVATE_REPORT
// Only public species metadata and anatomical evidence. No actor state or prose.
const [root,snapshot,report]=process.argv.slice(2);
assert(root&&snapshot&&report,'Supply tracker checkout, clean bestiary snapshot and private report path');
const json=file=>JSON.parse(read(join(root,file),'utf8').replace(/^\uFEFF/,''));
const hash=value=>createHash('sha256').update(value).digest('hex');
const manifest=json('foundry-data.json');
assert(manifest.files.every(x=>/^data\/foundry-\d+\.b64$/.test(x)));
const bytes=gunzipSync(Buffer.from(manifest.files.map(x=>read(join(root,x),'utf8')).join(''),'base64'));
assert.equal(hash(bytes),manifest.sha256);
const raw=JSON.parse(bytes).monsters;
assert.equal(raw.length,manifest.monsters);
const exported=Object.groupBy(json('monsters_full_export.json'),m=>m.name);
const live=JSON.parse(read(snapshot,'utf8')).rows;
const base=live.filter(r=>!r.pack);
const supplements=json('strahd-supplements.json').monsters;
const sizes={tiny:'tiny',sm:'small',med:'medium',lg:'large',huge:'huge',grg:'gargantuan','средний':'medium','большой':'large','огромный':'huge','маленький':'small'};
const types={'монстр':'monstrosity','чудовище':'monstrosity','животное':'beast','зверь':'beast','нежить':'undead','гуманоид':'humanoid','исчадие':'fiend','элементаль':'elemental','конструкт':'construct','конструкция':'construct','слизь':'ooze','великан':'giant','растение':'plant','фея':'fey','аберрация':'aberration','небожитель':'celestial','дракон':'dragon','среднее исчадье (демон)':'fiend','средний демон (оборотень)':'fiend','средний рой крошечной нежити':'undead','средний рой крошечных зверей':'beast'};
const type=s=>types[s?.toLowerCase()]??(Object.values(types).includes(s)?s:undefined);
const size=s=>sizes[s?.toLowerCase()]??s;
const norm=s=>s?.toLowerCase().replace(/ +\(legacy\)$/,'').replaceAll('ё','е').replace(/[^\p{L}\p{N}]+/gu,'');
const cr=s=>{const [a,b=1]=String(s).replace(',','.').split('/');return Number(a)/Number(b)};
const server=await createServer({configFile:false,optimizeDeps:{noDiscovery:true,include:[]},server:{middlewareMode:true},appType:'custom'});
globalThis.indexedDB=new IDBFactory();
try{
 const runtime=await server.ssrLoadModule('/src/privateRuntime/tables.ts');runtime.installPublicRuntime();
 const {loadPlayerCatalog}=await server.ssrLoadModule('/src/player/catalog.ts');
 const {records,errors}=await loadPlayerCatalog();assert.deepEqual(errors,[]);
 const craft=records.filter(r=>r.section==='monsters'&&r.source!=='tracker');
 const nameIndex=new Map();
 for(const c of craft)for(const text of [c.name,c.aliases]){const k=norm(text);if(!k)continue;if(!nameIndex.has(k))nameIndex.set(k,[]);nameIndex.get(k).push(c)}
 const descriptions=new Map();
 const cards=[],byHash=new Map(),unresolved=[],ambiguous=[];
 const variants=Object.groupBy(raw,m=>m.name);
 for(const m of [...raw,...supplements]){
  const extra=!m.uuid;
  const uuid=m.uuid??'strahd-'+hash(m.name).slice(0,20);
  let rows=extra?[m]:exported[m.name];
  assert(rows?.length,m.name);
  if(rows.length>1){
   for(const test of [x=>x.cr===m.cr&&x.hp===m.hp,x=>Object.keys(m.stats).every(k=>x.stats?.[k]?.score===m.stats[k].score),x=>m.actions?.length&&m.actions.every(a=>[...(x.actions??[]),...(x.features??[])].some(b=>a.name===b.name)),x=>JSON.stringify(x.actions?.map(a=>a.name))===JSON.stringify(m.actions?.map(a=>a.name))]){
    const matches=rows.filter(test);if(matches.length)rows=matches;
   }
  }
  const unique=k=>new Set(rows.map(x=>x[k])).size===1?rows[0][k]:undefined;
  const resolved=base.find(r=>r.uuid===uuid);
  if(rows.length===1)descriptions.set(uuid,rows[0]);
  const originalType=unique('type')||(!extra&&variants[m.name].length===1?resolved?.type:undefined);
  const [name,...aliases]=m.name.split(' / ');
  const card={id:'tracker-'+uuid.split('.').at(-1),uids:[uuid],name,aliases,book:extra?m._supplementPack:m.source.book,edition:m.source?.rules,cr:m.cr,size:size(unique('size')),type:type(originalType),detail:originalType&&originalType.includes(' ')?originalType:undefined};
  if(extra&&m.baseName&&name!==m.baseName)card.aliases.push(m.baseName);
  if(!extra){
   for(const alt of live.filter(r=>r.pack&&r.uuid===uuid)){
    assert.equal(alt.cr,m.cr);card.aliases.push(alt.name);
   }
  }
  // Same title alone is insufficient. Collapse only identical mechanical records.
  const {uuid:ignored,source,...body}=m;
  const fingerprint=hash(JSON.stringify([body,card.size,card.type,card.edition,card.book]));
  if(byHash.has(fingerprint)){byHash.get(fingerprint).uids.push(uuid);continue}
  byHash.set(fingerprint,card);

  const matches=[...new Set([name,...aliases].flatMap(a=>nameIndex.get(norm(a))??[]))].filter(c=>norm(c.name)===norm(name)||aliases.some(alias=>norm(alias)&&norm(alias)===norm(c.aliases)));
  // Legacy Shoosuva uses a custom type in the tracker. Use the VGM card
  // only when both titles, edition, size and challenge identify that exact donor.
  if(card.id==='tracker-WrI2237DJidc4qLk'&&originalType==='custom'&&card.book==='VGM'&&card.edition==='2014'){
   const donor=matches.find(c=>c.id==='hamund-v2-shoosuva');
   if(donor&&norm(donor.name)===norm(name)&&norm(donor.aliases)===norm(aliases[0])&&size(donor.size)===card.size&&cr(donor.challenge)===card.cr)
    card.type=type(donor.creatureType);
  }
  const person=people.get(card.id);
  if(person && !card.type && card.edition==='2014' && card.size==='medium' &&
     card.book===person.book && aliases[0]===person.title && m.hp===person.hp && m.cr===person.cr &&
     ['str','dex','con','int','wis','cha'].every((key,i)=>m.stats?.[key]?.score===person.scores[i])){
    card.type='humanoid';
    if(person.title==='Doric')card.detail='Обычный облик. При смене формы сначала уточните, какое тело осталось.';
  }
  if(!card.type||!card.size||!Number.isFinite(card.cr))unresolved.push(card.id);
  const compatible=matches.filter(c=>card.edition==='2014'&&card.type&&type(c.creatureType)===card.type&&size(c.size)===card.size&&cr(c.challenge)===card.cr);
  if(compatible.length===1)card.match=compatible[0].id;
  else if(matches.length)ambiguous.push([card.id,matches.map(x=>x.id)]);
  cards.push(card);
 }
 for(const [id,group] of Object.entries(Object.groupBy(cards.filter(c=>c.match),c=>c.match))){
  if(group.length===1)continue;
  const classic=group.filter(c=>['MM','VGM','MTF','MToF'].includes(c.book));
  for(const c of group)if(classic.length!==1||classic[0]!==c){delete c.match;ambiguous.push([c.id,[id]])}
 }
 // Only this reviewed pair differs by a bilingual label and redundant
 // narration. Keep the bilingual card, both UUIDs and the former URL.
 // Recheck the comparison if either full tracker export ever changes.
 const duplicate=cards.find(c=>c.id==='tracker-LCaTG1G4CbpE8Gai');
 const kaarghaz=cards.find(c=>c.id==='tracker-aSYYCtcXHWjizgiy');
 if(duplicate&&kaarghaz){
  for(const [card,expected] of [
   [duplicate,'81a847d3690a4bd5e511389552d7a606f72aaea4804a8c3f7bddaece670d3914'],
   [kaarghaz,'49289f56bac98d19a9816facd2396d046204a6ba125fad52fd4dc8f4f6d3f832'],
  ]){
   assert.equal(hash(JSON.stringify(raw.find(r=>r.uuid===card.uids[0]))),expected,'Review Kaarghaz profiles');
   assert.deepEqual([card.type,card.size,card.match,card.uids.length],['humanoid','medium',undefined,1]);
  }
  kaarghaz.uids.push(...duplicate.uids);
  cards.splice(cards.indexOf(duplicate),1);
 }
 const known=new Set(cards.flatMap(c=>c.uids));
 assert.equal(known.size,raw.length+supplements.length);
 assert(base.every(r=>known.has(r.uuid)));
 assert.equal(new Set(cards.map(c=>c.id)).size,cards.length);
 const summary={tracker:live.length,raw:raw.length,extra:supplements.length,aliases:live.filter(r=>r.uuid&&r.pack).length,identical:known.size-cards.length,matched:cards.filter(r=>r.match).length,uncertain:ambiguous.length,missingMetadata:unresolved.length,craft:craft.length,total:craft.length+cards.filter(r=>!r.match).length};
 const {anatomyEvidence,harvestType}=await server.ssrLoadModule('/src/encyclopedia/anatomy.ts');
 const components=records.filter(r=>r.section==='materials'&&r.source==='heliana-en-v2'&&r.creatureType);
 const tables=Object.groupBy(components,c=>c.creatureType);
 const proof=new Map(components.map(c=>[c.id,anatomyEvidence(c,craft,records)]));
 const byUuid=new Map(raw.map(m=>[m.uuid,m]));
 for(const m of supplements)byUuid.set('strahd-'+hash(m.name).slice(0,20),m);
 const attached=new Map(cards.map(c=>[c.match??c.id,c]));
 const profiles={},counts={},exceptions=[];
 const attackParts={'клыки':'pouch-of-teeth','укус клыками':'pouch-of-teeth','удар рогами':'horn','удар щупальцем':'tentacle','атака щупальцем':'tentacle','когти':'pouch-of-claws','коготь':'pouch-of-claws','щупальце':'tentacle','щупальца':'tentacle','жало':'stinger','бивни':'tusk','клюв':'beak','рога':'horn','рог':'horn','клешня':'pincer','клешни':'pincer','язык':'tongue'};
 // Explicit animal forms only. Never infer an organ from creature type, flight, AC or damage.
 const anatomyGroups=[
  ['furred',/^(wolf|fox|dog|mastiff|cat|tiger|saber-toothed tiger|lion|panther|weasel|badger|bear|brown bear|black bear|polar bear|hyena|jackal|rat|rabbit|hare|boar|elk|deer|goat|mule|ox|horse|pony|draft horse|riding horse|warhorse|bat|ape|baboon|camel|mammoth|rhinoceros|bison|sheep|cow|pig|leopard|mouse|squirrel|sloth|otter|worg)$/,
   'eye hair flesh phial-of-blood bone fat pouch-of-teeth heart liver pelt','egg pouch-of-feathers chitin beak antenna fin pincer stinger tentacle pouch-of-scales'],
  ['bird',/^(eagle|hawk|falcon|owl|raven|vulture|chicken|goose|swan|albatross|peacock|parrot|crane|blood hawk|axe beak)$/,
   'eye flesh phial-of-blood bone beak heart liver pouch-of-feathers','pelt hair antenna pincer chitin tentacle stinger'],
  ['arthropod',/^(spider|wolf spider|scorpion|crab|centipede|beetle|fire beetle|wasp|ant|lobster|tick)$/,
   'chitin','bone horn antler pouch-of-feathers tusk pelt'],
  ['snake',/^(snake|constrictor snake|poisonous snake|venomous snake|coral snake|viper|python|cobra)$/,
   'eye flesh phial-of-blood bone heart liver pouch-of-scales','pelt pouch-of-feathers antenna pincer chitin tentacle talon antler pouch-of-claws'],
  ['marine',/^(killer whale|dolphin|whale|sperm whale)$/,
   'eye flesh phial-of-blood bone fat heart liver fin','egg beak antenna pincer chitin pouch-of-feathers antler tentacle stinger'],
 ];
 const otherForms=[
  ['giant','giantFolk',/^(?:(?:hill|frost|fire|stone|cloud|storm) giant|ogre|troll|ettin|cyclops)(?: |$)/,'bone flesh skin heart liver tooth phial-of-blood',''],
  ['humanoid','amphibian',/^(?:grung|bullywug|locathah|sahuagin|triton|merfolk|kuo-toa)(?: |$)/,'skin eye heart phial-of-blood bone brain liver',''],
  ['monstrosity','spiderBody',/^(?:phase spider|ice spider|ettercap|cave fisher|kruthik|adult kruthik|young kruthik)$/,'chitin eye',''],
  ['monstrosity','snakeBody',/^(?:guardian naga|spirit naga|basilisk|hydra|medusa)$/,'eye flesh bone phial-of-blood',''],

  ['celestial','deva',/^(deva|the abbot)$/,'eye skin hair bone flesh pouch-of-feathers phial-of-blood',''],
  ['construct','iron',/^(iron golem|iron defender|animated armor|helmed horror|shield guardian)$/,'plating','flesh phial-of-blood bone brain liver heart'],
  ['construct','stoneBody',/^(stone golem|stone defender|stone cursed)$/,'stone','flesh phial-of-blood bone liver brain'],
  ['aberration','aboleth',/^aboleth$/,'eye flesh tentacle phial-of-mucus',''],
  ['monstrosity','ankheg',/^ankheg$/,'antenna eye chitin','hair pelt antler beak pouch-of-feathers'],
  ['undead','corpse',/^(zombie|ogre zombie|ghoul|ghast|wight|zombie plague spreader|zombie brute)$/,'bone pouch-of-teeth undying-flesh','ethereal-ichor'],
  ['humanoid','folk',/^(?:(?:high |wood |dark )?elf|dwarf|duergar|orc|goblin|hobgoblin|bugbear|drow|gnoll|human|gnome|halfling)(?: |$)/,'eye brain skin bone phial-of-blood pouch-of-teeth heart liver',''],
  ['monstrosity','hybridBird',/^(owlbear|griffon|hippogriff|roc|peryton)$/,'pouch-of-feathers eye flesh bone heart liver',''],
  ['monstrosity','hybridMammal',/^(winter wolf|dire wolf|displacer beast|worg|manticore|phase panther)$/,'bone flesh pelt eye heart liver',''],

  ['dragon','trueDragon',/^(?:(?:ancient|adult|young) (?:black|blue|brass|bronze|copper|gold|green|red|silver|white) dragon|(?:black|blue|brass|bronze|copper|gold|green|red|silver|white) dragon wyrmling)$/,
   'eye flesh phial-of-blood bone pouch-of-claws pouch-of-teeth liver pouch-of-scales heart',''],
  ['plant','woody',/^(?:animated tree|awakened tree|treant|blighted sapling|twig blight|wood woad)$/,
   'bark',''],
  ['plant','fungal',/^(?:myconid (?:sprout|adult|sovereign)|violet fungus|shrieker)$/,
   'pouch-of-hyphae pouch-of-spores','pouch-of-pollen pouch-of-seeds bark'],
  ['humanoid','feathered',/^(?:kenku|aarakocra|aarakocra aeromancer)$/,
   'eye phial-of-blood bone heart liver brain pouch-of-feathers',''],
  ['humanoid','scaled',/^(?:kobold|kobold inventor|kobold dragonshield|winged kobold|lizardfolk|lizardfolk shaman|lizard king|lizard queen)$/,
   'eye phial-of-blood bone heart liver brain pouch-of-scales',''],
 ];
 anatomyGroups.push(
  ['reptile',/^(?:crocodile|lizard|gecko|allosaurus|tyrannosaurus rex|triceratops|stegosaurus|ankylosaurus|brontosaurus|diplodocus)$/,
   'eye flesh phial-of-blood bone liver heart','pelt antenna pincer chitin stinger tentacle'],
  ['shark',/^(?:reef shark|hunter shark|shark|hammerhead shark)$/,
   'eye fin flesh phial-of-blood pouch-of-teeth heart liver','antler beak horn pelt bone talon pouch-of-feathers hair'],
  ['octopus',/^octopus$/,'eye flesh tentacle beak','bone horn pelt hair fin antler pouch-of-feathers tusk stinger'],
 );
 // Additional families require a matching stat block trait or action below.
 const groups=anatomyGroups.map(([key,re,yes,no])=>({key,re,yes:new Set(yes.split(' ')),no:new Set(no.split(' '))}));
 const nonBeasts=otherForms.map(([type,key,re,yes,no])=>({type,key,re,yes:new Set(yes.split(' ')),no:new Set(no.split(' '))}));
 const alwaysAsk=new Set(['egg','poison-gland','instructions','lifespark','soul','psyche','breath-sac']);
 for(const creature of [...craft,...cards.filter(c=>!c.match)]){
  const card=attached.get(creature.id);
  const t=harvestType(creature.creatureType)??card?.type;
  const source=byUuid.get(card?.uids[0]);
  const actions=new Set((source?.actions??[]).map(r=>attackParts[r.name?.toLowerCase()]).filter(Boolean));
  // Evidence is evaluated locally. Never ship prose or infer organs from damage types.
  const detail=descriptions.get(card?.uids[0]);
  const features=[...(source?.features??[]),...(source?.actions??[]),...(detail?.features??[]),...(detail?.actions??[])];
  const disperses=features.some(f=>/^Гибель элементаля$/iu.test(f.name)&&/тело (распадается|разрушается|превращается|исчезает)/iu.test(f.description??''));
  const volatile=features.some(f=>/^Предсмертный (взрыв|всплеск)$/iu.test(f.name));
  const traits=features.map(x=>x.name??'');
  const namedRace=/^[^«»\n.!?]{1,60}\s+\((?:[^()]{1,32},\s*)?(?:человек|дварф|эльф|дроу|гном|полурослик|полуэльф|полуорк)(?:[, )-])/iu.test(detail?.description??'');
  const raceTrait=traits.some(name=>/^(Стойкость дварфа|Гномья хитрость|Дварфская устойчивость)$/iu.test(name));
  const exceptional=traits.some(name=>/симулякр|смена формы|перев[её]ртыш|аморфн|бестелесн|искусственн|неживая природа/iu.test(name))||/симулякр|дух |призрачн|конструкт|иллюзорн|ро[йя] /iu.test(creature.name);
  const tangible=t==='humanoid'&&!exceptional&&detail&&detail.actions?.some(a=>/^(?:Длинный меч|Короткий меч|Кинжал|Рапира|Длинный лук|Короткий лук|Копьё|Боевой топор|Булава|Боевой посох|Копье|Ручной арбалет)$/iu.test(a.name))
    && (detail.languages||'').length>2 && !/слеп \(?за|слеп за|нет зрения/iu.test(detail.senses??'');
  if(!exceptional){
   for(const action of detail?.actions??[]){
    const part=attackParts[action.name?.toLowerCase().split(' (')[0]];
    if(part)actions.add(part);
   }
  }
  const traitPart=new Map();
  for(const name of traits){
   if(/^(?:Ядовитая кожа|Кожа-хамелеон)$/iu.test(name))traitPart.set('skin','skinTrait');
   if(/^Слизистое облако$/iu.test(name))traitPart.set('phial-of-mucus','mucusTrait');
   if(/^Острое зрение(?: и (?:слух|нюх))?$/iu.test(name)&&!['construct','ooze','elemental','undead'].includes(t))traitPart.set('eye','eyesTrait');
   if(/^(?:Губительное дыхание: )?(?:Ледяное|Огненное|Кислотное|Ядовитое|Электрическое) дыхание$/iu.test(name)&&t==='dragon')traitPart.set('breath-sac','breathTrait');
  }
  const ghost=features.some(r=>/^Бестелесное перемещение$/i.test(r.name))&&t==='undead';
  const snow=creature.id==='tracker-WMLHioUtk3qN6Pvg';
  const specialBody=snow?'snow':disperses?'disperses':volatile?'volatile':creature.id==='tracker-3tROzQYFTK2NH6wD'?'abbot':undefined;
  const skeletal=t==='undead'&&/(?:^| )скелет(?: |$)/i.test(creature.name);
  const species=(card?.aliases[0]??(typeof creature.aliases==='string'?creature.aliases:'')).toLowerCase().replace(/ \(legacy\)$/,'').replace(/^(giant|dire|armored) /,'');
  const group=t==='beast'?groups.find(g=>g.re.test(species)):nonBeasts.find(g=>g.type===t&&g.re.test(species));
  const description=detail?.description??'';
  const has=re=>traits.some(name=>re.test(name));
  const parts=(keys,reason)=>keys.split(' ').forEach(k=>traitPart.set(k,reason));
  // Blindness alone does not rule out eyes. Require a statement about the donor's anatomy.
  const eyeless=(t==='aberration'&&(
    species==='grell'&&/у греллов нет глаз/iu.test(description)&&has(/^Щупальца$/iu)||
    species==='core spawn crawler'&&/эти безглазые существа/iu.test(description)&&has(/^Укус$/iu)))||
    (t==='monstrosity'&&species==='star angler'&&/у зв[её]здного удильщика нет глаз/iu.test(description)&&has(/^Свечение$/iu))||
    (t==='humanoid'&&species==='grimlock'&&/пустые глазницы/iu.test(description)&&has(/^Компенсация слепоты$/iu));
  if(t==='humanoid'){
   if(species==='merfolk'&&/свою кожу и чешую/iu.test(description)&&has(/^Амфибия$/iu))parts('skin pouch-of-scales','scaleCoat');
   if(species==='cyrus belview'&&/половина его лица покрыта чешуйками/iu.test(description))parts('pouch-of-scales','partialScales');
   if(species==='clovin belview'&&/личико, частично покрытое крокодильей чешуей/iu.test(description))parts('pouch-of-scales','partialScales');
  }
  if(t==='fiend'&&(
    species==='pit fiend'&&/толстая чешуя покрывает его тело/iu.test(description)&&has(/^Укус$/iu)||
    species==='bearded devil'&&/чешуйчатой кожей/iu.test(description)&&has(/^Борода$/iu)||
    species==='nergaliid'&&/покрытые чешу[её]й/iu.test(description)&&has(/^Хлесткий язык$/iu)))parts('pouch-of-scales','fiendScales');
  if(t==='dragon'){
   const family=/^(?:(?:ancient|adult|young) )?(?:moonstone|amethyst|crystal|emerald|sapphire|topaz|solar|time) dragon(?: wyrmling)?$/.test(species);
   const great=/^(?:amethyst|crystal|emerald|sapphire|topaz|green|red|black|white|blue) greatwyrm$/.test(species);
   if((family||great)&&has(/дыхани/iu)&&/чешу(?:я|ей|ёй|ю)/iu.test(description))parts('pouch-of-scales','scaleFamily');
   if(/^faerie dragon \((?:red|orange|yellow|green|blue|indigo|violet)\)$/.test(species)&&has(/^Цвет возраста$/iu)&&/чешуя волшебного дра/iu.test(description))parts('pouch-of-scales','scaleFamily');
   if(species==='wyvern'&&has(/^Жало$/iu)&&/две чешуйчатые лапы/iu.test(description))parts('pouch-of-scales','partialScales');
   if(has(/^(?:Губительное дыхание: )?(?:Холодное дыхание|Дыхание молнии)(?: |$)/iu))parts('breath-sac','breathTrait');
  }
  if(t==='monstrosity'&&species==='ceratops'&&has(/^Рога$/iu)&&/покрытой толстой чешуей шкуре/iu.test(description))parts('pouch-of-scales','scaleCoat');
  if(t==='monstrosity'){
   if(species==='drider'&&/гибрид.{0,30}дроу и гигантского паука/iu.test(description)&&has(/^Паучьи лапы/iu))parts('chitin eye','driderForm');
   if(species==='rust monster'&&/растут два перистых усика/iu.test(description))parts('antenna','rustAntenna');
   if(species==='umber hulk'&&/хитиновый панцирь/iu.test(description))parts('chitin','hulkShell');
   if(species==='umber hulk'&&/усики чувствуют/iu.test(description))parts('antenna','hulkSense');
   if(/^(?:male |female )?steeder$/.test(species)&&has(/^Паучьи лапы/iu))parts('chitin','spiderBody');
   if(species==='centaur'&&has(/^Копыта$/iu))parts('bone flesh eye','hoofBody');
  }
  if(t==='beast'&&has(/^(?:Укус|Копыта|Топот|Удар хвостом|Удар головой|Бодание|Когти|Таран)$/iu)){
   if(/^(?:hadrosaurus|dimetrodon|tyrannosaurus rex|brontosaurus|ankylosaurus|allosaurus|triceratops|deinonychus|velociraptor|stegosaurus|pteranodon|quetzalcoatlus|plesiosaurus)$/.test(species))parts('bone flesh eye','fossilFamily');
   if(/^(?:cranium rat|elk|reindeer|ox|goat|rothe|deep rothe|aurochs|yak|moose|walrus|sea lion|fox|hare|mountain goat|blood hawk|saber-toothed tiger)$/.test(species))parts('bone eye flesh','vertebrate');
  }
  if(t==='humanoid'&&has(/^(?:Тёмное зрение|Солнечная чувствительность|Чувствительность к солнцу|Наследие фей|Стойкость дварфа|Дварфская устойчивость|Гномья хитрость|Боевой клич|Агрессивность)$/iu)&&
     /(?:^| )(?:elf|drow|dwarf|duergar|orc|goblin|hobgoblin|bugbear|gnome|kobold|gnoll|half-orc|half-elf)(?: |$)/.test(species)&&!group)
     parts('bone eye skin','folkTrait');
  if(t==='dragon'&&has(/^(?:Укус|Когти)$/iu)&&has(/дыхани/iu)&&
     /^(?:(?:ancient|adult|young) (?:moonstone|amethyst|crystal|emerald|sapphire|topaz|deep) dragon|(?:moonstone|amethyst|crystal|emerald|sapphire|topaz|deep) dragon wyrmling)$/.test(species))
     parts('bone eye pouch-of-teeth','gemDragon');
  // The text must describe the donor, not a nearby target, a trophy or a summoned creature.
  if(t==='giant'&&!exceptional){
   const relative=description.match(/^[^.!?\n]{1,48}\s+[—–-]\s+(?:это\s+)?(штормовой|каменный|огненный|ледяной|облачный|холмовой) великан(?:ша)?(?:\s|[.,])/iu);
   if(relative&&has(/^(?:Камень|Удар молнии|Двуручный меч|Двуручный топор|Двуручный молот|Оглушающий топот)$/iu))parts('bone flesh skin','namedGiant');
   if(/^(?:ice|venom|five-armed|blinded) troll$/.test(species)&&has(/^Регенерация$/iu)&&has(/^Укус$/iu))parts('flesh skin tooth','trollForm');
   if(/^fomorian(?: |$)/.test(species)&&has(/^(?:Проклятие дурного глаза|Дурной глаз|Злой глаз)$/iu)&&has(/^(?:Палица|Дубина|Большая дубина)$/iu))parts('skin flesh bone','fomorianForm');
  }
  if(t==='beast'&&!exceptional){
   if(/^(?:frog|toad)$/.test(species)&&has(/^Амфибия$/iu)&&has(/^Укус$/iu))parts('eye bone flesh','amphibianBite');
   if(/^(?:elephant|mammoth|walrus)$/.test(species)&&has(/^Бивни$/iu))parts('eye bone flesh','tuskedMammal');
   if(/^(?:deep rothé|rothé)$/.test(species)&&has(/^Рога$/iu)&&/рогатый скот/iu.test(description))parts('eye bone flesh pelt','cattle');
   if(/^(?:hulking crab|crayfish|huge giant crab)$/.test(species)&&has(/^Клешн(?:я|и)$/iu)&&has(/^Амфибия$/iu))parts('eye antenna chitin','crustacean');
   if(species==='rocktopus'&&/существо [–—-] гигантский осьминог/iu.test(description)&&has(/^Щупальца$/iu))parts('eye beak flesh','rockOctopus');
   if(/^(?:flying monkey|monkey|space hamster|alpaca|awakened white moose|huge polar bear)$/.test(species)&&has(/^(?:Укус|Когти|Копыта|Таран|Удар кулаком)$/iu))parts('eye flesh bone pelt','mammalRelative');
   if(/^(?:snapping turtle|young horizonback tortoise|riding lizard|elder giant lizard|subterranean lizard|flying snake|jaculi)$/.test(species)&&has(/^Укус$/iu))parts('eye flesh bone','reptileBite');
   if(/^(?:ice spider|ice spider queen|flying spider)$/.test(species)&&has(/^Паучьи лапы/iu)&&has(/^Паутина$/iu))parts('eye chitin','spiderBody');
  }
  if(t==='aberration'&&!exceptional&&/^(?:beholder|death kiss|gauth|spectator|eyedrake|gazer)$/.test(species)
    &&has(/^(?:Луч из глаза|Лучи из глаз|Антимагический конус|Глазные лучи|Луч из глаз)/iu))parts('eye','eyeRays');
  const racial=t==='humanoid'&&!exceptional&&(namedRace||raceTrait);
  const profile={type:t,body:specialBody??group?.key??(racial?'ancestry':tangible?'physicalFolk':undefined)??(ghost?'incorporeal':skeletal?'skeletal':!t?'unknown':t),parts:{}};
  for(const component of tables[t]??[]){
   const key=component.id.split(':')[2];
   const evidence=proof.get(component.id).get(creature.id);
   let status='unknown',reason='type';
   if(snow){status='excluded';reason='snow'}
   else if(evidence){status='confirmed';reason=evidence.id}
   else if((key==='eye'||key==='main-eye')&&eyeless){status='excluded';reason='noEyes'}
   else if(disperses||volatile){status='decision';reason=specialBody}
   else if(ghost){status=key==='ethereal-ichor'?'plausible':'excluded';reason='incorporeal'}
   else if(skeletal){
    status=key==='bone'?'plausible':['eye','phial-of-congealed-blood','rancid-fat','undying-flesh','undying-heart'].includes(key)?'excluded':'decision';
    reason='skeletal';
   }else if(traitPart.get(key)==='partialScales'){status='decision';reason='partialScales'}
   else if(traitPart.has(key)&&!exceptional){status='plausible';reason=traitPart.get(key)}
   else if(racial&&['bone','heart','liver','eye','skin','phial-of-blood','brain','pouch-of-teeth'].includes(key)){status='plausible';reason=namedRace?'ancestry':'raceTrait'}
   else if(!group&&tangible&&['skin','eye','bone'].includes(key)){status='plausible';reason='physicalFolk'}
   else if(exceptional&&specialBody!=='abbot'&&(actions.has(key)||group?.yes.has(key))){status='decision';reason='formCheck'}
   else if(actions.has(key)){status='plausible';reason='attack'}
   else if(group?.yes.has(key)){status='plausible';reason=group.key}
   else if(group?.no.has(key)){status='excluded';reason=group.key}
   else if(alwaysAsk.has(key)){status='decision';reason='special'}
   else if(t==='construct'||t==='elemental'){status='decision';reason=t}
   profile.parts[key]=[status,reason];
   counts[status]=(counts[status]??0)+1;
  }
  if(!Object.keys(profile.parts).length)exceptions.push(creature.id);
  profiles[creature.id]=profile;
 }
 assert.equal(Object.keys(profiles).length,summary.total);
 summary.anatomy=counts;summary.noTable=exceptions.length;
 write('src/encyclopedia/anatomyProfiles.json',JSON.stringify(profiles));
 write(report,JSON.stringify({summary,unresolved,ambiguous,exceptions},null,2));
 write('src/encyclopedia/trackerSpecies.json',JSON.stringify(cards));
 console.log(summary);
}finally{await server.close()}
