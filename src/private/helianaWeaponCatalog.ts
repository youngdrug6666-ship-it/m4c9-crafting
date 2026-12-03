import { parseHelianaWeaponTable } from '../rulesets/helianaManufacturing';
import { openHelianaCatalog } from './helianaHarvestCatalog';

const key = 'manufacturing-weapons';
export const helianaWeaponsChangedEvent = 'm4c9:heliana-weapons-changed';

export async function loadHelianaWeaponText(): Promise<string | undefined> {
  const db = await openHelianaCatalog();
  try {
    return await new Promise((resolve, reject) => {
      const request = db.transaction('catalog').objectStore('catalog').get(key);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  } finally { db.close(); }
}

export async function saveHelianaWeaponText(text: string) {
  const weapons = parseHelianaWeaponTable(text);
  const db = await openHelianaCatalog();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction('catalog', 'readwrite');
      transaction.objectStore('catalog').put(text, key);
      transaction.oncomplete = () => resolve();
      transaction.onabort = () => reject(transaction.error);
    });
    if (typeof window !== 'undefined') window.dispatchEvent(new Event(helianaWeaponsChangedEvent));
    return weapons;
  } finally { db.close(); }
}
