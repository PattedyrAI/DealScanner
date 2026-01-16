import { getDatabase, generateId } from './schema';
import { Store, StoreCreate, StoreWithDeals } from '../types/store';
import { normalizeStoreName } from '../utils/textUtils';

export async function createStore(store: StoreCreate): Promise<Store> {
  const db = await getDatabase();
  const id = generateId();
  const normalizedName = normalizeStoreName(store.name);

  await db.runAsync(
    `INSERT INTO stores (id, name, normalized_name, address, latitude, longitude, deal_count)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      store.name,
      normalizedName,
      store.address ?? null,
      store.latitude ?? null,
      store.longitude ?? null,
      0,
    ]
  );

  return {
    id,
    name: store.name,
    normalizedName,
    address: store.address,
    latitude: store.latitude,
    longitude: store.longitude,
    dealCount: 0,
  };
}

export async function getStoreById(id: string): Promise<Store | null> {
  const db = await getDatabase();
  const result = await db.getFirstAsync<any>(
    'SELECT * FROM stores WHERE id = ?',
    [id]
  );

  if (!result) return null;
  return mapRowToStore(result);
}

export async function getStoreByName(name: string): Promise<Store | null> {
  const db = await getDatabase();
  const normalizedName = normalizeStoreName(name);

  const result = await db.getFirstAsync<any>(
    'SELECT * FROM stores WHERE normalized_name = ?',
    [normalizedName]
  );

  if (!result) return null;
  return mapRowToStore(result);
}

export async function findOrCreateStore(name: string, address?: string): Promise<Store> {
  const existing = await getStoreByName(name);
  if (existing) {
    if (address && !existing.address) {
      await updateStore(existing.id, { address });
      return { ...existing, address };
    }
    return existing;
  }

  return createStore({ name, address });
}

export async function getAllStores(): Promise<Store[]> {
  const db = await getDatabase();
  const results = await db.getAllAsync<any>(
    'SELECT * FROM stores ORDER BY name ASC'
  );
  return results.map(mapRowToStore);
}

export async function getStoresWithDeals(): Promise<StoreWithDeals[]> {
  const db = await getDatabase();
  const now = new Date().toISOString();

  const results = await db.getAllAsync<any>(`
    SELECT
      s.*,
      COUNT(CASE WHEN d.is_active = 1 AND d.start_date <= ? AND d.end_date >= ? THEN 1 END) as active_deals,
      COUNT(CASE WHEN d.is_active = 0 OR d.end_date < ? THEN 1 END) as expired_deals
    FROM stores s
    LEFT JOIN deals d ON s.id = d.store_id
    GROUP BY s.id
    HAVING active_deals > 0 OR expired_deals > 0
    ORDER BY active_deals DESC, s.name ASC
  `, [now, now, now]);

  return results.map((row: any) => ({
    ...mapRowToStore(row),
    activeDeals: row.active_deals || 0,
    expiredDeals: row.expired_deals || 0,
  }));
}

export async function getStoresWithActiveDeals(): Promise<StoreWithDeals[]> {
  const db = await getDatabase();
  const now = new Date().toISOString();

  const results = await db.getAllAsync<any>(`
    SELECT
      s.*,
      COUNT(d.id) as active_deals,
      0 as expired_deals
    FROM stores s
    INNER JOIN deals d ON s.id = d.store_id
    WHERE d.is_active = 1 AND d.start_date <= ? AND d.end_date >= ?
    GROUP BY s.id
    ORDER BY active_deals DESC, s.name ASC
  `, [now, now]);

  return results.map((row: any) => ({
    ...mapRowToStore(row),
    activeDeals: row.active_deals || 0,
    expiredDeals: 0,
  }));
}

export async function updateStore(id: string, updates: Partial<Store>): Promise<void> {
  const db = await getDatabase();
  const setClauses: string[] = [];
  const params: any[] = [];

  if (updates.name !== undefined) {
    setClauses.push('name = ?');
    params.push(updates.name);
    setClauses.push('normalized_name = ?');
    params.push(normalizeStoreName(updates.name));
  }
  if (updates.address !== undefined) {
    setClauses.push('address = ?');
    params.push(updates.address);
  }
  if (updates.latitude !== undefined) {
    setClauses.push('latitude = ?');
    params.push(updates.latitude);
  }
  if (updates.longitude !== undefined) {
    setClauses.push('longitude = ?');
    params.push(updates.longitude);
  }
  if (updates.dealCount !== undefined) {
    setClauses.push('deal_count = ?');
    params.push(updates.dealCount);
  }

  if (setClauses.length === 0) return;

  setClauses.push('updated_at = ?');
  params.push(new Date().toISOString());
  params.push(id);

  await db.runAsync(
    `UPDATE stores SET ${setClauses.join(', ')} WHERE id = ?`,
    params
  );
}

export async function incrementStoreDealCount(storeId: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE stores SET deal_count = deal_count + 1, last_deal_date = ?, updated_at = ? WHERE id = ?`,
    [new Date().toISOString(), new Date().toISOString(), storeId]
  );
}

export async function deleteStore(id: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM stores WHERE id = ?', [id]);
}

export async function searchStores(query: string): Promise<Store[]> {
  const db = await getDatabase();
  const normalizedQuery = normalizeStoreName(query);

  const results = await db.getAllAsync<any>(
    `SELECT * FROM stores WHERE normalized_name LIKE ? ORDER BY name ASC`,
    [`%${normalizedQuery}%`]
  );

  return results.map(mapRowToStore);
}

function mapRowToStore(row: any): Store {
  return {
    id: row.id,
    name: row.name,
    normalizedName: row.normalized_name,
    address: row.address,
    latitude: row.latitude,
    longitude: row.longitude,
    dealCount: row.deal_count || 0,
    lastDealDate: row.last_deal_date ? new Date(row.last_deal_date) : undefined,
  };
}
