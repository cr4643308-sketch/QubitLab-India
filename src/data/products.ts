import { CATEGORIES } from './categories';
import { PRODUCTS_PART_1 } from './productsPart1';
import { PRODUCTS_PART_2 } from './productsPart2';
import type { Category, Product } from '../types/store';

export { CATEGORIES };

export const PRODUCTS: Product[] = [...PRODUCTS_PART_1, ...PRODUCTS_PART_2];

export const CATEGORY_MAP: Record<string, Category> = CATEGORIES.reduce(
  (acc, category) => {
    acc[category.id] = category;
    return acc;
  },
  {} as Record<string, Category>
);

export function formatINR(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}
