import { create } from 'zustand';
import { Deal, DealFilter, DealWithStore } from '../types/deal';
import * as dealsDb from '../database/deals';
import * as storesDb from '../database/stores';

interface DealsState {
  deals: Deal[];
  weeklyDeals: Deal[];
  selectedDeal: DealWithStore | null;
  isLoading: boolean;
  error: string | null;
  filter: DealFilter;

  // Actions
  loadAllDeals: () => Promise<void>;
  loadWeeklyDeals: () => Promise<void>;
  loadDealsByStore: (storeId: string) => Promise<void>;
  loadDealById: (dealId: string) => Promise<void>;
  addDeal: (deal: Parameters<typeof dealsDb.createDeal>[0]) => Promise<Deal>;
  updateDeal: (dealId: string, updates: Partial<Deal>) => Promise<void>;
  deleteDeal: (dealId: string) => Promise<void>;
  deactivateExpired: () => Promise<number>;
  setFilter: (filter: DealFilter) => void;
  clearFilter: () => void;
  applyFilter: () => Promise<void>;
  clearError: () => void;
}

export const useDealsStore = create<DealsState>((set, get) => ({
  deals: [],
  weeklyDeals: [],
  selectedDeal: null,
  isLoading: false,
  error: null,
  filter: {},

  loadAllDeals: async () => {
    set({ isLoading: true, error: null });
    try {
      const deals = await dealsDb.getAllDeals();
      set({ deals, isLoading: false });
    } catch (error) {
      console.error('Failed to load deals:', error);
      set({ error: 'Failed to load deals', isLoading: false });
    }
  },

  loadWeeklyDeals: async () => {
    set({ isLoading: true, error: null });
    try {
      const weeklyDeals = await dealsDb.getDealsThisWeek();
      set({ weeklyDeals, isLoading: false });
    } catch (error) {
      console.error('Failed to load weekly deals:', error);
      set({ error: 'Failed to load weekly deals', isLoading: false });
    }
  },

  loadDealsByStore: async (storeId: string) => {
    set({ isLoading: true, error: null });
    try {
      const deals = await dealsDb.getDealsByStore(storeId);
      set({ deals, isLoading: false });
    } catch (error) {
      console.error('Failed to load deals by store:', error);
      set({ error: 'Failed to load store deals', isLoading: false });
    }
  },

  loadDealById: async (dealId: string) => {
    set({ isLoading: true, error: null });
    try {
      const deal = await dealsDb.getDealById(dealId);
      if (!deal) {
        set({ selectedDeal: null, isLoading: false, error: 'Deal not found' });
        return;
      }

      // Get store info for the deal
      const store = await storesDb.getStoreById(deal.storeId);
      const dealWithStore: DealWithStore = {
        ...deal,
        storeAddress: store?.address,
        storeLatitude: store?.latitude,
        storeLongitude: store?.longitude,
      };

      set({ selectedDeal: dealWithStore, isLoading: false });
    } catch (error) {
      console.error('Failed to load deal:', error);
      set({ error: 'Failed to load deal details', isLoading: false });
    }
  },

  addDeal: async (dealData) => {
    set({ isLoading: true, error: null });
    try {
      const deal = await dealsDb.createDeal(dealData);

      // Update store deal count
      await storesDb.incrementStoreDealCount(deal.storeId);

      // Refresh lists
      const { loadAllDeals, loadWeeklyDeals } = get();
      await Promise.all([loadAllDeals(), loadWeeklyDeals()]);

      return deal;
    } catch (error) {
      console.error('Failed to add deal:', error);
      set({ error: 'Failed to add deal', isLoading: false });
      throw error;
    }
  },

  updateDeal: async (dealId: string, updates: Partial<Deal>) => {
    set({ isLoading: true, error: null });
    try {
      await dealsDb.updateDeal(dealId, updates);

      // Refresh lists
      const { loadAllDeals, loadWeeklyDeals, selectedDeal } = get();
      await Promise.all([loadAllDeals(), loadWeeklyDeals()]);

      // Refresh selected deal if it was the one updated
      if (selectedDeal?.id === dealId) {
        const { loadDealById } = get();
        await loadDealById(dealId);
      }
    } catch (error) {
      console.error('Failed to update deal:', error);
      set({ error: 'Failed to update deal', isLoading: false });
    }
  },

  deleteDeal: async (dealId: string) => {
    set({ isLoading: true, error: null });
    try {
      await dealsDb.deleteDeal(dealId);

      // Refresh lists
      const { loadAllDeals, loadWeeklyDeals } = get();
      await Promise.all([loadAllDeals(), loadWeeklyDeals()]);
    } catch (error) {
      console.error('Failed to delete deal:', error);
      set({ error: 'Failed to delete deal', isLoading: false });
    }
  },

  deactivateExpired: async () => {
    try {
      const count = await dealsDb.deactivateExpiredDeals();
      if (count > 0) {
        const { loadAllDeals, loadWeeklyDeals } = get();
        await Promise.all([loadAllDeals(), loadWeeklyDeals()]);
      }
      return count;
    } catch (error) {
      console.error('Failed to deactivate expired deals:', error);
      return 0;
    }
  },

  setFilter: (filter: DealFilter) => {
    set({ filter: { ...get().filter, ...filter } });
  },

  clearFilter: () => {
    set({ filter: {} });
  },

  applyFilter: async () => {
    set({ isLoading: true, error: null });
    try {
      const { filter } = get();
      const deals = await dealsDb.filterDeals(filter);
      set({ deals, isLoading: false });
    } catch (error) {
      console.error('Failed to filter deals:', error);
      set({ error: 'Failed to filter deals', isLoading: false });
    }
  },

  clearError: () => set({ error: null }),
}));
