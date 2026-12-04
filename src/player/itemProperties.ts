/** Compact factual summaries; source references are retained for audit, not rendered as PDF labels. */
export interface ItemProperties { attunement: boolean; source: string; page: number; effects: string[] }
export function itemProperties(id: string, englishName = ''): ItemProperties | undefined {
  const name=englishName.toLowerCase();
  if(id.includes('elemental-bracers')) return {
    attunement:true,source:'Hamund III, Russian translation',page:125,effects:[
      'При настройке выберите огонь, холод, электричество или звук. Атаки оружием считаются магическими для преодоления сопротивления и иммунитета; по желанию их урон можно заменить выбранным типом.',
      'Критическое попадание дополнительно наносит 1d8 выбранного урона. Этот дополнительный кубик не удваивается.',
      'Сменить выбранный тип можно, сосредоточившись на наручах в течение 10 минут.',
    ],
  };
  if(name==='oathbow' || id==='oathbow') return {
    attunement:true,source:'SRD 5.1',page:231,effects:[
      'Длинный лук. Во время дистанционной атаки командной фразой назначьте цель заклятым врагом. Одновременно может быть только один враг: до его смерти или рассвета через семь дней.',
      'Атаки этим луком против заклятого врага совершаются с преимуществом, игнорируют укрытие кроме полного и не получают помеху из-за дальней дистанции. Попадание наносит ещё 3d6 колющего урона.',
      'Пока заклятый враг жив, атаки любым другим оружием совершаются с помехой. После его смерти нового врага можно назначить после следующего рассвета.',
    ],
  };
  if(name==='bracers of defense' || id==='bracers-of-defense') return {
    attunement:true,source:'SRD 5.1',page:212,effects:['Бонус +2 к КД, пока вы носите наручи, не носите доспех и не используете щит.'],
  };
  if((name.includes('potion') && name.includes('healing')) || /^potion-of-(?:greater-|superior-|supreme-)?healing(?:-|$)/.test(id)) {
    const variant=(id+' '+name).toLowerCase();
    const healing=variant.includes('supreme')?'10d4 + 20':variant.includes('superior')?'8d4 + 8':variant.includes('greater')?'4d4 + 4':'2d4 + 2';
    return {attunement:false,source:'SRD 5.1',page:234,effects:[`Выпив зелье, существо восстанавливает ${healing} хитов. Количество зависит от разновидности зелья.`]};
  }
}
