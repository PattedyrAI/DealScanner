export type DiscountType = 'percentage' | 'fixed' | 'bogo' | 'other';

export interface Deal {
  id: string;
  storeId: string;
  storeName: string;
  title: string;
  description: string;
  discountType: DiscountType;
  discountValue?: number;
  startDate: Date;
  endDate: Date;
  sourceEmailId: string;
  extractedAt: Date;
  rawText: string;
  isActive: boolean;
  imageUrl?: string;
}

export interface DealCreate {
  storeId: string;
  storeName: string;
  title: string;
  description: string;
  discountType: DiscountType;
  discountValue?: number;
  startDate: Date;
  endDate: Date;
  sourceEmailId: string;
  rawText: string;
  imageUrl?: string;
}

export interface DealFilter {
  storeId?: string;
  isActive?: boolean;
  startDateFrom?: Date;
  startDateTo?: Date;
  discountType?: DiscountType;
}

export interface DealWithStore extends Deal {
  storeAddress?: string;
  storeLatitude?: number;
  storeLongitude?: number;
}
