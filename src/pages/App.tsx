import ForagingPage from './ForagingPage';
import { lazy, Suspense, useLayoutEffect, useState } from 'react';
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { Menu } from 'lucide-react';
import { useWorkspace } from '../storage/WorkspaceProvider';
import CampaignPicker from '../components/CampaignPicker';
import OverviewPage from './OverviewPage';
import EncyclopediaSearch from '../components/EncyclopediaSearch';

const GameSystemsPage = lazy(() => import('./GameSystemsPage'));
const ReferenceRulesPage = lazy(() => import('./ReferenceRulesPage'));
const CookingReferencePage = lazy(() => import('./CookingReferencePage'));
const CampaignsPage = lazy(() => import('./CampaignsPage'));
const AboutPage = lazy(() => import('./AboutPage'));
const HarvestPage = lazy(() => import('./HarvestPage'));
const Trades=lazy(()=>import('../components/Trades'));
const FinderPage=lazy(()=>import('./FinderPage'));
const PlayerCatalogPage = lazy(() => import('./PlayerCatalogPage'));
const DetailPage = lazy(() => import('./DetailPage'));
const InventoryPage = lazy(() => import('./InventoryPage'));
const PrivateLibraryPage = lazy(() => import('./PrivateLibraryPage'));
const WorkshopPage = lazy(() => import('./WorkshopPage'));

const referenceLinks=[['/finder','Что можно создать?'],['/trades','Ремесло и специализации'],['/', 'Главная'], ['/monsters', 'Бестиарий'], ['/items', 'Предметы и крафт'], ['/materials', 'Материалы и эссенции'], ['/foraging','Сбор в природе'], ['/cooking', 'Кулинария'],['/rules','Добыча и ремесло']];
const toolLinks=[['/harvest','Автоматическая разделка'],['/workshop','Мастерская'],['/kitchen','Кухня'],['/trade','Торговля'],['/inventory','Инвентарь'],['/campaigns','Кампании и персонажи'],['/systems','Игровые системы'],['/library','Библиотека и сохранения']];

export default function App() {
  const [menu, setMenu] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try { return localStorage.getItem('m4c9-sidebar-collapsed') === 'true'; }
    catch { return false; }
  });
  function toggleSidebar() {
    setCollapsed(current => {
      const next = !current;
      try { localStorage.setItem('m4c9-sidebar-collapsed',String(next)); } catch {}
      return next;
    });
  }
  const { pathname } = useLocation();
  const { error, dismissError } = useWorkspace();
  useLayoutEffect(() => { window.scrollTo(0, 0); }, [pathname]);

  return <div className={collapsed ? 'shell shell-collapsed' : 'shell'}>
    <div className={menu ? 'scrim active' : 'scrim'} onClick={() => setMenu(false)}/>
    <aside className={menu ? 'sidebar open' : 'sidebar'} id="main-navigation">
      <Link to="/" className="brand" onClick={() => setMenu(false)}><span className="brand-mark">✦</span><span><strong>M4C9</strong><small>CRAFTING</small></span></Link>
      <nav aria-label="Разделы приложения">
        <div><p className="side-caption">Справочник</p>{referenceLinks.map(([to,title])=><NavLink key={to} to={to} end={to==='/'} onClick={()=>setMenu(false)} className="nav-link">{title}</NavLink>)}</div>
        <details className="navigation-tools" key={toolLinks.some(([to])=>to===pathname)?'tools':'reference'} open={toolLinks.some(([to])=>to===pathname)}>
          <summary className="side-caption">Дополнительные инструменты</summary>
          {toolLinks.map(([to,title])=><NavLink key={to} to={to} onClick={()=>setMenu(false)} className="nav-link">{title}</NavLink>)}
        </details>
        <NavLink to="/about" onClick={()=>setMenu(false)} className="nav-link">О проекте и источниках</NavLink>
      </nav>
    </aside>
    <div className="main">
      <header className="topbar campaign-topbar">
        <button className="icon-button mobile-menu" aria-controls="main-navigation" aria-expanded={menu} aria-label="Меню" onClick={() => setMenu(!menu)}><Menu size={22}/></button>
        <button className="icon-button desktop-menu" aria-controls="main-navigation" aria-expanded={!collapsed} aria-label="Боковое меню" onClick={toggleSidebar}><Menu size={22}/></button>
        <EncyclopediaSearch/>
        {(toolLinks.some(([to])=>to===pathname)||pathname==='/kitchen')&&<CampaignPicker compact/>}
      </header>
      {error && <div className="error-banner global-error" role="alert">{error}<button onClick={dismissError} aria-label="Закрыть сообщение">×</button></div>}
      <Suspense fallback={<div className="page"><p role="status">Открываем раздел…</p></div>}>
      <Routes><Route path="/foraging" element={<ForagingPage/>}/><Route path="/cooking" element={<CookingReferencePage/>}/><Route path="/rules" element={<ReferenceRulesPage/>}/><Route path="/systems" element={<GameSystemsPage/>}/>
  <Route path="/kitchen" element={<WorkshopPage key="kitchen" dedicatedActivity="cooking"/>}/>
  <Route path="/trade" element={<WorkshopPage key="trade" dedicatedActivity="trade"/>}/>
  <Route path="/campaigns" element={<CampaignsPage/>}/>
<Route path="/trades" element={<Trades/>}/><Route path="/finder" element={<FinderPage/>}/><Route path="/about" element={<AboutPage/>}/><Route path="/harvest" element={<HarvestPage/>}/><Route path="/" element={<OverviewPage/>}/><Route path="/items" element={<PlayerCatalogPage key="items" section="items"/>}/><Route path="/monsters" element={<PlayerCatalogPage key="monsters" section="monsters"/>}/><Route path="/materials" element={<PlayerCatalogPage key="materials" section="materials"/>}/><Route path="/recipes" element={<PlayerCatalogPage key="recipes" section="recipes"/>}/><Route path="/library" element={<PrivateLibraryPage/>}/><Route path="/:section/:id" element={<DetailPage/>}/><Route path="/workshop" element={<WorkshopPage key="workshop"/>}/><Route path="/inventory" element={<InventoryPage/>}/></Routes>
      </Suspense>
    </div>
  </div>;
}
