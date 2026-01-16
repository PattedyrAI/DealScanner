import { create } from 'zustand';
import { Store, StoreWithDeals } from '../types/store';
import * as storesDb from '../database/stores';

interface StoresState {
  stores: Store[];
  storesWithDeals: StoreWithDeals[];
  selectedStore: Store | null;
  searchQuery: string;
  searchResults: Store[];
  isLoading: boolean;
  error: string | null;

  // Actions
  loadAllStores: () => Promise<void>;
  loadStoresWithDeals: () => Promise<void>;
  loadStoresWithActiveDeals: () => Promise<void>;
  loadStoreById: (storeId: string) => Promise<void>;
  findOrCreateStore: (name: string, address?: string) => Promise<Store>;
  updateStore: (storeId: string, updates: Partial<Store>) => Promise<void>;
  deleteStore: (storeId: string) => Promise<void>;
  searchStores: (query: string) => Promise<void>;
  clearSearch: () => void;
  clearError: () => void;
}

export const useStoresStore = create<StoresState>((set, get) => ({
  stores: [],
  storesWithDeals: [],
  selectedStore: null,
  searchQuery: '',
  searchResults: [],
  isLoading: false,
  error: null,

  loadAllStores: async () => {
    set({ isLoading: true, error: null });
    try {
      const stores = await storesDb.getAllStores();
      set({ stores, isLoading: false });
    } catch (error) {
      console.error('Failed to load stores:', error);
      set({ error: 'Failed to load stores', isLoading: false });
    }
  },

  loadStoresWithDeals: async () => {
    set({ isLoading: true, error: null });
    try {
      const storesWithDeals = await storesDb.getStoresWithDeals();
      set({ storesWithDeals, isLoading: false });
    } catch (error) {
      console.error('Failed to load stores with deals:', error);
      set({ error: 'Failed to load stores', isLoading: false });
    }
  },

  loadStoresWithActiveDeals: async () => {
    set({ isLoading: true, error: null });
    try {
      const storesWithDeals = await storesDb.getStoresWithActiveDeals();
      set({ storesWithDeals, isLoading: false });
    } catch (error) {
      console.error('Failed to load stores with active deals:', error);
      set({ error: 'Failed to load stores', isLoading: false });
    }
  },

  loadStoreById: async (storeId: string) => {
    set({ isLoading: true, error: null });
    try {
      const store = await storesDb.getStoreById(storeId);
      if (!store) {
        set({ selectedStore: null, isLoading: false, error: 'Store not found' });
        return;
      }
      set({ selectedStore: store, isLoading: false });
    } catch (error) {
      console.error('Failed to load store:', error);
      set({ error: 'Failed to load store details', isLoading: false });
    }
  },

  findOrCreateStore: async (name: string, address?: string) => {
    try {
      const store = await storesDb.findOrCreateStore(name, address);

      // Refresh store list
      const { loadAllStores } = get();
      await loadAllStores();

      return store;
    } catch (error) {
      console.error('Failed to find or create store:', error);
      throw error;
    }
  },

  updateStore: async (storeId: string, updates: Partial<Store>) => {
    set({ isLoading: true, error: null });
    try {
      await storesDb.updateStore(storeId, updates);

      // Refresh store list and selected store
      const { loadAllStores, loadStoresWithDeals, selectedStore } = get();
      await Promise.all([loadAllStores(), loadStoresWithDeals()]);

      if (selectedStore?.id === storeId) {
        const { loadStoreById } = get();
        await loadStoreById(storeId);
      }
    } catch (error) {
      console.error('Failed to update store:', error);
      set({ error: 'Failed to update store', isLoading: false });
    }
  },

  deleteStore: async (storeId: string) => {
    set({ isLoading: true, error: null });
    try {
      await storesDb.deleteStore(storeId);

      // Refresh store lists
      const { loadAllStores, loadStoresWithDeals } = get();
      await Promise.all([loadAllStores(), loadStoresWithDeals()]);

      set({ selectedStore: null });
    } catch (error) {
      console.error('Failed to delete store:', error);
      set({ error: 'Failed to delete store', isLoading: false });
    }
  },

  searchStores: async (query: string) => {
    set({ searchQuery: query });
    if (!query.trim()) {
      set({ searchResults: [] });
      return;
    }

    try {
      const searchResults = await storesDb.searchStores(query);
      set({ searchResults });
    } catch (error) {
      console.error('Failed to search stores:', error);
    }
  },

  clearSearch: () => {
    set({ searchQuery: '', searchResults: [] });
  },

  clearError: () => set({ error: null }),
}));
