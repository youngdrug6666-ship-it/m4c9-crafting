import { useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { collectHelianaLooseTrophy, helianaLooseTrophies } from '../rulesets/helianaLooseTrophies';
import { useWorkspace } from '../storage/WorkspaceProvider';

type Trophy = keyof typeof helianaLooseTrophies;
export default function HelianaLooseTrophies() {
  const [encounterId, setEncounterId] = useState(() => crypto.randomUUID());
  const { selected, commit, saving, loading } = useWorkspace();
  const [params] = useSearchParams();
  const requested = params.get('helianaTrophy');
  const direct = requested && Object.hasOwn(helianaLooseTrophies, requested) ? requested as Trophy : undefined;
  const [trophy, setTrophy] = useState<Trophy>(direct ?? 'suneater-featherfrond');
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  const definition = helianaLooseTrophies[trophy];
  const { condition, pdfPage } = definition;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || pending || saving || loading) return;
    const data = new FormData(event.currentTarget);
    if (!data.has('found')) return;
    setPending(true);
    setMessage('');
    const operationId = crypto.randomUUID();
    try {
      if (await commit(state => collectHelianaLooseTrophy(state, selected.id, operationId,
        String(data.get('encounter') ?? ''), trophy, data.has('supplies'), new Date().toISOString()))) {
        setMessage('Трофей записан в историю кампании.');
      }
    } finally { setPending(false); }
  }

  return <details className="panel" id="heliana-loose-trophies" open={direct ? true : undefined}>
    <summary>Heliana · особые находки охот</summary>
    <form key={trophy} onSubmit={event => void submit(event)}>
      <label className="roll-field">Трофей<select value={trophy} onChange={event => {
        setTrophy(event.target.value as Trophy); setMessage('');
      }}>{Object.entries(helianaLooseTrophies).map(([id, entry]) => <option key={id} value={id}>{entry.name}</option>)}</select></label>
      <p>PDF {pdfPage} · {condition}</p>
      <input type="hidden" name="encounter" value={encounterId} readOnly/><button type="button" className="quiet-button" disabled={saving} onClick={event=>{setEncounterId(crypto.randomUUID());event.currentTarget.form?.reset();}}>Новая встреча</button>
      <label><input type="checkbox" name="found" required/> Условие получения выполнено</label>
      {'needsSuppliesConfirmation' in definition && <label><input type="checkbox" name="supplies" required/>
        Припасы учтены мастером или опциональное правило отключено
      </label>}
      <p><button className="primary" disabled={!selected || pending || saving || loading}>Записать особый трофей</button></p>
    </form>
    {message && <p role="status">{message}</p>}
  </details>;
}
