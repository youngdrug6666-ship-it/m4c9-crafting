// Hamund III, table on PDF 103. These references have no executable recipe.
export function heldHamundUse(id:string){
 if(id==='hamund-v3-astral-dreadnought-claw')return 'Таран +3. Кузнецу нужна одна клешня. Редкость, срок и затраты на изготовление не подтверждены.';
 if(/^hamund-v3-drow-[a-z-]+-blood$/.test(id))return 'Яд дроу. Алхимику нужен один флакон крови. По Руководству Мастера (2014) изготовление требует разрешения мастера. Срок и затраты не подтверждены.';
}
