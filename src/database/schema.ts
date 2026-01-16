import * as SQLite from 'expo-sqlite';

let db: SQLite.SQLiteDatabase | null = null;

export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (db) return db;

  db = await SQLite.openDatabaseAsync('dealscanner.db');
  await initializeSchema(db);
  return db;
}

async function initializeSchema(database: SQLite.SQLiteDatabase): Promise<void> {
  await database.execAsync(`
    CREATE TABLE IF NOT EXISTS stores (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      normalized_name TEXT NOT NULL,
      address TEXT,
      latitude REAL,
      longitude REAL,
      deal_count INTEGER DEFAULT 0,
      last_deal_date TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS deals (
      id TEXT PRIMARY KEY,
      store_id TEXT NOT NULL,
      store_name TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      discount_type TEXT NOT NULL,
      discount_value REAL,
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      source_email_id TEXT,
      extracted_at TEXT NOT NULL,
      raw_text TEXT,
      image_url TEXT,
      is_active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (store_id) REFERENCES stores(id)
    );

    CREATE TABLE IF NOT EXISTS processed_emails (
      id TEXT PRIMARY KEY,
      gmail_id TEXT UNIQUE NOT NULL,
      subject TEXT,
      sender TEXT,
      received_at TEXT NOT NULL,
      processed_at TEXT NOT NULL,
      has_deals INTEGER DEFAULT 0,
      deal_ids TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS sync_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      started_at TEXT NOT NULL,
      completed_at TEXT,
      emails_processed INTEGER DEFAULT 0,
      deals_found INTEGER DEFAULT 0,
      status TEXT DEFAULT 'running',
      error TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_deals_store_id ON deals(store_id);
    CREATE INDEX IF NOT EXISTS idx_deals_start_date ON deals(start_date);
    CREATE INDEX IF NOT EXISTS idx_deals_end_date ON deals(end_date);
    CREATE INDEX IF NOT EXISTS idx_deals_is_active ON deals(is_active);
    CREATE INDEX IF NOT EXISTS idx_stores_normalized_name ON stores(normalized_name);
    CREATE INDEX IF NOT EXISTS idx_processed_emails_gmail_id ON processed_emails(gmail_id);
  `);
}

export async function closeDatabase(): Promise<void> {
  if (db) {
    await db.closeAsync();
    db = null;
  }
}

export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}
