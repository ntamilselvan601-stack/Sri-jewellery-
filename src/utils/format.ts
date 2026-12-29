import { Product } from '../types';

export function formatCurrency(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: safe % 1 === 0 ? 0 : 2,
  }).format(safe);
}

export function getStockMeta(qty: number): {
  label: string;
  tone: 'in' | 'low' | 'out';
  textClass: string;
} {
  if (qty <= 0) {
    return {
      label: 'Out of stock',
      tone: 'out',
      textClass: 'text-[#E38C8C]',
    };
  }
  if (qty === 1) {
    return {
      label: '1 in stock',
      tone: 'low',
      textClass: 'text-[#E8C56C]',
    };
  }
  if (qty <= 5) {
    return {
      label: `${qty} in stock`,
      tone: 'low',
      textClass: 'text-[#E8C56C]',
    };
  }
  return {
    label: `${qty} in stock`,
    tone: 'in',
    textClass: 'text-[#9CC9A7]',
  };
}

export function getOrderStatusStyle(status: string): {
  textClass: string;
  label: string;
} {
  const normalized = status.trim().toLowerCase();
  if (normalized === 'delivered' || normalized === 'completed') {
    return { textClass: 'text-[#9CC9A7]', label: status || 'Delivered' };
  }
  if (normalized === 'shipped' || normalized === 'dispatched') {
    return { textClass: 'text-[#9AC2E6]', label: status || 'Shipped' };
  }
  if (normalized === 'confirmed' || normalized === 'processing') {
    return { textClass: 'text-[#E8C56C]', label: status || 'Processing' };
  }
  if (normalized === 'cancelled' || normalized === 'canceled') {
    return { textClass: 'text-[#E38C8C]', label: status || 'Cancelled' };
  }
  return { textClass: 'text-[#D6C59E]', label: status || 'Pending' };
}

export function suggestNextProductId(products: Product[]): string {
  const prefix = 'SCJ-';
  let maxNum = 100;
  for (const p of products) {
    const match = p.productId.match(/(\d+)$/);
    if (match) {
      const n = Number.parseInt(match[1], 10);
      if (Number.isFinite(n) && n > maxNum) maxNum = n;
    }
  }
  return `${prefix}${maxNum + 1}`;
}

export function suggestNextOrderId(orderIds: string[]): string {
  const prefix = 'ORD-';
  let maxNum = 1000;
  for (const id of orderIds) {
    const match = id.match(/(\d+)$/);
    if (match) {
      const n = Number.parseInt(match[1], 10);
      if (Number.isFinite(n) && n > maxNum) maxNum = n;
    }
  }
  return `${prefix}${maxNum + 1}`;
}

export function todayIsoDate(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatReadableDate(dateStr: string): string {
  if (!dateStr) return '—';
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(parsed);
}
