import { Deal } from './deal';
import { Store } from './store';

export type RootStackParamList = {
  Home: undefined;
  Stores: undefined;
  StoreDetail: { storeId: string; storeName: string };
  DealDetail: { dealId: string };
  Sync: undefined;
  Settings: undefined;
};

export type TabParamList = {
  HomeTab: undefined;
  StoresTab: undefined;
  SyncTab: undefined;
  SettingsTab: undefined;
};

declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}
