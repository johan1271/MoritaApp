import { Injectable, inject, signal } from '@angular/core';
import { ApiProduct, ApiStock } from '../mappers/product.mapper';
import { Sellable } from '../models/sale';
import { ApiService } from './api.service';

export function toSellables(products: ApiProduct[], stock: ApiStock[]): Sellable[] {
  const onHand = new Map(stock.map((s) => [s.variantId, Number(s.onHand)]));
  return products.flatMap((p) =>
    p.variants
      .filter((v) => v.isActive)
      .map((v) => ({
        variantId: v.id,
        type: p.type,
        sku: v.sku,
        name: v.name,
        price: Number(v.price),
        imageUrl: p.imageUrl,
        stock:
          p.type === 'service'
            ? null
            : p.type === 'bundle'
              ? kitsAvailable(v.components, onHand)
              : (onHand.get(v.id) ?? 0),
      })),
  );
}

/** Cuántos kits se arman con lo que hay: manda la pieza que menos alcanza. */
export function kitsAvailable(
  components: { variantId: string; quantity: string }[],
  onHand: ReadonlyMap<string, number>,
): number {
  if (!components.length) return 0;
  return Math.max(
    0,
    Math.min(...components.map((c) => Math.floor((onHand.get(c.variantId) ?? 0) / Number(c.quantity)))),
  );
}

/** Productos que se pueden vender ahora, con sus existencias. */
@Injectable({
  providedIn: 'root'
})
export class SellablesService {
  private api = inject(ApiService);
  items = signal<Sellable[]>([]);

  async load(): Promise<void> {
    const [products, stock] = await Promise.all([
      this.api.all<ApiProduct>('/products', { isActive: true }),
      this.api.all<ApiStock>('/inventory/stock'),
    ]);
    this.items.set(toSellables(products, stock));
  }

  /** Lo que lee el lector: un código de barras o un SKU exacto. */
  async scan(code: string): Promise<{ item: Sellable; quantity: number } | null> {
    const bySku = this.items().find((i) => i.sku === code.toUpperCase());
    if (bySku) return { item: bySku, quantity: 1 };
    const hit = await this.api.get<{ variant: { id: string }; barcode: { factor: string } | null }>(
      '/products/lookup',
      { code },
    );
    const item = this.items().find((i) => i.variantId === hit.variant.id);
    return item ? { item, quantity: Number(hit.barcode?.factor ?? 1) } : null;
  }
}
