import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { GmailAuthTokens } from '../types/api';

interface AuthState {
  tokens: GmailAuthTokens | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;

  // Actions
  setTokens: (tokens: GmailAuthTokens) => Promise<void>;
  clearTokens: () => Promise<void>;
  loadStoredTokens: () => Promise<void>;
  setError: (error: string | null) => void;
  setLoading: (loading: boolean) => void;
  isTokenExpired: () => boolean;
}

const AUTH_STORAGE_KEY = 'dealscanner_auth_tokens';

export const useAuthStore = create<AuthState>((set, get) => ({
  tokens: null,
  isAuthenticated: false,
  isLoading: true,
  error: null,

  setTokens: async (tokens: GmailAuthTokens) => {
    try {
      await AsyncStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(tokens));
      set({ tokens, isAuthenticated: true, error: null });
    } catch (error) {
      console.error('Failed to save auth tokens:', error);
      set({ error: 'Failed to save authentication' });
    }
  },

  clearTokens: async () => {
    try {
      await AsyncStorage.removeItem(AUTH_STORAGE_KEY);
      set({ tokens: null, isAuthenticated: false, error: null });
    } catch (error) {
      console.error('Failed to clear auth tokens:', error);
    }
  },

  loadStoredTokens: async () => {
    set({ isLoading: true });
    try {
      const stored = await AsyncStorage.getItem(AUTH_STORAGE_KEY);
      if (stored) {
        const tokens: GmailAuthTokens = JSON.parse(stored);
        // Check if token is expired
        if (tokens.expiresAt > Date.now()) {
          set({ tokens, isAuthenticated: true, isLoading: false });
          return;
        }
      }
      set({ tokens: null, isAuthenticated: false, isLoading: false });
    } catch (error) {
      console.error('Failed to load auth tokens:', error);
      set({ tokens: null, isAuthenticated: false, isLoading: false });
    }
  },

  setError: (error: string | null) => set({ error }),

  setLoading: (isLoading: boolean) => set({ isLoading }),

  isTokenExpired: () => {
    const { tokens } = get();
    if (!tokens) return true;
    return tokens.expiresAt <= Date.now();
  },
}));
