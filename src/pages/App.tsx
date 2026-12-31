import {QuickCard} from '../components/QuickDirectory';
import {example,inExample} from '../player/exampleMode';
const practiceHint={
 zombie:'Выберите разделку Хамунда и введите итог проверки. Посмотрите, какие трофеи доступны.',
 forest:'Выберите траву и способ сбора. Проведите проверку, чтобы увидеть находку.',
 potion:'В запасах уже есть жир зверя и основа. Выберите зачарование готовой основы и проверьте Выживание против СЛ 12.',
 artisan:'У персонажа уже есть владения. Измените их и сравните доступные задачи в разделе ремёсел.'
};
const ForagingPage = lazy(()=>import('./ForagingPage'));
import { lazy, Suspense, useLayoutEffect, useState } from 'react';
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { Menu } from 'lucide-react';
import { useWorkspace } from '../storage/WorkspaceProvider';
import CampaignPicker from '../components/CampaignPicker';
import OverviewPage from './OverviewPage';
const EncyclopediaSearch=lazy(()=>import('../components/EncyclopediaSearch'));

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

const sections=[
 ['',[['/','Главная']]],
 ['Добыча',[['/monsters','Бестиарий'],['/foraging','Сбор в природе']]],
 ['Создание',[['/finder','Что можно создать?'],['/items','Предметы и рецепты'],['/materials','Материалы и эссенции'],['/cooking','Кулинария · блюда']]],
 ['Мой персонаж',[['/profile','Мои владения'],['/trades','Ремёсла и специализации'],['/knowledge','Известные рецепты']]],
 ['Справочник',[['/rules','Добыча и изготовление'],['/tools','Инструменты'],['/about','О проекте и источниках']]]
] as const;
const toolLinks=[['/harvest','Автоматическая разделка'],['/workshop','Мастерская'],['/kitchen','Кухня · готовить'],['/trade','Торговля'],['/inventory','Инвентарь'],['/campaigns','Кампании и персонажи'],['/systems','Игровые системы'],['/library','Библиотека и сохранения']];

export default function App({ready=true}:{ready?:boolean}) {
  const [menu, setMenu] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try { return !inExample&&localStorage.getItem('m4c9-sidebar-collapsed') === 'true'; }
    catch { return false; }
  });
  function toggleSidebar() {
    setCollapsed(current => {
      const next = !current;
      try { if(!inExample)localStorage.setItem('m4c9-sidebar-collapsed',String(next)); } catch {}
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
        {sections.map(([heading,links])=><div key={heading}>{heading&&<p className="side-caption">{heading}</p>}{links.map(([to,title])=><NavLink key={to} to={to} end={to==='/'} onClick={()=>setMenu(false)} className="nav-link">{title}</NavLink>)}</div>)}
        <details className="navigation-tools" key={toolLinks.some(([to])=>to===pathname)?'tools':'reference'} open={toolLinks.some(([to])=>to===pathname)}>
          <summary className="side-caption">Дополнительно <small>Кампании, запасы и инструменты</small></summary>
          {toolLinks.map(([to,title])=><NavLink key={to} to={to} onClick={()=>setMenu(false)} className="nav-link">{title}</NavLink>)}
        </details>

      </nav>
    </aside>
    <div className="main">
      <header className="topbar campaign-topbar">
        <button className="icon-button mobile-menu" aria-controls="main-navigation" aria-expanded={menu} aria-label="Меню" onClick={() => setMenu(!menu)}><Menu size={22}/></button>
        <button className="icon-button desktop-menu" aria-controls="main-navigation" aria-expanded={!collapsed} aria-label="Боковое меню" onClick={toggleSidebar}><Menu size={22}/></button>
        {pathname.replaceAll('/','')===''?<strong className="gold">M4C9 · Мастера ремёсел</strong>:ready?<Suspense fallback={<strong className="gold">M4C9</strong>}><EncyclopediaSearch/></Suspense>:<strong className="gold">M4C9</strong>}
        {(toolLinks.some(([to])=>to===pathname)||pathname==='/kitchen')&&<CampaignPicker compact/>}
      </header>
       {example&&<aside className="practice-hint"><div><strong>Пример · без сохранения</strong> {practiceHint[example]}</div><a href="./#/">Выйти из примера</a></aside>}
      {error && <div className="error-banner global-error" role="alert">{error}<button onClick={dismissError} aria-label="Закрыть сообщение">×</button></div>}
      <Suspense fallback={<QuickCard/>}>
      {!ready&&pathname!=='/'?<QuickCard/>:
      <Routes><Route path="/foraging" element={<ForagingPage/>}/><Route path="/cooking" element={<CookingReferencePage/>}/><Route path="/rules" element={<ReferenceRulesPage/>}/><Route path="/systems" element={<GameSystemsPage/>}/>
  <Route path="/kitchen" element={<WorkshopPage key="kitchen" dedicatedActivity="cooking"/>}/>
  <Route path="/trade" element={<WorkshopPage key="trade" dedicatedActivity="trade"/>}/>
  <Route path="/campaigns" element={<CampaignsPage/>}/>
<Route path="/profile" element={<Trades/>}/><Route path="/tools" element={<Trades/>}/><Route path="/knowledge" element={<Trades/>}/><Route path="/trades" element={<Trades/>}/><Route path="/finder" element={<FinderPage/>}/><Route path="/about" element={<AboutPage/>}/><Route path="/harvest" element={<HarvestPage/>}/><Route path="/" element={<OverviewPage ready={ready}/>}/><Route path="/items" element={<PlayerCatalogPage key="items" section="items"/>}/><Route path="/monsters" element={<PlayerCatalogPage key="monsters" section="monsters"/>}/><Route path="/materials" element={<PlayerCatalogPage key="materials" section="materials"/>}/><Route path="/recipes" element={<PlayerCatalogPage key="recipes" section="recipes"/>}/><Route path="/library" element={inExample?<section className="page panel">В примере личные данные недоступны. <a href="./#/library">Выйти и открыть библиотеку</a></section>:<PrivateLibraryPage/>}/><Route path="/:section/:id" element={<DetailPage/>}/><Route path="/workshop" element={<WorkshopPage key="workshop"/>}/><Route path="/inventory" element={<InventoryPage/>}/></Routes>}
      </Suspense>
    </div>
  </div>;
}
