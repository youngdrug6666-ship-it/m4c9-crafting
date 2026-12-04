import { useRef, useState } from 'react';
import { Download, Upload } from 'lucide-react';
import { useWorkspace } from '../storage/WorkspaceProvider';
import { exportWorkspace, parseWorkspace } from '../storage/workspace';

export default function CampaignBackup() {
  const { state, replace, loading, saving } = useWorkspace();
  const inputRef = useRef<HTMLInputElement>(null);
  const [importDraft, setImportDraft] = useState<string>();
  const [importError, setImportError] = useState<string>();
  async function importFile(file?: File) {
    if (!file) return;
    try { const text = await file.text(); parseWorkspace(text); setImportDraft(text); setImportError(undefined); }
    catch (error) { setImportError(error instanceof Error ? error.message : 'Не удалось прочитать файл'); }
    if (inputRef.current) inputRef.current.value = '';
  }
  function download() {
    const data = new Blob([exportWorkspace(state)], { type: 'application/json' });
    const url = URL.createObjectURL(data);
    const link = document.createElement('a');
    link.href = url; link.download = 'm4c9-crafting-inventory.json'; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return <details className="panel"><summary>Копия кампаний без книжных данных</summary>
    <div className="toolbar"><button className="secondary-button" onClick={download} disabled={loading || saving}><Download size={16}/> Экспорт JSON</button><button className="secondary-button" disabled={loading || saving} onClick={() => inputRef.current?.click()}><Upload size={16}/> Импорт JSON</button><input ref={inputRef} className="visually-hidden" type="file" accept="application/json,.json" onChange={e => void importFile(e.target.files?.[0])}/></div>
    {importError && <div className="error-banner">{importError}</div>}
    {importDraft && <div className="confirm-box"><strong>Заменить все локальные кампании данными из файла?</strong><p>Текущие кампании будут перезаписаны. Сначала экспортируйте резервную копию, если она нужна.</p><button className="danger-button" disabled={loading || saving} onClick={async () => { if (await replace(parseWorkspace(importDraft))) setImportDraft(undefined); }}>Заменить данные</button><button className="quiet-button" onClick={() => setImportDraft(undefined)}>Отмена</button></div>}
  </details>;
}
