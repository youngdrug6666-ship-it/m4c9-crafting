import React from 'react';
import ReactDOM from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import App from './pages/App';
import { WorkspaceProvider } from './storage/WorkspaceProvider';
import './style.css';
import {prepareLocalSession} from './private/sessionBackup';
const root=ReactDOM.createRoot(document.getElementById('root')!);
prepareLocalSession().then(()=>root.render(<React.StrictMode><HashRouter><WorkspaceProvider><App /></WorkspaceProvider></HashRouter></React.StrictMode>)).catch(error=>root.render(<main className="page"><h1>Локальная база не загружена</h1><p role="alert">{String(error)}</p><p>Данные браузера не удалены. Проверьте файлы запуска и резервные копии.</p><button onClick={()=>location.reload()}>Повторить</button></main>));
