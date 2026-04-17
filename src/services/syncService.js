import NetInfo from '@react-native-community/netinfo';
import * as queries from '../database/queries';
import { pullMasterData, pushInvoices, uploadPhoto } from './api';

export const runSync = async () => {
  const state = await NetInfo.fetch();
  if (!state.isConnected) {
    return { success: false, reason: 'offline' };
  }

  try {
    // ── 1. Pull master data from server ──────────────────────────────
    const { data } = await pullMasterData();

    // Upsert customers
    if (Array.isArray(data.customers)) {
      for (const c of data.customers) {
        await queries.upsertCustomer({ ...c, deleted: c.deleted ? 1 : 0 });
      }
    }

    // Upsert SKUs
    if (Array.isArray(data.skus)) {
      for (const s of data.skus) {
        await queries.upsertSKU({ ...s, deleted: s.deleted ? 1 : 0 });
      }
    }

    // Upsert transport providers
    if (Array.isArray(data.transport_providers)) {
      for (const t of data.transport_providers) {
        await queries.upsertTransportProvider({ ...t, deleted: t.deleted ? 1 : 0 });
      }
    }

    // Save settings
    if (data.settings && typeof data.settings === 'object') {
      for (const [key, value] of Object.entries(data.settings)) {
        await queries.setSetting(key, value || '');
      }
    }

    // Upsert employees
    if (Array.isArray(data.employees)) {
      for (const emp of data.employees) {
        await queries.upsertEmployee(emp);
      }
    }

    // ── 2. Push pending invoices to server ───────────────────────────
    const pendingInvoices = await queries.getPendingInvoices();
    if (pendingInvoices.length > 0) {
      const invoicesWithItems = await Promise.all(
        pendingInvoices.map(async (inv) => {
          const items = await queries.getItemsByInvoiceId(inv.id);
          return { ...inv, items };
        })
      );
      await pushInvoices({ invoices: invoicesWithItems });
      for (const inv of pendingInvoices) {
        await queries.markInvoiceSynced(inv.id);
      }
    }

    // ── 3. Upload pending photos ─────────────────────────────────────
    const pendingPhotos = await queries.getPendingPhotoUploads();
    for (const item of pendingPhotos) {
      try {
        await uploadPhoto(item.id, item.photo_local_path);
        await queries.markPhotoUploaded(item.id);
      } catch (e) {
        // Continue with other photos if one fails
        console.warn(`[Sync] Failed to upload photo for item ${item.id}:`, e.message);
      }
    }

    return { success: true };
  } catch (e) {
    console.error('[Sync] Sync failed:', e.message);
    return { success: false, reason: e.message };
  }
};

// Subscribe to network changes and auto-sync when connection is restored
export const startAutoSync = (onSyncComplete) => {
  return NetInfo.addEventListener(async (state) => {
    if (state.isConnected) {
      console.log('[Sync] Network connected, starting auto-sync...');
      const result = await runSync();
      console.log('[Sync] Auto-sync result:', result);
      if (onSyncComplete) {
        onSyncComplete(result);
      }
    }
  });
};
