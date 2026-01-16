export interface Store {
  id: string;
  name: string;
  normalizedName: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  dealCount: number;
  lastDealDate?: Date;
}

export interface StoreCreate {
  name: string;
  address?: string;
  latitude?: number;
  longitude?: number;
}

export interface StoreWithDeals extends Store {
  activeDeals: number;
  expiredDeals: number;
}

export const KNOWN_STORES: string[] = [
  'Walmart',
  'Target',
  'Costco',
  'Amazon',
  'Best Buy',
  'Home Depot',
  'Lowes',
  'Kroger',
  'Safeway',
  'Walgreens',
  'CVS',
  'Whole Foods',
  'Trader Joes',
  'Aldi',
  'Publix',
  'Meijer',
  'Dollar General',
  'Dollar Tree',
  'Family Dollar',
  'Kohls',
  'Macys',
  'Nordstrom',
  'JCPenney',
  'Sears',
  'Bed Bath Beyond',
  'Michaels',
  'Hobby Lobby',
  'Office Depot',
  'Staples',
  'PetSmart',
  'Petco',
];
