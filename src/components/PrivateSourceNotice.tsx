import {Link} from 'react-router-dom';
export default function PrivateSourceNotice(){return <section className="panel"><h2>Личные книжные материалы</h2><p>Для этого способа нужны ваши книжные материалы. Подключите их в личной библиотеке; доступные общие рецепты уже открыты в мастерской.</p><Link className="action-button" to="/library">Открыть личную библиотеку</Link></section>;}
