import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Android emulator uses 10.0.2.2 to reach host machine localhost.
// Change to actual server IP when testing on a physical device.
// e.g. const API_URL = 'http://192.168.1.100:3000';
//const API_URL = 'http://10.0.2.2:3000';
const API_URL = 'https://billing-api.navkiraninfotech.com';

const api = axios.create({
  baseURL: API_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor: attach employee token and log
api.interceptors.request.use(
  async (config) => {
    console.log(`[API] ${config.method?.toUpperCase()} ${config.url}`);
    try {
      const token = await AsyncStorage.getItem('employee_token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (e) {
      // Non-fatal: continue without token
    }
    return config;
  },
  (error) => {
    console.error('[API] Request error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor for logging
api.interceptors.response.use(
  (response) => {
    console.log(`[API] Response ${response.status} from ${response.config.url}`);
    return response;
  },
  (error) => {
    console.error('[API] Response error:', error.message);
    return Promise.reject(error);
  }
);

export const pullMasterData = () => api.get('/api/mobile/sync/pull');

export const pushInvoices = (data) => api.post('/api/mobile/sync/push', data);

export const uploadPhoto = (invoiceItemId, photoPath) => {
  const formData = new FormData();
  formData.append('invoice_item_id', invoiceItemId);
  formData.append('photo', {
    uri: 'file://' + photoPath,
    type: 'image/jpeg',
    name: 'photo.jpg',
  });
  return api.post('/api/mobile/sync/upload-photo', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};

export const getLastRateFromServer = (customerId, skuId) =>
  api.get('/api/mobile/last-rate', {
    params: { customer_id: customerId, sku_id: skuId },
  });

export default api;
