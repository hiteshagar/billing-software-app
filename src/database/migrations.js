export const runMigrations = async (db) => {
  await db.transaction(async (tx) => {
    // Customers table
    await tx.executeSql(`
      CREATE TABLE IF NOT EXISTS customers (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        deleted INTEGER DEFAULT 0,
        updated_at TEXT
      )
    `);

    // SKU codes table
    await tx.executeSql(`
      CREATE TABLE IF NOT EXISTS sku_codes (
        id TEXT PRIMARY KEY,
        code TEXT UNIQUE NOT NULL,
        item_name TEXT NOT NULL,
        deleted INTEGER DEFAULT 0,
        updated_at TEXT
      )
    `);

    // Transport providers table
    await tx.executeSql(`
      CREATE TABLE IF NOT EXISTS transport_providers (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        deleted INTEGER DEFAULT 0,
        updated_at TEXT
      )
    `);

    // Settings table
    await tx.executeSql(`
      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT
      )
    `);

    // Invoices table
    await tx.executeSql(`
      CREATE TABLE IF NOT EXISTS invoices (
        id TEXT PRIMARY KEY,
        invoice_number TEXT NOT NULL,
        customer_id TEXT,
        transport_provider_id TEXT,
        invoice_date TEXT NOT NULL,
        total_amount REAL DEFAULT 0,
        status TEXT DEFAULT 'active',
        device_created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        sync_status TEXT DEFAULT 'pending',
        created_by_id INTEGER,
        supported_by_id INTEGER
      )
    `);

    // Employees table
    await tx.executeSql(`
      CREATE TABLE IF NOT EXISTS employees (
        id INTEGER PRIMARY KEY,
        employee_id TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        updated_at TEXT
      )
    `);

    // Invoice items table
    await tx.executeSql(`
      CREATE TABLE IF NOT EXISTS invoice_items (
        id TEXT PRIMARY KEY,
        invoice_id TEXT NOT NULL,
        sku_id TEXT NOT NULL,
        quantity REAL NOT NULL,
        unit TEXT NOT NULL,
        length REAL,
        pieces INTEGER,
        rate REAL NOT NULL,
        total REAL NOT NULL,
        photo_local_path TEXT,
        photo_uploaded INTEGER DEFAULT 0,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (invoice_id) REFERENCES invoices(id)
      )
    `);
  });
};
