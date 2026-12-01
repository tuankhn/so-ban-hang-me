export type ProductCategory = 'phan-bon' | 'thuoc-sau-rieng' | 'hang-khac';

export const CATEGORY_LABELS: Record<ProductCategory, string> = {
  'phan-bon': 'Phân bón',
  'thuoc-sau-rieng': 'Thuốc sầu riêng',
  'hang-khac': 'Hàng khác',
};

export const COMMON_UNITS = ['Chai', 'Gói', 'Bao', 'Xô', 'Can', 'Lít', 'Kg', 'Hộp', 'Cái'] as const;

export interface Product {
  id: string;
  name: string;
  price: number;
  unit: string;
  category: ProductCategory;
  imageUrl?: string | null;
  imageDataUrl?: string | null;
  note?: string | null;
  isDeleted: boolean;
  deletedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CartItem {
  productId: string;
  name: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  catalogPrice: number;
  imageUrl?: string | null;
}

export interface InvoiceItem {
  productId: string;
  name: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  customerName: string;
  customerAddress: string;
  customerPhone?: string;
  note?: string;
  items: InvoiceItem[];
  totalAmount: number;
  issuedDate: string; // YYYY-MM-DD
  createdAt: string;
  updatedAt: string;
  isDeleted: boolean;
  deletedAt?: string | null;
}

export interface ShopSettings {
  id: string;
  shopName: string;
  address: string;
  phone: string;
  businessLine: string;
  sellerName: string;
  updatedAt: string;
}

export type SyncStatusKind = 'synced' | 'syncing' | 'offline' | 'needs_setup' | 'local_only' | 'error';

export interface SyncState {
  status: SyncStatusKind;
  lastSyncedAt?: string | null;
  pendingCount: number;
  message?: string;
}
