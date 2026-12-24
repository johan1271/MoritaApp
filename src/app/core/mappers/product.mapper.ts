import { Product, ProductVariant } from '../models';
import { kitsAvailable } from '../services/sellables.service';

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
  attributes: { attributeId: string; attribute: string; valueId: string; value: string }[];
  components: { variantId: string; sku: string; name: string; costAvg: string; quantity: string }[];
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

/** Une el producto con sus existencias. Un kit vale y alcanza según sus piezas. */
export function toProduct(p: ApiProduct, stock: ReadonlyMap<string, number>): Product {
  const kit = p.type === 'bundle';
  const variants: ProductVariant[] = p.variants.map((v) => ({
    id: v.id,
    code: v.sku,
    name: v.name,
    price: Number(v.price),
    cost: kit
      ? v.components.reduce((sum, c) => sum + Number(c.costAvg) * Number(c.quantity), 0)
      : Number(v.costAvg),
    stock: kit ? kitsAvailable(v.components, stock) : (stock.get(v.id) ?? 0),
    minStock: Number(v.minStock),
    valueIds: v.attributes.map((a) => a.valueId),
    components: v.components.map((c) => ({
      variantId: c.variantId,
      sku: c.sku,
      name: c.name,
      quantity: Number(c.quantity),
    })),
  }));
  const main = variants[Math.max(0, p.variants.findIndex((v) => v.isDefault))];
  return {
    id: p.id,
    type: p.type,
    variants,
    code: main?.code ?? '',
    name: p.name,
    description: p.description ?? '',
    price: main?.price ?? 0,
    cost: main?.cost ?? 0,
    stock: variants.reduce((sum, v) => sum + v.stock, 0),
    minStock: main?.minStock ?? 0,
    categoryId: p.categoryId,
    categoryName: p.categoryName,
    supplierId: p.supplierId ?? '',
    imageUrl: p.imageUrl ?? '',
    active: p.isActive,
    createdAt: new Date(p.createdAt),
    updatedAt: new Date(p.updatedAt),
  };
}
