import type { PaymentMethodId, UpiOrder } from '../types/store';
import { COMMON_API_HEADERS, getAuthHeaders } from './auth';

export interface CreateOrderResult {
  ok: boolean;
  alreadyOwned?: boolean;
  pendingVerification?: boolean;
  order?: UpiOrder | null;
  error?: string;
}

export interface SubmitUtrResult {
  ok: boolean;
  order?: UpiOrder;
  error?: string;
}

export async function fetchServerPurchases(): Promise<string[]> {
  try {
    const res = await fetch('/api/purchases', {
      method: 'GET',
      credentials: 'include',
      headers: getAuthHeaders(),
    });
    if (!res.ok) return [];
    const data = (await res.json().catch(() => ({}))) as { productIds?: unknown };
    return Array.isArray(data.productIds)
      ? data.productIds.filter((id): id is string => typeof id === 'string')
      : [];
  } catch {
    return [];
  }
}

export async function fetchMyOrders(): Promise<UpiOrder[]> {
  try {
    const res = await fetch('/api/upi/my-orders', {
      method: 'GET',
      credentials: 'include',
      headers: getAuthHeaders(),
    });
    if (!res.ok) return [];
    const data = (await res.json().catch(() => ({}))) as { orders?: UpiOrder[] };
    return Array.isArray(data.orders) ? data.orders : [];
  } catch {
    return [];
  }
}

export async function createUpiOrder(payload: {
  productId: string;
  referralCode: string;
  method: PaymentMethodId;
  idempotencyKey: string;
}): Promise<CreateOrderResult> {
  try {
    const res = await fetch('/api/upi/create-order', {
      method: 'POST',
      credentials: 'include',
      headers: COMMON_API_HEADERS,
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => ({}))) as CreateOrderResult;
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || 'Could not create UPI order.' };
    }
    return data;
  } catch {
    return { ok: false, error: 'Network error while creating payment order.' };
  }
}

export async function fetchOrderStatus(orderId: string): Promise<UpiOrder | null> {
  try {
    const res = await fetch(`/api/upi/orders/${encodeURIComponent(orderId)}`, {
      method: 'GET',
      credentials: 'include',
      headers: getAuthHeaders(),
    });
    if (!res.ok) return null;
    const data = (await res.json().catch(() => ({}))) as { order?: UpiOrder };
    return data.order ?? null;
  } catch {
    return null;
  }
}

export async function submitOrderUtr(payload: {
  orderId: string;
  utr: string;
  method?: PaymentMethodId;
}): Promise<SubmitUtrResult> {
  try {
    const res = await fetch('/api/upi/submit-utr', {
      method: 'POST',
      credentials: 'include',
      headers: COMMON_API_HEADERS,
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => ({}))) as SubmitUtrResult;
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || 'Could not submit UTR.', order: data.order };
    }
    return data;
  } catch {
    return { ok: false, error: 'Network error while submitting UTR.' };
  }
}

export async function verifyDownloadAuthorized(productId: string): Promise<boolean> {
  try {
    const res = await fetch(`/api/downloads/${encodeURIComponent(productId)}`, {
      method: 'GET',
      credentials: 'include',
      headers: getAuthHeaders(),
    });
    if (!res.ok) return false;
    const data = (await res.json().catch(() => ({}))) as { authorized?: boolean };
    return data.authorized === true;
  } catch {
    return false;
  }
}
