import {artifactBands,artifactTables,type ArtifactCounts,type ArtifactKey} from '../encyclopedia/artifactProperties';

export default function ArtifactProperties({counts}:{counts:ArtifactCounts}){
 return <details>
  <summary>Случайные свойства · таблицы к100</summary>
  <p>Мастер может выбрать свойства или определить каждое отдельным броском к100. Значение 00 означает 100. Число свойств задано для этого артефакта.</p>
  {(Object.keys(artifactTables) as ArtifactKey[]).map(key=>counts[key]?<details key={key}>
   <summary>{artifactTables[key].label} · {counts[key]} шт.</summary>
   {key!=='majorDetriment'&&<p>Эти свойства действуют, пока сохраняется настройка на артефакт.</p>}
   <dl className="artifact-bands">{artifactBands(key).map(({from,to,effect})=><div key={from}>
    <dt>{String(from).padStart(2,'0')}–{to===100?'00':String(to).padStart(2,'0')}</dt><dd>{effect}</dd>
   </div>)}</dl>
  </details>:null)}
 </details>;
}
