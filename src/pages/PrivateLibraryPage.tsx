import CampaignBackup from '../components/CampaignBackup';
import {hasRuleData} from '../privateRuntime/tables';
import PrivateSourceNotice from '../components/PrivateSourceNotice';
import DataRights from '../components/DataRights';
import BookCraft from '../components/BookCraft';
import HamundCraft from '../components/HamundCraft';
import HamundV2Craft from '../components/HamundV2Craft';
import HamundV3Craft from '../components/HamundV3Craft';
import HelianaRecipeCatalog from '../components/HelianaRecipeCatalog';
import HelianaWorkshop from '../components/HelianaWorkshop';
import { Navigate, Link } from 'react-router-dom';
import BookHarvestHeliana from '../components/BookHarvestHeliana';
import BookHarvestV3 from '../components/BookHarvestV3';
import BookHarvestV2 from '../components/BookHarvestV2';
import {useSearchParams} from 'react-router-dom';
import BookHarvest from '../components/BookHarvest';
import SessionBackup from '../components/SessionBackup';
import DigitalLibrary from '../components/DigitalLibrary';
import {invalidateReference} from '../player/referenceCatalog';
import { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { deletePrivateBook, loadPrivateBooks, parsePrivateBook, savePrivateBook, type PrivateBook } from '../private/bookPages';

export default function PrivateLibraryPage() {
  useLayoutEffect(()=>invalidateReference,[]);
  const [params,setParams]=useSearchParams();const volume=params.get('hamundVolume')==='3'?'3':params.get('hamundVolume')==='2'||params.get('personalMonster')?.startsWith('hamund-v2-')?'2':'1';
  const [importSource,setImportSource]=useState('heliana');
  const [books, setBooks] = useState<PrivateBook[]>([]);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { loadPrivateBooks().then(setBooks).catch(reason => setError(String(reason))); }, []);
  const matches = useMemo(() => {
    const search = query.trim().toLocaleLowerCase('ru').replaceAll('ё', 'е');
    if (!search) return [];
    return books.flatMap(book => book.pages.flatMap(page => {
      const rows = page.rows.filter(row => row.text.toLocaleLowerCase('ru').replaceAll('ё', 'е').includes(search));
      return rows.length ? [{ book, page, rows: rows.slice(0, 4) }] : [];
    })).slice(0, 100);
  }, [books, query]);
  async function importFile(file?: File) {
    if (!file) return;
    setBusy(true); setError('');
    try {
      const book = parsePrivateBook(await file.text());
      await savePrivateBook(book);
      setBooks(await loadPrivateBooks());
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Не удалось импортировать файл'); }
    finally { setBusy(false); }
  }
  async function remove(book: PrivateBook) {
    if (!window.confirm(`Удалить личную книгу «${book.title}» из этого браузера?`)) return;
    setBusy(true); setError('');
    try { await deletePrivateBook(book.pages[0].bookId); setBooks(await loadPrivateBooks()); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Не удалось удалить книгу'); }
    finally { setBusy(false); }
  }
  if(params.has('hamundVolume')||params.has('personalMonster')||params.has('helianaHunt')||params.has('helianaType')||params.has('helianaComponent')||params.has('helianaTrophy'))return <Navigate replace to={`/harvest?${params}`}/>;
  return <div className="page"><p className="eyebrow gold">Личные данные остаются на вашем устройстве</p><h1 className="page-title">Личная библиотека</h1><p className="lead">Ваши книги и резервные копии. Общедоступный каталог уже готов к работе.</p>
    <SessionBackup/><CampaignBackup/><DataRights/><section className="panel"><h2>Работа с книгами</h2><p>Разделка доступна через бестиарий, изготовление — через мастерскую.</p><div className="action-row"><Link className="quiet-button" to="/monsters">Существа и добыча</Link><Link className="quiet-button" to="/workshop">Рецепты и изготовление</Link></div></section>
    <details className="panel"><summary>Дополнительные файлы источников</summary><p>Добавление отдельных таблиц и материалов подготовленной библиотеки.</p><label className="roll-field">Книга<select value={importSource} onChange={event=>setImportSource(event.target.value)}><option value="heliana">Heliana</option><option value="hamund">Хамунд I</option><option value="hamund2">Хамунд II</option><option value="hamund3">Хамунд III</option><option value="kibbles">Кибблз</option></select></label><div className="library-import-tools">{!hasRuleData()&&importSource!=='kibbles'?<PrivateSourceNotice/>:importSource==='heliana'?<><BookHarvestHeliana manageSources/><HelianaRecipeCatalog manageSources/><HelianaWorkshop manageSources/></>:importSource==='hamund'?<><BookHarvest manageSources/><HamundCraft manageSources/></>:importSource==='hamund2'?<><BookHarvestV2 manageSources/><HamundV2Craft manageSources/></>:importSource==='hamund3'?<><BookHarvestV3 manageSources/><HamundV3Craft manageSources/></>:<BookCraft manageSources/>}</div></details>
    <details className="panel"><summary>Текстовые материалы книг</summary><label className="roll-field">Добавить подготовленную книгу<input type="file" accept="application/json,.json" disabled={busy} onChange={event=>void importFile(event.target.files?.[0])}/></label>{error&&<p role="alert">{error}</p>}{books.map(book=><div className="stat-row" key={book.pages[0].bookId}><span>{book.title}</span><button className="quiet-button" disabled={busy} onClick={()=>void remove(book)}>Удалить</button></div>)}</details>
  </div>;
}
