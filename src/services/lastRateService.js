import NetInfo from '@react-native-community/netinfo';
import { getLastRateFromServer } from './api';
import { getLastRateLocal } from '../database/queries';

export const getLastRate = async (customerId, skuId) => {
  if (!customerId || !skuId) return null;

  const state = await NetInfo.fetch();

  if (state.isConnected) {
    try {
      const { data } = await getLastRateFromServer(customerId, skuId);
      // Server returns { rate, invoice_date, invoice_number } or { rate: null }
      return data;
    } catch (e) {
      console.warn('[LastRate] Failed to fetch from server, falling back to local:', e.message);
      // Fall through to local lookup
    }
  }

  // Offline fallback: query local SQLite database
  return await getLastRateLocal(customerId, skuId);
};
