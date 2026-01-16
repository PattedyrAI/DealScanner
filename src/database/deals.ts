import { getDatabase, generateId } from './schema';
import { Deal, DealCreate, DealFilter } from '../types/deal';

export async function createDeal(deal: DealCreate): Promise<Deal> {
  const db = await getDatabase();
  const id = generateId();
  const now = new Date().toISOString();

  await db.runAsync(
    `INSERT INTO deals (
      id, store_id, store_name, title, description, discount_type,
      discount_value, start_date, end_date, source_email_id,
      extracted_at, raw_text, image_url, is_active
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      deal.storeId,
      deal.storeName,
      deal.title,
      deal.description,
      deal.discountType,
      deal.discountValue ?? null,
      deal.startDate.toISOString(),
      deal.endDate.toISOString(),
      deal.sourceEmailId,
      now,
      deal.rawText,
      deal.imageUrl ?? null,
      1,
    ]
  );

  return {
    id,
    ...deal,
    extractedAt: new Date(now),
    isActive: true,
  };
}

export async function getDealById(id: string): Promise<Deal | null> {
  const db = await getDatabase();
  const result = await db.getFirstAsync<any>(
    'SELECT * FROM deals WHERE id = ?',
    [id]
  );

  if (!result) return null;
  return mapRowToDeal(result);
}

export async function getAllDeals(): Promise<Deal[]> {
  const db = await getDatabase();
  const results = await db.getAllAsync<any>('SELECT * FROM deals ORDER BY start_date DESC');
  return results.map(mapRowToDeal);
}

export async function getActiveDeals(): Promise<Deal[]> {
  const db = await getDatabase();
  const now = new Date().toISOString();

  const results = await db.getAllAsync<any>(
    `SELECT * FROM deals
     WHERE is_active = 1 AND start_date <= ? AND end_date >= ?
     ORDER BY end_date ASC`,
    [now, now]
  );

  return results.map(mapRowToDeal);
}

export async function getDealsThisWeek(): Promise<Deal[]> {
  const db = await getDatabase();
  const now = new Date();
  const startOfWeek = getStartOfWeek(now);
  const endOfWeek = getEndOfWeek(now);

  const results = await db.getAllAsync<any>(
    `SELECT * FROM deals
     WHERE is_active = 1
     AND start_date <= ?
     AND end_date >= ?
     ORDER BY store_name ASC, end_date ASC`,
    [endOfWeek.toISOString(), startOfWeek.toISOString()]
  );

  return results.map(mapRowToDeal);
}

export async function getDealsByStore(storeId: string): Promise<Deal[]> {
  const db = await getDatabase();
  const results = await db.getAllAsync<any>(
    'SELECT * FROM deals WHERE store_id = ? ORDER BY start_date DESC',
    [storeId]
  );
  return results.map(mapRowToDeal);
}

export async function getActiveDealsyStore(storeId: string): Promise<Deal[]> {
  const db = await getDatabase();
  const now = new Date().toISOString();

  const results = await db.getAllAsync<any>(
    `SELECT * FROM deals
     WHERE store_id = ? AND is_active = 1 AND start_date <= ? AND end_date >= ?
     ORDER BY end_date ASC`,
    [storeId, now, now]
  );

  return results.map(mapRowToDeal);
}

export async function filterDeals(filter: DealFilter): Promise<Deal[]> {
  const db = await getDatabase();
  let query = 'SELECT * FROM deals WHERE 1=1';
  const params: any[] = [];

  if (filter.storeId) {
    query += ' AND store_id = ?';
    params.push(filter.storeId);
  }

  if (filter.isActive !== undefined) {
    if (filter.isActive) {
      const now = new Date().toISOString();
      query += ' AND is_active = 1 AND start_date <= ? AND end_date >= ?';
      params.push(now, now);
    } else {
      query += ' AND (is_active = 0 OR end_date < ?)';
      params.push(new Date().toISOString());
    }
  }

  if (filter.startDateFrom) {
    query += ' AND start_date >= ?';
    params.push(filter.startDateFrom.toISOString());
  }

  if (filter.startDateTo) {
    query += ' AND start_date <= ?';
    params.push(filter.startDateTo.toISOString());
  }

  if (filter.discountType) {
    query += ' AND discount_type = ?';
    params.push(filter.discountType);
  }

  query += ' ORDER BY start_date DESC';

  const results = await db.getAllAsync<any>(query, params);
  return results.map(mapRowToDeal);
}

export async function updateDeal(id: string, updates: Partial<Deal>): Promise<void> {
  const db = await getDatabase();
  const setClauses: string[] = [];
  const params: any[] = [];

  if (updates.title !== undefined) {
    setClauses.push('title = ?');
    params.push(updates.title);
  }
  if (updates.description !== undefined) {
    setClauses.push('description = ?');
    params.push(updates.description);
  }
  if (updates.isActive !== undefined) {
    setClauses.push('is_active = ?');
    params.push(updates.isActive ? 1 : 0);
  }
  if (updates.endDate !== undefined) {
    setClauses.push('end_date = ?');
    params.push(updates.endDate.toISOString());
  }

  if (setClauses.length === 0) return;

  setClauses.push('updated_at = ?');
  params.push(new Date().toISOString());
  params.push(id);

  await db.runAsync(
    `UPDATE deals SET ${setClauses.join(', ')} WHERE id = ?`,
    params
  );
}

export async function deleteDeal(id: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM deals WHERE id = ?', [id]);
}

export async function deactivateExpiredDeals(): Promise<number> {
  const db = await getDatabase();
  const now = new Date().toISOString();

  const result = await db.runAsync(
    'UPDATE deals SET is_active = 0, updated_at = ? WHERE is_active = 1 AND end_date < ?',
    [now, now]
  );

  return result.changes;
}

function mapRowToDeal(row: any): Deal {
  return {
    id: row.id,
    storeId: row.store_id,
    storeName: row.store_name,
    title: row.title,
    description: row.description || '',
    discountType: row.discount_type,
    discountValue: row.discount_value,
    startDate: new Date(row.start_date),
    endDate: new Date(row.end_date),
    sourceEmailId: row.source_email_id,
    extractedAt: new Date(row.extracted_at),
    rawText: row.raw_text || '',
    imageUrl: row.image_url,
    isActive: row.is_active === 1,
  };
}

function getStartOfWeek(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day;
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function getEndOfWeek(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() + (6 - day);
  d.setDate(diff);
  d.setHours(23, 59, 59, 999);
  return d;
}
