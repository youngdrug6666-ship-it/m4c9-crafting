import { Link } from 'react-router-dom';
import { useState } from 'react';
import { useWorkspace } from '../storage/WorkspaceProvider';
import { lineKey } from '../features/engine';
import { transferStock } from '../features/characterStock';

export default function CharacterStock() {
  const { selected, commit, saving } = useWorkspace();
  const [name, setName] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [key, setKey] = useState('');
  const [quantity, setQuantity] = useState('1');
  if (!selected) return <p>Выберите кампанию, чтобы добавить персонажей.</p>;
  const characters = selected.characters ?? [];
  const source = from ? characters.find(character => character.id === from)?.entries ?? [] : selected.entries;
  const item = source.find(line => lineKey(line) === key);
  const count = Number(quantity);
  const canTransfer = item && Number.isFinite(count) && count > 0 && count <= item.quantity && from !== to;
  const options = [<option key="common" value="">Общий запас</option>,
    ...characters.map(character => <option key={character.id} value={character.id}>{character.name}</option>)];

  return <section className="panel stack">
    <h2>Персонажи</h2>
    <form className="action-row" onSubmit={async event => {
      event.preventDefault();
      const characterName = name.trim();
      if (!characterName) return;
      const id = crypto.randomUUID();
      if (await commit(current => ({ ...current, campaigns: current.campaigns.map(campaign =>
        campaign.id === selected.id ? { ...campaign, characters: [...(campaign.characters ?? []), { id, name: characterName, entries: [] }] } : campaign,
      ) }))) setName('');
    }}>
      <label className="roll-field">Имя персонажа<input value={name} onChange={event => setName(event.target.value)} maxLength={100} required/></label>
      <button className="action-button" disabled={!name.trim() || saving}>Добавить персонажа</button>
    </form>
    {characters.map(character => <details key={character.id}>
      <summary>{character.name} · позиций в запасах: {character.entries.length}</summary>
      {character.entries.length ? <ul>{character.entries.map(line => <li key={lineKey(line)}>
        {line.ruleSetId === 'gm-decision' || line.instance
          ? line.materialName ?? 'Материал'
          : <Link className="text-link" to={'/materials?entry=' + encodeURIComponent(line.materialId)}>{line.materialName ?? 'Материал'}</Link>}
        {' · '}{line.quantity} {line.unit}
      </li>)}</ul> : <p>Запасы пусты.</p>}
    </details>)}
    {characters.length > 0 && <form className="stack" onSubmit={async event => {
      event.preventDefault();
      if (!canTransfer || saving) return;
      const request = { id: crypto.randomUUID(), from, to, key, quantity: count, now: new Date().toISOString() };
      if (await commit(current => ({ ...current, campaigns: current.campaigns.map(campaign =>
        campaign.id === selected.id ? transferStock(campaign, request) : campaign,
      ) }))) setKey('');
    }}>
      <h3>Передать из запасов</h3>
      <label className="roll-field">Откуда<select value={from} onChange={event => { setFrom(event.target.value); setKey(''); }}>{options}</select></label>
      <label className="roll-field">Куда<select value={to} onChange={event => setTo(event.target.value)}>{options}</select></label>
      <label className="roll-field">Что передать<select value={key} onChange={event => { setKey(event.target.value); setQuantity('1'); }}>
        <option value="">Выберите позицию</option>
        {source.filter(line => line.quantity > 0).map(line => <option key={lineKey(line)} value={lineKey(line)}>
          {line.materialName ?? 'Материал'} · {line.quantity} {line.unit}
        </option>)}
      </select></label>
      <label className="roll-field">Количество<input type="number" step="any" min="0" max={item?.quantity} value={quantity} disabled={!!item?.instance} onChange={event => setQuantity(event.target.value)}/></label>
      <button className="action-button" disabled={!canTransfer || saving}>Передать</button>
    </form>}
  </section>;
}
