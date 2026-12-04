import {Link} from 'react-router-dom';
import {isSystemEnabled, type GameSystem} from '../features/gameSystems';
import {useWorkspace} from '../storage/WorkspaceProvider';

export default function SystemAccess({system,children}: {system?:GameSystem;children:React.ReactNode}) {
  const {selected} = useWorkspace();
  if (!system || isSystemEnabled(selected,system)) return <>{children}</>;
  return <section className="panel stack">
    <p>Эта система отключена для кампании «{selected?.name}».</p>
    <Link className="text-link" to="/systems">Открыть игровые системы</Link>
  </section>;
}
