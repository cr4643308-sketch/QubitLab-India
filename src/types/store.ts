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
  | { page: 'category'; categoryId: string };

export interface CodeRunnerSettings {
  accent: 'purple' | 'blue' | 'green' | 'yellow' | 'red';
  fontSize: number;
  layout: 'horizontal' | 'vertical';
}
