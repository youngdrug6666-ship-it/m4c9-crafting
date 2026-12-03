export interface PrivatePage { bookId: string; pdfPage: number; verification: 'unreviewed' | 'verified'; rows: Array<{ text: string; confidence: number }> }
export interface PrivateBook { version: 1; title: string; pages: PrivatePage[] }
const DB = 'm4c9-private-books';
const STORE = 'books';
function isObject(value: unknown): value is Record<string, unknown> { return typeof value === 'object' && value !== null && !Array.isArray(value); }
export function parsePrivateBook(text: string): PrivateBook {
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { throw new Error('Файл не является JSON'); }
  if (!isObject(raw) || raw.version !== 1 || typeof raw.title !== 'string' || !raw.title.trim() || !Array.isArray(raw.pages) || !raw.pages.length) throw new Error('Неверный формат личной книги');
  const pages: PrivatePage[] = raw.pages.map(value => {
    if (!isObject(value) || typeof value.bookId !== 'string' || !value.bookId || !Number.isInteger(value.pdfPage) || (value.pdfPage as number) < 1 || !['unreviewed', 'verified'].includes(String(value.verification)) || !Array.isArray(value.rows) || !value.rows.every(row => isObject(row) && typeof row.text === 'string' && typeof row.confidence === 'number' && Number.isFinite(row.confidence) && row.confidence >= 0 && row.confidence <= 1)) throw new Error('Повреждённая страница личной книги');
    return { bookId: value.bookId as string, pdfPage: value.pdfPage as number, verification: value.verification as PrivatePage['verification'], rows: (value.rows as PrivatePage['rows']).map(row => ({ text: row.text, confidence: row.confidence })) };
  });
  const bookId = pages[0].bookId;
  if (pages.some(x => x.bookId !== bookId) || new Set(pages.map(x => x.pdfPage)).size !== pages.length) throw new Error('Смешаны книги или повторяются страницы');
  return { version: 1, title: raw.title.trim(), pages };
}
function open(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') return Promise.reject(new Error('IndexedDB недоступна'));
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(new Error('Не удалось открыть личную базу'));
  });
}
export async function savePrivateBook(book: PrivateBook): Promise<void> {
  const validated = parsePrivateBook(JSON.stringify(book));
  const db = await open();
  try { await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(validated, validated.pages[0].bookId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(new Error('Не удалось сохранить личную книгу'));
    tx.onabort = () => reject(new Error('Сохранение отменено браузером'));
  }); } finally { db.close(); }
}
export async function loadPrivateBooks(): Promise<PrivateBook[]> {
  const db = await open();
  try { return await new Promise((resolve, reject) => {
    const request = db.transaction(STORE, 'readonly').objectStore(STORE).getAll();
    request.onsuccess = () => { try { resolve((request.result as unknown[]).map(x => parsePrivateBook(JSON.stringify(x)))); } catch (error) { reject(error); } };
    request.onerror = () => reject(new Error('Не удалось прочитать личную базу'));
  }); } finally { db.close(); }
}
export async function deletePrivateBook(bookId: string): Promise<void> {
  const db = await open();
  try { await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).delete(bookId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(new Error('Не удалось удалить личную книгу'));
  }); } finally { db.close(); }
}
