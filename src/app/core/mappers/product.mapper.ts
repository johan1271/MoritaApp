import { Product } from '../models';

/** Los montos y cantidades llegan como texto para no perder precisión. */
export interface ApiVariant {
  id: string;
  sku: string;
  name: string;
  price: string;
  costAvg: string;
  minStock: string;
  isDefault: boolean;
  isActive: boolean;
  components: { variantId: string; quantity: string }[];
}

export interface ApiProduct {
  id: string;
  name: string;
  type: 'simple' | 'variant' | 'service' | 'bundle';
  description: string | null;
  categoryId: string;
  categoryName: string;
  supplierId: string | null;
  imageUrl: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  variants: ApiVariant[];
}

export interface ApiStock {
  variantId: string;
  onHand: string;
}

/** Une el producto con sus existencias. Si tiene varias variantes, muestra la principal y suma el stock. */
export function toProduct(
  p: ApiProduct,
  stock: ReadonlyMap<string, number>,
): Product {
  const main = p.variants.find((v) => v.isDefault) ?? p.variants[0];
  return {
    id: p.id,
    variantId: main?.id,
    variantCount: p.variants.length,
    code: main?.sku ?? '',
    name: p.name,
    description: p.description ?? '',
    price: Number(main?.price ?? 0),
    cost: Number(main?.costAvg ?? 0),
    stock: p.variants.reduce((sum, v) => sum + (stock.get(v.id) ?? 0), 0),
    minStock: Number(main?.minStock ?? 0),
    categoryId: p.categoryId,
    categoryName: p.categoryName,
    supplierId: p.supplierId ?? '',
    imageUrl: p.imageUrl ?? '',
    active: p.isActive,
    createdAt: new Date(p.createdAt),
    updatedAt: new Date(p.updatedAt),
  };
}
