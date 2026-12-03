/** Book rules are deliberately separate from DEMO rules and reject unknown data. */
export interface HamundComponent {
  id: string;
  dc?: number;
  quantity?: number;
  unit?: string;
  conditionSatisfied?: boolean;
  conditions?: string;
}
/** Shared arithmetic only; book-specific prerequisites remain in their own adapters. */
export function hamundCumulativeLoot(components:HamundComponent[],totalFor:(part:HamundComponent)=>number){return components.filter(p=>p.conditionSatisfied===true&&totalFor(p)>=p.dc!).map(p=>({id:p.id,quantity:p.quantity!,unit:p.unit!}));}
export interface HamundAttempt {
  monsterId: string;
  harvestTotal?: number;
  components: HamundComponent[];
  /** Only set false when the specific entry explicitly requires a tool. */
  requiredToolAvailable?: boolean;
  /** Global corpse prerequisite, Hamund Vol.1 PDF57 / printed56. Unknown is not satisfied. */
  collectionPlaneConfirmed?: boolean;
  /** Medusa PDF85: direct gaze must be avoided; reliable alternate perception removes disadvantage. */
  gazeAvoidanceConfirmed?: boolean;
  reliablePerceptionConfirmed?: boolean;
  harvestRolls?: number[];
  /** Shambling mound PDF100: at most two extra checks for each renewable material. */
  repeatTotals?: Partial<Record<'mulch'|'vine',number[]>>;
  specialCollectionStartedWithinMinuteConfirmed?: boolean;
  religionTotals?: Record<string,number>;
  spiritPaperStock?: number;
  yugolothDeathPlane?: 'gehenna'|'other';
  /** PDF14 /173: roll after harvesting; one typed stalk, never all alternatives. */
  eyestalkRoll?:number;
}
export function hamundEyestalkSpec(monsterId:string):{die:number;dc:number}|undefined{return monsterId==='hamund-v1-beholder'?{die:10,dc:20}:monsterId==='hamund-v1-spectator'?{die:4,dc:14}:undefined;}
export function hamundEyestalkIndex(id:string):number|undefined{const m=/^hamund-v1-(?:beholder|spectator)-eyestalk-(\d+)$/.exec(id);return m?Number(m[1]):undefined;}
export function hamundEyestalkSelected(id:string,roll:number|undefined):boolean{const n=hamundEyestalkIndex(id);return n===undefined||n===roll;}
export function hamundIsYugoloth(monsterId:string):boolean{return /^hamund-v1-(arcanaloth|mezzoloth|nycaloth|ultroloth)$/.test(monsterId);}
export const hamundSpiritPaperId='hamund-v1-tool-spirit-paper';
export function hamundCollectionMethod(part:Pick<HamundComponent,'conditions'>&{id?:string}):'spirit-paper'|'enchanted-vial'|undefined {
 if(/^hamund-v1-(banshee-(echo|remains)|shadow-demon-imprint|ghost-echo|wraith-energy|revenant-imprint|scarecrow-spirit|specter-shard|poltergeist-paper|shadow-fragment|helmed-horror-essence)$/.test(part.id??''))return 'spirit-paper';
 if(/^hamund-v1-(azer-spark|(water|air|earth|fire)-elemental-mote)$/.test(part.id??''))return 'enchanted-vial';
 if(/^hamund-v1-((arcanaloth|nycaloth|ultroloth)-ichor|mezzoloth-(ichor|gas))$/.test(part.id??''))return 'enchanted-vial';
 if(/^hamund-v1-(wyrmling|young|adult|ancient)-shadow-dragon-embers$/.test(part.id??''))return 'enchanted-vial';
 if(/^hamund-v1-(ankheg-bile|cloud-giant-blood|water-weird-living-water|galeb-duhr-mote|dao-powder|djinni-breeze|efreeti-smoke|marid-foam|homunculus-blood|demilich-smoke|mimic-glue|fire-snake-blood|salamander-blood|magmin-fire|invisible-stalker-(air|compass)|ghost-ectoplasm)$/.test(part.id??''))return 'enchanted-vial';
 const text=part.conditions??'';
 return /духовн\p{L}*\s+бумаг/iu.test(text)?'spirit-paper':/зачарованн\p{L}*\s+флакон/iu.test(text)?'enchanted-vial':undefined;
}
const verifiedDevilIds=new Set(['bone-devil','ice-devil','imp','bearded-devil','horned-devil','barbed-devil','chain-devil','spined-devil','pit-fiend','lemure','erinyes'].map(id=>'hamund-v1-'+id));
const verifiedDemonIds=new Set(['barlgura','vrock','yochlol','quasit','marilith','hezrou','chasme','glabrezu','goristro','dretch','manes','nalfeshnee','shadow-demon'].map(id=>'hamund-v1-'+id));
export function hamundRequiredCollectionPlane(monsterId:string):'nine-hells'|'abyss'|undefined {return verifiedDevilIds.has(monsterId)?'nine-hells':verifiedDemonIds.has(monsterId)?'abyss':undefined;}
/** Vol.1 PDF48: type AND age must remain part of each harvested material identity. */
export function hamundDragonIdentity(id:string):{age:string;type:string;metallic:boolean}|undefined {
 const match=/^hamund-v1-(ancient|adult|young|wyrmling|half)-(white|green|red|blue|black|bronze|gold|brass|copper|silver)-dragon$/.exec(id);
 return match?{age:match[1],type:match[2],metallic:['bronze','gold','brass','copper','silver'].includes(match[2])}:undefined;
}
export interface HamundOutcome {
  status: 'complete' | 'blocked';
  loot: Array<{ id: string; quantity: number; unit: string }>;
  missed: string[];
  issues: string[];
  spiritPaperConsumed?: number;
}
export class HamundHarvestingRuleSet {
  readonly id = 'hamund-v1';
  /** One harvesting result is compared with each component DC (Vol. 1, printed p. 4). */
  evaluate(attempt: HamundAttempt): HamundOutcome {
    const issues: string[] = [];
    const stalkSpec=hamundEyestalkSpec(attempt.monsterId);const stalks=attempt.components.filter(p=>hamundEyestalkIndex(p.id)!==undefined);
    for(const p of stalks)if(!stalkSpec||!p.id.startsWith(attempt.monsterId+'-')||hamundEyestalkIndex(p.id)!<1||hamundEyestalkIndex(p.id)!>stalkSpec.die||p.quantity!==1||p.unit!=='шт'||p.dc!==stalkSpec.dc)issues.push('Повреждённый тип глазного стебля — PDF14/173');
    if(stalkSpec&&stalks.some(p=>p.conditionSatisfied&&attempt.harvestTotal!==undefined&&attempt.harvestTotal>=p.dc!)){
      if(!Number.isInteger(attempt.eyestalkRoll)||attempt.eyestalkRoll!<1||attempt.eyestalkRoll!>stalkSpec.die)issues.push(`Для добытого стебля введите результат1к${stalkSpec.die} — PDF14; тип нельзя назначить произвольно`);
    }
    const yugoloth=hamundIsYugoloth(attempt.monsterId)||attempt.components.some(p=>/^hamund-v1-(arcanaloth|mezzoloth|nycaloth|ultroloth)-/.test(p.id));
    if(yugoloth){
      if(!hamundIsYugoloth(attempt.monsterId)||attempt.components.some(p=>!p.id.startsWith(attempt.monsterId+'-')))issues.push('Не подтверждён вид юголота или смешаны компоненты — PDF143');
      if(!['gehenna','other'].includes(attempt.yugolothDeathPlane??''))issues.push('Выберите место смерти юголота: Геенна или другой план — PDF143');
      if(attempt.yugolothDeathPlane==='other'&&attempt.components.some(p=>p.conditionSatisfied&&!p.id.endsWith('-ichor')))issues.push('Вне Геенны у юголота можно собрать только ихор — PDF143');
    }
    const medusa=attempt.monsterId==='hamund-v1-medusa'||attempt.components.some(p=>p.id.startsWith('hamund-v1-medusa-'));
    let harvestTotal=attempt.harvestTotal;
    if(medusa){
      if(attempt.gazeAvoidanceConfirmed!==true)issues.push('Прямой взгляд медузы должен быть исключён — PDF85');
      if(attempt.reliablePerceptionConfirmed!==true){
        if(attempt.harvestRolls?.length!==2||attempt.harvestRolls.some(r=>!Number.isFinite(r)))issues.push('Помеха разделке медузы: введите два полных итога проверки — PDF85');
        else harvestTotal=Math.min(...attempt.harvestRolls);
      }
    }
    const needsNineHells=hamundRequiredCollectionPlane(attempt.monsterId)==='nine-hells'||attempt.components.some(part=>[...verifiedDevilIds].some(id=>part.id.startsWith(id+'-')));
    if(needsNineHells&&attempt.collectionPlaneConfirmed!==true)issues.push('Дьявол должен быть убит в Девяти Преисподних — PDF57; место смерти не подтверждено');
    const needsAbyss=verifiedDemonIds.has(attempt.monsterId)||attempt.components.some(part=>[...verifiedDemonIds].some(id=>part.id.startsWith(id+'-')));
    if(needsAbyss&&attempt.collectionPlaneConfirmed!==true)issues.push('Демон должен быть убит в Бездне — PDF39; место смерти не подтверждено');
    const dragon=hamundDragonIdentity(attempt.monsterId);
    const shadowAge=/^hamund-v1-(wyrmling|young|adult|ancient)-shadow-dragon$/.exec(attempt.monsterId)?.[1];
    const shadowParts=attempt.components.filter(p=>/^hamund-v1-(?:(?:wyrmling|young|adult|ancient)-)?shadow-dragon-/.test(p.id));
    if(shadowAge){
      if(attempt.components.some(p=>!p.id.startsWith(attempt.monsterId+'-')))issues.push('Возраст материала не совпадает с теневым драконом — PDF47');
      if(shadowAge==='wyrmling'&&attempt.components.some(p=>p.id.endsWith('-scales')))issues.push('Чешуя недоступна у вирмлинга теневого дракона — PDF47');
      if(!['adult','ancient'].includes(shadowAge)&&attempt.components.some(p=>p.id.endsWith('-wings')))issues.push('Крылья теневого дракона доступны только взрослым и древним — PDF47');
    }else if(shadowParts.length)issues.push('Не подтверждён возраст теневого дракона — PDF47');
    if(dragon){
      if(attempt.components.some(part=>!part.id.startsWith(attempt.monsterId+'-')))issues.push('Возраст или тип материала не совпадает с драконом — PDF48');
      if(!dragon.metallic&&attempt.components.some(part=>part.id.endsWith('-secondary-breath')))issues.push('Вторичный мешок дыхания доступен только металлическим драконам — PDF48–53');
    }else if(!shadowAge&&attempt.components.some(part=>/^hamund-v1-(ancient|adult|young|wyrmling|half)-[a-z]+-dragon-/.test(part.id)))issues.push('Не подтверждены возраст/происхождение и тип дракона — PDF48/101');
    if (attempt.requiredToolAvailable === false) issues.push('Не выполнено требование инструмента для этой записи');
    const paper=attempt.components.filter(p=>p.conditionSatisfied&&hamundCollectionMethod(p)==='spirit-paper');
    if ((!paper.length||attempt.components.some(p=>p.conditionSatisfied&&hamundCollectionMethod(p)!=='spirit-paper'))&&(harvestTotal === undefined || !Number.isFinite(harvestTotal))) issues.push('Нет итога общей проверки разделки');
    if(attempt.components.some(p=>p.conditionSatisfied&&hamundCollectionMethod(p))&&attempt.specialCollectionStartedWithinMinuteConfirmed!==true)issues.push('Специальный сбор должен быть начат в течение1 минуты после смерти — PDF186');
    if(paper.length){
      if(attempt.spiritPaperStock===undefined||!Number.isInteger(attempt.spiritPaperStock)||attempt.spiritPaperStock<1)issues.push('Нет доступной духовной бумаги в инвентаре — PDF186');
      for(const p of paper){
        if(p.quantity!==1)issues.push('Духовная бумага: каждый предмет требует отдельной строки и проверки — PDF186');
        if(!Number.isFinite(attempt.religionTotals?.[p.id]))issues.push('Нужен отдельный итог Мудрость (Религия): '+p.id+' — PDF186');
      }
    }
    if (!attempt.components.length) issues.push('Нет подтверждённой таблицы компонентов');
    for (const part of attempt.components) {
      if (part.dc === undefined || !Number.isFinite(part.dc)) issues.push(`Неизвестна СЛ: ${part.id}`);
      if (part.quantity === undefined || !Number.isFinite(part.quantity) || part.quantity <= 0 || !part.unit) issues.push(`Неизвестно количество: ${part.id}`);
      if (part.conditionSatisfied === undefined) issues.push(`Не проверено условие: ${part.id}`);
    }
    const mound=attempt.monsterId==='hamund-v1-shambling-mound'||attempt.components.some(p=>p.id.startsWith('hamund-v1-shambling-mound-'));
    for(const [key,totals] of Object.entries(attempt.repeatTotals??{})){
      if(!mound||!['mulch','vine'].includes(key)||!Array.isArray(totals)||totals.length>2||totals.some(t=>!Number.isFinite(t)))issues.push('Некорректные дополнительные проверки насыпи — PDF100; максимум две после первой');
      if(totals?.length&& !['mulch','vine'].every(k=>attempt.components.some(p=>p.id.startsWith('hamund-v1-shambling-mound-')&&p.id.endsWith('-'+k)&&p.conditionSatisfied&&harvestTotal!==undefined&&harvestTotal>=p.dc!)))issues.push('Повторный сбор требует успешного первого сбора и мульчи, и лозы — PDF100');
    }
    if (issues.length) return { status: 'blocked', loot: [], missed: [], issues };
    const considered=attempt.components.filter(x=>hamundEyestalkSelected(x.id,attempt.eyestalkRoll));
    const loot=hamundCumulativeLoot(considered,x=>hamundCollectionMethod(x)==='spirit-paper'?attempt.religionTotals![x.id]:harvestTotal!);
    const spiritPaperConsumed=paper.filter(p=>loot.some(l=>l.id===p.id)).length;
    if(paper.length&&spiritPaperConsumed>attempt.spiritPaperStock!)return {status:'blocked',loot:[],missed:[],issues:['Недостаточно отдельных листов духовной бумаги для успешных сборов — PDF186']};
    if(mound)for(const part of loot){
      const key=part.id.endsWith('-mulch')?'mulch':part.id.endsWith('-vine')?'vine':undefined;if(!key)continue;
      const source=attempt.components.find(p=>p.id===part.id)!;
      for(const [index,total] of (attempt.repeatTotals?.[key]??[]).entries()){
        if(total<source.dc!+2*(index+1))break; // First failed extra check ends this material's sequence.
        part.quantity+=source.quantity!;
      }
    }
    return { status: 'complete', loot, missed: [...considered.filter(x => !loot.some(y => y.id === x.id)).map(x => x.id),...(stalks.length&&!loot.some(x=>hamundEyestalkIndex(x.id)!==undefined)?[attempt.monsterId+'-eyestalk']:[])], issues: [],...(paper.length?{spiritPaperConsumed}:{}) };
  }
  appraisalDc(challenge?: number): number | undefined {
    return challenge === undefined || !Number.isFinite(challenge) || challenge < 0 ? undefined : Math.max(0, challenge < 1 ? 0 : challenge) + 8;
  }
}

export interface KibblesAttempt {
  recipeId: string;
  requiredHours?: number;
  checkDc?: number;
  checkTotals: number[];
  toolsReady: boolean;
  materialsReady: boolean;
  specialConditionsReady: boolean;
}
export interface KibblesOutcome {
  status: 'complete' | 'failed' | 'in_progress' | 'blocked';
  progressHours: number;
  elapsedHours: number;
  consecutiveFailures: number;
  consumeMaterials: boolean;
  issues: string[];
}
export class KibblesCraftingRuleSet {
  readonly id = 'kibbles';
  /** Two-hour checks; three consecutive failures lose materials (printed pp. 6–7). */
  evaluate(attempt: KibblesAttempt): KibblesOutcome {
    const issues: string[] = [];
    if (attempt.requiredHours === undefined || !Number.isFinite(attempt.requiredHours) || attempt.requiredHours <= 0) issues.push('Неизвестно время изготовления');
    if (attempt.checkDc === undefined || !Number.isFinite(attempt.checkDc)) issues.push('Неизвестна СЛ проверки');
    if (!attempt.toolsReady) issues.push('Инструменты не подтверждены');
    if (!attempt.materialsReady) issues.push('Материалы не собраны');
    if (!attempt.specialConditionsReady) issues.push('Особые условия не подтверждены');
    if (attempt.checkTotals.some(x => !Number.isFinite(x))) issues.push('Некорректный итог проверки');
    if (issues.length) return { status: 'blocked', progressHours: 0, elapsedHours: 0, consecutiveFailures: 0, consumeMaterials: false, issues };
    let progressHours = 0;
    let consecutiveFailures = 0;
    let elapsedHours = 0;
    for (const total of attempt.checkTotals) {
      if (progressHours >= attempt.requiredHours! || consecutiveFailures >= 3) break;
      elapsedHours += 2;
      if (total >= attempt.checkDc!) { progressHours += 2; consecutiveFailures = 0; }
      else consecutiveFailures += 1;
    }
    const status = consecutiveFailures >= 3 ? 'failed' : progressHours >= attempt.requiredHours! ? 'complete' : 'in_progress';
    return { status, progressHours, elapsedHours, consecutiveFailures, consumeMaterials: status === 'complete' || status === 'failed', issues: [] };
  }
}
