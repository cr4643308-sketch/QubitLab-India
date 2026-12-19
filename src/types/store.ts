export type ThemeMode = 'dark' | 'light';

export type ProductFormat =
  | 'PDF'
  | 'ZIP'
  | 'Code Pack'
  | 'Hinglish Guide'
  | 'Blueprint'
  | 'Cheat Book'
  | 'Prompt Pack'
  | 'SQL Pack';

export type BadgeAccent = 'yellow' | 'purple';

export type NeonStatusVariant =
  | 'in-progress'
  | 'todo'
  | 'review'
  | 'done'
  | 'hot'
  | 'customizable'
  | 'archived';

export interface Category {
  id: string;
  index: number;
  name: string;
  shortName: string;
  tagline: string;
  status: {
    variant: NeonStatusVariant;
    label: string;
  };
}

export interface Product {
  id: string;
  categoryId: string;
  title: string;
  description: string;
  format: ProductFormat;
  badgeAccent: BadgeAccent;
  price: number;
  meta: string;
  highlights: string[];
}

export interface UserAccount {
  username: string;
  email?: string;
  password: string;
  provider?: 'key' | 'google' | 'github' | 'discord';
  rememberMe?: boolean;
  createdAt: string;
}

export interface DownloadTask {
  id: string;
  filename: string;
  fileSize: string;
  fileType: 'PDF' | 'CODE' | 'ZIP' | 'TEXT' | 'PNG';
  mode: 'download' | 'upload';
  subtitle?: string;
  product?: Product;
  categoryName?: string;
}

export type AppRoute =
  | { page: 'home' }
  | { page: 'pricing' }
  | { page: 'code-lab' }
  | { page: 'ai-solver' }
  | { page: 'support' }
  | { page: 'login' }
  | { page: 'privacy' }
  | { page: 'terms' }
  | { page: 'refund-policy' }
  | { page: 'cookie-policy' }
  | { page: 'delete-data' }
  | { page: 'thank-you' }
  | { page: 'not-found' }
  | { page: 'admin-payments' }
  | { page: 'category'; categoryId: string };

export interface UserProfile {
  id: string;
  username: string;
  webShownName: string;
  email?: string;
  phone?: string;
  role: 'student';
  purchasedItems?: string[];
  hasPassword?: boolean;
  authProvider?: 'otp' | 'password' | 'google';
  createdAt?: string;
}

export type OrderStatus =
  | 'CREATED'
  | 'PENDING_VERIFICATION'
  | 'VERIFIED'
  | 'REJECTED'
  | 'EXPIRED';

export type PaymentMethodId = 'phonepe' | 'paytm' | 'gpay' | 'upi';

export interface UpiOrder {
  orderId: string;
  userId: string;
  username: string;
  webShownName: string;
  productId: string;
  productTitle: string;
  categoryName: string;
  basePrice: number;
  discountPercent: number;
  lockedAmount: number;
  referralCode: string;
  upiId: string;
  payeeName: string;
  upiDeepLink: string;
  status: OrderStatus;
  utr: string | null;
  paymentMethod: PaymentMethodId;
  idempotencyKey: string;
  createdAt: string;
  expiresAt: number;
  updatedAt: string;
}

export interface UpiAccountConfig {
  id: string;
  upiId: string;
  label: string;
  active: boolean;
}

export interface ThankYouData {
  kind: 'purchase' | 'pending' | 'signup';
  title: string;
  subtitle: string;
  username?: string;
  webShownName?: string;
  orderId?: string;
  utr?: string | null;
  orderStatus?: OrderStatus;
  product?: Product;
  categoryName?: string;
  paymentMethodLabel?: string;
  finalPrice?: number;
  discountPercent?: number;
  referralCode?: string;
}

export interface CodeRunnerSettings {
  accent: 'purple' | 'blue' | 'green' | 'yellow' | 'red';
  fontSize: number;
  layout: 'horizontal' | 'vertical';
}
