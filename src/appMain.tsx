import React, {useEffect,useState} from 'react';
import ReactDOM from 'react-dom/client';
import {HashRouter} from 'react-router-dom';
import {WorkspaceProvider} from './storage/WorkspaceProvider';
import App from './pages/App';
import {getDirectory} from './components/QuickDirectory';
import './style.css';

if(!location.hash||location.hash==='#/')void getDirectory();

// Mount the reference shell immediately. Never evaluate book modules which read
// privateTable at module scope until the selected runtime has been installed.
const initialized=import('./initialize').then(m=>m.initialize());
function Start(){
  const [warning,setWarning]=useState<string>();
  const [failure,setFailure]=useState('');
  useEffect(()=>{
    let live=true;
    void initialized.then(w=>{if(live)setWarning(w)},error=>{if(live)setFailure(String(error))});
    return ()=>{live=false};
  },[]);
  if(failure)return <main className="page"><h1>Не удалось открыть библиотеку</h1>
    <p role="alert">{failure}</p><p>Данные браузера не удалены. Проверьте соединение и повторите загрузку.</p>
    <button onClick={()=>location.reload()}>Повторить</button></main>;
  const ready=warning!==undefined;
  return <HashRouter>
    {/* Keep this slot stable when initialization returns an empty warning.
        The text formatter drops empty strings, which would remount the active search. */}
    {warning?<p className="error-banner" role="alert">{warning}</p>:null}
    <WorkspaceProvider ready={ready}><App ready={ready}/></WorkspaceProvider>
  </HashRouter>;
}
ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><Start/></React.StrictMode>);
