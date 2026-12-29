export type AppTab = 'home' | 'products' | 'orders' | 'profile';

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Processing'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled';

export const CANONICAL_ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
];

export interface Product {
  /** 1-indexed spreadsheet row number (row 1 is header). */
  rowNumber: number;
  productId: string;
  productName: string;
  category: string;
  coveringType: string;
  price: number;
  stockQuantity: number;
  description: string;
  imageUrl: string;
}

export interface ProductInput {
  productId: string;
  productName: string;
  category: string;
  coveringType: string;
  price: number;
  stockQuantity: number;
  description: string;
  imageUrl: string;
}

export interface Order {
  /** 1-indexed spreadsheet row number (row 1 is header). */
  rowNumber: number;
  orderId: string;
  customerName: string;
  phone: string;
  items: string;
  totalAmount: number;
  orderStatus: string;
  orderDate: string;
  address: string;
}

export interface OrderInput {
  orderId: string;
  customerName: string;
  phone: string;
  items: string;
  totalAmount: number;
  orderStatus: string;
  orderDate: string;
  address: string;
}

export interface SheetTabMeta {
  sheetId: number;
  title: string;
}

export interface SpreadsheetConfig {
  spreadsheetId: string;
  title: string;
  productsSheetTitle: string;
  ordersSheetTitle: string;
  tabs: SheetTabMeta[];
}

export interface SheetSchema {
  productsHeaders: string[];
  ordersHeaders: string[];
  productsSheetId: number;
  ordersSheetId: number;
}

export interface ConfirmState {
  title: string;
  description: string;
  confirmLabel: string;
  tone?: 'gold' | 'danger';
  onConfirm: () => Promise<void> | void;
}
