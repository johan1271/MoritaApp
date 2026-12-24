import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '@environments/environment';
import {
  ApiProduct,
  ApiStock,
  toProduct,
} from '../mappers/product.mapper';
import { Product } from '../models';

const API = environment.apiUrl;
const PAGE_SIZE = 100;

export interface ProductInput {
  code: string;
  name: string;
  description: string;
  price: number;
  cost: number;
  stock: number;
  minStock: number;
  categoryId: string;
  active: boolean;
}

interface Page<T> {
  items: T[];
  total: number;
}

@Injectable({
  providedIn: 'root'
})
export class InventoryService {
  private http = inject(HttpClient);
  private _products = signal<Product[]>([]);

  products$ = this._products.asReadonly();

  /** Productos (también inactivos) con sus existencias en la sede principal. */
  async load(): Promise<void> {
    const [products, stock] = await Promise.all([
      this.fetchAll<ApiProduct>('products'),
      this.fetchAll<ApiStock>('inventory/stock'),
    ]);
    const onHand = new Map(stock.map((s) => [s.variantId, Number(s.onHand)]));
    this._products.set(products.map((p) => toProduct(p, onHand)));
  }

  /**
   * Crea el producto y registra lo que hay como entrada de mercancía con su costo.
   * Pase lo que pase recarga la lista: si falla la entrada, el producto ya existe.
   */
  async addProduct(input: ProductInput): Promise<void> {
    try {
      const created = await firstValueFrom(
        this.http.post<ApiProduct>(`${API}/products`, {
          name: input.name,
          description: input.description || null,
          categoryId: input.categoryId,
          isActive: input.active,
          variants: [
            { sku: input.code, price: input.price, minStock: input.minStock },
          ],
        }),
      );
      if (input.stock > 0) {
        try {
          await this.receive(created.variants[0].id, input);
        } catch {
          throw new Error(
            'El producto se creó, pero no se registraron sus existencias. Ciérralo y edítalo desde la lista para agregarlas.',
          );
        }
      }
    } finally {
      await this.load();
    }
  }

  /** Envía solo lo que cambió: precio y existencias tienen permisos e historial propios. */
  async updateProduct(current: Product, input: ProductInput): Promise<void> {
    const variant: Record<string, unknown> = {};
    if (input.code.toUpperCase() !== current.code) variant['sku'] = input.code;
    if (input.price !== current.price) variant['price'] = input.price;
    if (input.minStock !== (current.minStock ?? 0))
      variant['minStock'] = input.minStock;
    try {
      if (Object.keys(variant).length)
        await firstValueFrom(
          this.http.patch(`${API}/variants/${current.variantId}`, variant),
        );
      await firstValueFrom(
        this.http.patch(`${API}/products/${current.id}`, {
          name: input.name,
          description: input.description || null,
          categoryId: input.categoryId,
          isActive: input.active,
        }),
      );
      if (input.stock !== current.stock)
        await this.changeStock(current, input);
    } finally {
      await this.load();
    }
  }

  /** Lo oculta de la venta sin borrarlo: el historial lo conserva y se puede reactivar. */
  async deactivateProduct(id: string): Promise<void> {
    await firstValueFrom(
      this.http.patch(`${API}/products/${id}`, { isActive: false }),
    );
    await this.load();
  }

  /** Estando en cero, lo que entra es mercancía con costo; si ya había, es un conteo. */
  private async changeStock(current: Product, input: ProductInput) {
    if (current.stock === 0) {
      await this.receive(current.variantId!, input);
      return;
    }
    await firstValueFrom(
      this.http.post(`${API}/inventory/counts`, {
        reason: 'Corrección desde la ficha del producto',
        items: [{ variantId: current.variantId, counted: input.stock }],
      }),
    );
  }

  private receive(variantId: string, input: ProductInput) {
    return firstValueFrom(
      this.http.post(`${API}/inventory/receipts`, {
        note: 'Registrado desde la ficha del producto',
        items: [{ variantId, quantity: input.stock, unitCost: input.cost }],
      }),
    );
  }

  private async fetchAll<T>(path: string): Promise<T[]> {
    const items: T[] = [];
    for (let page = 1; ; page++) {
      const res = await firstValueFrom(
        this.http.get<Page<T>>(`${API}/${path}`, {
          params: { page, pageSize: PAGE_SIZE },
        }),
      );
      items.push(...res.items);
      if (!res.items.length || items.length >= res.total) return items;
    }
  }
}
