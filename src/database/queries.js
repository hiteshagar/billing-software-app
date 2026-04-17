import { getDB } from './db';

// ─────────────────────────────────────────────
// CUSTOMERS
// ─────────────────────────────────────────────

export const getCustomers = async (search = '') => {
  const db = await getDB();
  const [result] = await db.executeSql(
    'SELECT * FROM customers WHERE deleted = 0 AND name LIKE ? ORDER BY name ASC',
    [`%${search}%`]
  );
  const rows = [];
  for (let i = 0; i < result.rows.length; i++) {
    rows.push(result.rows.item(i));
  }
  return rows;
};

export const upsertCustomer = async (customer) => {
  const db = await getDB();
  await db.executeSql(
    'INSERT OR REPLACE INTO customers (id, name, deleted, updated_at) VALUES (?, ?, ?, ?)',
    [customer.id, customer.name, customer.deleted ?? 0, customer.updated_at || new Date().toISOString()]
  );
};

// ─────────────────────────────────────────────
// SKU CODES
// ─────────────────────────────────────────────

export const getSKUs = async (search = '') => {
  const db = await getDB();
  const [result] = await db.executeSql(
    'SELECT * FROM sku_codes WHERE deleted = 0 AND (code LIKE ? OR item_name LIKE ?) ORDER BY code ASC',
    [`%${search}%`, `%${search}%`]
  );
  const rows = [];
  for (let i = 0; i < result.rows.length; i++) {
    rows.push(result.rows.item(i));
  }
  return rows;
};

export const upsertSKU = async (sku) => {
  const db = await getDB();
  await db.executeSql(
    'INSERT OR REPLACE INTO sku_codes (id, code, item_name, deleted, updated_at) VALUES (?, ?, ?, ?, ?)',
    [sku.id, sku.code, sku.item_name, sku.deleted ?? 0, sku.updated_at || new Date().toISOString()]
  );
};

// ─────────────────────────────────────────────
// TRANSPORT PROVIDERS
// ─────────────────────────────────────────────

export const getTransportProviders = async () => {
  const db = await getDB();
  const [result] = await db.executeSql(
    'SELECT * FROM transport_providers WHERE deleted = 0 ORDER BY name ASC'
  );
  const rows = [];
  for (let i = 0; i < result.rows.length; i++) {
    rows.push(result.rows.item(i));
  }
  return rows;
};

export const upsertTransportProvider = async (tp) => {
  const db = await getDB();
  await db.executeSql(
    'INSERT OR REPLACE INTO transport_providers (id, name, deleted, updated_at) VALUES (?, ?, ?, ?)',
    [tp.id, tp.name, tp.deleted ?? 0, tp.updated_at || new Date().toISOString()]
  );
};

// ─────────────────────────────────────────────
// SETTINGS
// ─────────────────────────────────────────────

export const getSetting = async (key) => {
  const db = await getDB();
  const [result] = await db.executeSql(
    'SELECT value FROM settings WHERE key = ?',
    [key]
  );
  if (result.rows.length === 0) return null;
  return result.rows.item(0).value;
};

export const setSetting = async (key, value) => {
  const db = await getDB();
  await db.executeSql(
    'INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)',
    [key, value]
  );
};

export const getAllSettings = async () => {
  const db = await getDB();
  const [result] = await db.executeSql('SELECT key, value FROM settings');
  const settings = {
    invoice_prefix: 'INV-',
    accountant_email: '',
    accountant_whatsapp: '',
  };
  for (let i = 0; i < result.rows.length; i++) {
    const row = result.rows.item(i);
    settings[row.key] = row.value;
  }
  return settings;
};

// ─────────────────────────────────────────────
// EMPLOYEES
// ─────────────────────────────────────────────

export const getEmployees = async () => {
  const db = await getDB();
  const [result] = await db.executeSql(
    'SELECT * FROM employees ORDER BY name ASC'
  );
  const rows = [];
  for (let i = 0; i < result.rows.length; i++) {
    rows.push(result.rows.item(i));
  }
  return rows;
};

export const upsertEmployee = async (emp) => {
  const db = await getDB();
  await db.executeSql(
    'INSERT OR REPLACE INTO employees (id, employee_id, name, updated_at) VALUES (?, ?, ?, ?)',
    [emp.id, emp.employee_id, emp.name, emp.updated_at || new Date().toISOString()]
  );
};

// ─────────────────────────────────────────────
// INVOICES
// ─────────────────────────────────────────────

export const getInvoices = async () => {
  const db = await getDB();
  const [result] = await db.executeSql(`
    SELECT
      i.*,
      c.name AS customer_name
    FROM invoices i
    LEFT JOIN customers c ON i.customer_id = c.id
    WHERE i.status != 'deleted'
    ORDER BY i.invoice_date DESC, i.device_created_at DESC
  `);
  const rows = [];
  for (let i = 0; i < result.rows.length; i++) {
    rows.push(result.rows.item(i));
  }
  return rows;
};

export const getInvoiceById = async (id) => {
  const db = await getDB();

  const [invResult] = await db.executeSql(`
    SELECT
      i.*,
      c.name AS customer_name,
      tp.name AS transport_name
    FROM invoices i
    LEFT JOIN customers c ON i.customer_id = c.id
    LEFT JOIN transport_providers tp ON i.transport_provider_id = tp.id
    WHERE i.id = ?
  `, [id]);

  if (invResult.rows.length === 0) return null;

  const invoice = invResult.rows.item(0);

  const [itemsResult] = await db.executeSql(`
    SELECT
      ii.*,
      s.code AS sku_code,
      s.item_name
    FROM invoice_items ii
    LEFT JOIN sku_codes s ON ii.sku_id = s.id
    WHERE ii.invoice_id = ?
    ORDER BY rowid ASC
  `, [id]);

  const items = [];
  for (let i = 0; i < itemsResult.rows.length; i++) {
    items.push(itemsResult.rows.item(i));
  }

  return { ...invoice, items };
};

export const saveInvoice = async (invoice) => {
  const db = await getDB();
  await db.executeSql(
    `INSERT OR REPLACE INTO invoices
      (id, invoice_number, customer_id, transport_provider_id, invoice_date,
       total_amount, status, device_created_at, updated_at, sync_status,
       created_by_id, supported_by_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      invoice.id,
      invoice.invoice_number,
      invoice.customer_id || null,
      invoice.transport_provider_id || null,
      invoice.invoice_date,
      invoice.total_amount || 0,
      invoice.status || 'active',
      invoice.device_created_at,
      invoice.updated_at,
      invoice.sync_status || 'pending',
      invoice.created_by_id || null,
      invoice.supported_by_id || null,
    ]
  );
};

export const updateInvoiceStatus = async (id, status) => {
  const db = await getDB();
  await db.executeSql(
    `UPDATE invoices SET status = ?, updated_at = ?, sync_status = 'pending' WHERE id = ?`,
    [status, new Date().toISOString(), id]
  );
};

export const getPendingInvoices = async () => {
  const db = await getDB();
  const [result] = await db.executeSql(
    `SELECT * FROM invoices WHERE sync_status = 'pending'`
  );
  const rows = [];
  for (let i = 0; i < result.rows.length; i++) {
    rows.push(result.rows.item(i));
  }
  return rows;
};

export const markInvoiceSynced = async (id) => {
  const db = await getDB();
  await db.executeSql(
    `UPDATE invoices SET sync_status = 'synced' WHERE id = ?`,
    [id]
  );
};

// ─────────────────────────────────────────────
// INVOICE ITEMS
// ─────────────────────────────────────────────

export const saveInvoiceItems = async (items) => {
  const db = await getDB();
  await db.transaction(async (tx) => {
    for (const item of items) {
      await tx.executeSql(
        `INSERT OR REPLACE INTO invoice_items
          (id, invoice_id, sku_id, quantity, unit, length, pieces, rate, total,
           photo_local_path, photo_uploaded, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          item.id,
          item.invoice_id,
          item.sku_id,
          item.quantity || 0,
          item.unit || 'pieces',
          item.length || null,
          item.pieces || null,
          item.rate || 0,
          item.total || 0,
          item.photo_local_path || null,
          item.photo_uploaded || 0,
          item.updated_at,
        ]
      );
    }
  });
};

export const getItemsByInvoiceId = async (invoiceId) => {
  const db = await getDB();
  const [result] = await db.executeSql(`
    SELECT
      ii.*,
      s.code AS sku_code,
      s.item_name
    FROM invoice_items ii
    LEFT JOIN sku_codes s ON ii.sku_id = s.id
    WHERE ii.invoice_id = ?
    ORDER BY rowid ASC
  `, [invoiceId]);
  const rows = [];
  for (let i = 0; i < result.rows.length; i++) {
    rows.push(result.rows.item(i));
  }
  return rows;
};

export const getPendingPhotoUploads = async () => {
  const db = await getDB();
  const [result] = await db.executeSql(
    `SELECT * FROM invoice_items WHERE photo_local_path IS NOT NULL AND photo_uploaded = 0`
  );
  const rows = [];
  for (let i = 0; i < result.rows.length; i++) {
    rows.push(result.rows.item(i));
  }
  return rows;
};

export const markPhotoUploaded = async (itemId) => {
  const db = await getDB();
  await db.executeSql(
    `UPDATE invoice_items SET photo_uploaded = 1 WHERE id = ?`,
    [itemId]
  );
};

// ─────────────────────────────────────────────
// LAST RATE
// ─────────────────────────────────────────────

export const getLastRateLocal = async (customerId, skuId) => {
  const db = await getDB();
  const [result] = await db.executeSql(`
    SELECT ii.rate, i.invoice_date, i.invoice_number
    FROM invoice_items ii
    JOIN invoices i ON ii.invoice_id = i.id
    WHERE ii.sku_id = ? AND i.customer_id = ? AND i.status != 'deleted'
    ORDER BY i.invoice_date DESC, i.device_created_at DESC
    LIMIT 1
  `, [skuId, customerId]);

  if (result.rows.length === 0) return { rate: null };
  return result.rows.item(0);
};
