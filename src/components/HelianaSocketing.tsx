import { useRef, useState, type FormEvent } from 'react';
import { helianaToolLabel } from '../data/helianaLabels';
import { registerHelianaSocketCarrier, confirmHelianaSocketing, helianaSocketInserts, helianaSocketTools } from '../rulesets/helianaSocketing';
import { useWorkspace } from '../storage/WorkspaceProvider';

export default function HelianaSocketing() {
  const { selected, commit, saving } = useWorkspace();
  const [hostId, setHost] = useState('');
  const [carrierKind, setCarrierKind] = useState<'object' | 'creature'>('object');
  const registering = useRef(false);
  const hosts = selected?.entries.filter(row => row.instance && row.ruleSetId === 'heliana' && /^heliana:(base|enchanted|manufactured|carrier):/.test(row.materialId)) ?? [];
  const inserts = selected?.entries.filter(row => row.quantity >= 1 && Object.hasOwn(helianaSocketInserts, row.materialId) && row.instance?.id !== hostId) ?? [];
  const host = hosts.find(row => row.instance?.id === hostId);
  const installed = host?.instance?.helianaSocket;
  if (!selected || (!inserts.length && !hosts.some(row => row.instance?.helianaSocket))) return null;
  const campaignId = selected.id;
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const tool = String(data.get('tool') ?? '');
    const proficient = data.has('proficient');
    const attunement = data.get('attunement');
    if (!host || saving) return;
    const operationId = crypto.randomUUID();
    void commit(state => confirmHelianaSocketing(state, campaignId, operationId, hostId, installed
      ? { action: 'remove', tool, proficient, checkTotal: Number(data.get('check')) }
      : { action: 'install', tool, proficient, hoursWorked: Number(data.get('hours')), hostEligible: data.has('eligible'), occupied: false,
        hostAttunement: attunement === 'optional' || attunement === 'required' ? attunement : 'none', insertRequiresAttunement: false,
        insertId: String(data.get('insert') ?? '') }, new Date().toISOString()));
  }
  async function register(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || registering.current) return;
    const data = new FormData(event.currentTarget);
    const operationId = crypto.randomUUID();
    registering.current = true;
    try {
      const input = { name: String(data.get('carrierName') ?? ''), role: data.get('carrierRole') as 'mount' | 'vehicle', serving: data.has('serving') };
      if (await commit(state => registerHelianaSocketCarrier(state, campaignId, operationId, carrierKind === 'object'
        ? { ...input, kind: 'object', size: String(data.get('carrierSize') ?? '') }
        : { ...input, kind: 'creature', willing: data.has('willing'), nonHumanoid: data.has('nonHumanoid') }, new Date().toISOString()))) setHost(operationId);
    } finally { registering.current = false; }
  }
  return <details>
    <summary>Установка и извлечение вставок Heliana · PDF 125–126</summary>
    {inserts.some(row => row.materialId === 'heliana:trophy:goo-luck-dice') && <details>
      <summary>Учесть существующего носителя Костей удачи · PDF 445</summary>
      <p>Учёт транспорта или ездового существа для вставки. Эта операция не создаёт и не покупает их.</p>
      <form onSubmit={event => void register(event)}>
        <label className="roll-field">Название<input name="carrierName" required/></label>
        <label className="roll-field">Роль<select name="carrierRole"><option value="mount">Ездовое существо или объект</option><option value="vehicle">Транспорт</option></select></label>
        <label className="roll-field">Носитель<select value={carrierKind} onChange={event => setCarrierKind(event.target.value as 'object' | 'creature')}><option value="object">Объект</option><option value="creature">Согласное негуманоидное существо</option></select></label>
        {carrierKind === 'object' ? <label className="roll-field">Размер объекта<select name="carrierSize" defaultValue="" required><option value="">Выберите размер</option><option value="small">Маленький</option><option value="medium">Средний</option><option value="large">Большой</option><option value="huge">Огромный</option><option value="gargantuan">Громадный</option></select></label> : <>
          <label><input name="willing" type="checkbox" required/> Существо согласно</label>
          <label><input name="nonHumanoid" type="checkbox" required/> Существо не является гуманоидом</label>
        </>}
        <label><input name="serving" type="checkbox" required/> Уже служит ездовым существом или транспортом</label>
        <button disabled={saving}>Учесть носителя</button>
      </form>
    </details>}
    <label className="roll-field">Изделие или носитель<select value={hostId} onChange={event => setHost(event.target.value)}>
      <option value="">Выберите изделие</option>
      {hosts.map(row => <option key={row.instance!.id} value={row.instance!.id}>{row.materialName ?? row.materialId}</option>)}
    </select></label>
    {host && (installed || inserts.length > 0) && <form key={`${hostId}:${!!installed}`} onSubmit={submit}>
      {installed ? <>
        <p>Установлено: {helianaSocketInserts[installed.item.materialId]?.name}.
          {installed.insertRequiresAttunement && ' Эффект вставки доступен после настройки на основу.'}
          {installed.attunement === 'optional' && ' Настройка основы необязательна.'}</p>
        <label className="roll-field">Итог Ловкости или Интеллекта · СЛ 10<input type="number" name="check" required/></label>
        <p>При провале вставка ломается.</p>
      </> : <>
        <label className="roll-field">Вставка<select name="insert" required>{inserts.map(row => {
          const definition = helianaSocketInserts[row.materialId]!;
          const key = row.instance?.id ?? row.materialId;
          return <option key={key} value={key}>{definition.name} · {definition.host} · PDF {definition.pdf}{row.instance && ` · ${key.slice(0, 8)}`}</option>;
        })}</select></label>
        <label><input type="checkbox" name="eligible" required/> Мастер подтвердил, что основа подходит для вставки и имеет свободное гнездо</label>
        {!host.materialId.startsWith('heliana:carrier:') && <label className="roll-field">Настройка основы<select name="attunement"><option value="none">Нет</option><option value="optional">Необязательна</option><option value="required">Обязательна</option></select></label>}
        <label className="roll-field">Отработано часов<input type="number" name="hours" min="1" step="any" required/></label>
      </>}
      <label className="roll-field">Инструмент<select name="tool">{helianaSocketTools.map(tool => <option key={tool} value={tool}>{helianaToolLabel(tool)}</option>)}</select></label>
      <label><input type="checkbox" name="proficient" required/> Владею инструментом</label>
      <button disabled={saving}>{installed ? 'Извлечь вставку' : 'Установить вставку'}</button>
    </form>}
  </details>;
}
