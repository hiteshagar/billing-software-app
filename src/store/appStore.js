import { create } from 'zustand';

const useAppStore = create((set) => ({
  customers: [],
  skus: [],
  transportProviders: [],
  settings: {
    invoice_prefix: 'INV-',
    accountant_email: '',
    accountant_whatsapp: '',
  },

  setCustomers: (customers) => set({ customers }),
  setSkus: (skus) => set({ skus }),
  setTransportProviders: (transportProviders) => set({ transportProviders }),
  setSettings: (settings) => set({ settings }),
}));

export default useAppStore;
