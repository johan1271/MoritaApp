import { Category } from '../models';

/** Categoría como la entrega la API. */
export interface ApiCategory {
  id: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  isActive: boolean;
  skuPrefix: string | null;
  markupPercent: string | null;
}

export function toCategory(c: ApiCategory): Category {
  return {
    id: c.id,
    name: c.name,
    description: c.description ?? '',
    imageUrl: c.imageUrl ?? '',
    active: c.isActive,
    skuPrefix: c.skuPrefix ?? '',
    markupPercent: c.markupPercent === null ? null : Number(c.markupPercent),
  };
}

export function fromCategory(c: Partial<Category>) {
  return {
    name: c.name,
    description: c.description || null,
    isActive: c.active,
    skuPrefix: c.skuPrefix || null,
    markupPercent: c.markupPercent ?? null,
  };
}
