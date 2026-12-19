import { getAuthHeaders, getAuthToken } from './auth';

export interface CheckoutVerificationResult {
  ok: boolean;
  productIds?: string[];
  finalPrice?: number;
  discountPercent?: number;
  error?: string;
}

export async function fetchServerPurchases(): Promise<string[]> {
  if (!getAuthToken()) return [];
  try {
    const res = await fetch('/api/purchases', {
      method: 'GET',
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

export async function verifyCheckoutOnServer(
  productId: string,
  method: string,
  referralCode: string
): Promise<CheckoutVerificationResult> {
  if (!getAuthToken()) {
    return { ok: false, error: 'Please sign in before purchasing a pack.' };
  }
  try {
    const res = await fetch('/api/checkout/verify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
      },
      body: JSON.stringify({ productId, method, referralCode }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      productIds?: string[];
      finalPrice?: number;
      discountPercent?: number;
      error?: string;
    };

    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || 'Could not verify payment.' };
    }
    return {
      ok: true,
      productIds: Array.isArray(data.productIds) ? data.productIds : [],
      finalPrice: data.finalPrice,
      discountPercent: data.discountPercent,
    };
  } catch {
    return { ok: false, error: 'Network error while verifying payment.' };
  }
}

export async function verifyDownloadAuthorized(productId: string): Promise<boolean> {
  if (!getAuthToken()) return false;
  try {
    const res = await fetch(`/api/downloads/${encodeURIComponent(productId)}`, {
      method: 'GET',
      headers: getAuthHeaders(),
    });
    if (!res.ok) return false;
    const data = (await res.json().catch(() => ({}))) as { authorized?: boolean };
    return data.authorized === true;
  } catch {
    return false;
  }
}
