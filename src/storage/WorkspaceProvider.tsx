import { createContext, useContext, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { CampaignInventory, WorkspaceState } from '../types/catalog';
import { emptyWorkspace } from '../features/engine';
import { loadWorkspace, saveWorkspace } from './workspace';
import {saveDiskBackup} from '../private/sessionBackup';

interface WorkspaceContextValue {
  previewOnly?: boolean;
  state: WorkspaceState;
  selected?: CampaignInventory;
  loading: boolean;
  saving: boolean;
  error?: string;
  dismissError(): void;
  commit(update: (current: WorkspaceState) => WorkspaceState): Promise<boolean>;
  replace(next: WorkspaceState): Promise<boolean>;
}
export const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);
export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<WorkspaceState>(emptyWorkspace);
  const current = useRef<WorkspaceState>(emptyWorkspace());
  const queue = useRef<Promise<void>>(Promise.resolve());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();
  useEffect(() => {
    let active = true;
    loadWorkspace().then(value => { if (active) { current.current = value; setState(value); } }).catch(reason => { if (active) setError(reason instanceof Error ? reason.message : 'Ошибка загрузки данных'); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  const commit = (update: (current: WorkspaceState) => WorkspaceState): Promise<boolean> => {
    const task = queue.current.then(async () => {
      if (loading) { setError('Дождитесь загрузки данных'); return false; }
      setSaving(true);
      try {
        const next = update(current.current);
        if (next === current.current) return true;
        await saveWorkspace(next);
        current.current = next;
        setState(next);
        setError(undefined);
        try { await saveDiskBackup(); } catch(reason) { setError(`Изменения сохранены в браузере. ${String(reason)}`); }
        return true;
      } catch (reason) {
        setError(reason instanceof Error ? reason.message : 'Не удалось сохранить изменения');
        return false;
      } finally { setSaving(false); }
    });
    queue.current = task.then(() => undefined);
    return task;
  };
  const selected = state.campaigns.find(x => x.id === state.selectedCampaignId && !x.archived);
  return <WorkspaceContext.Provider value={{ state, selected, loading, saving, error, dismissError: () => setError(undefined), commit, replace: next => commit(() => next) }}>{children}</WorkspaceContext.Provider>;
}
export function useWorkspace() {
  const value = useContext(WorkspaceContext);
  if (!value) throw new Error('WorkspaceProvider отсутствует');
  return value;
}
