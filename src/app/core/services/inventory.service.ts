import { Injectable, inject, signal } from '@angular/core';
import {
  ApiProduct,
  ApiStock,
  toProduct,
} from '../mappers/product.mapper';
import { Product } from '../models';
import { apiErrorMessage } from './api-error';
import { ApiService } from './api.service';

export interface ProductInput {
  code: string;
  name: string;
  description: string;
  price: number;
  cost: number;
  stock: number;
  minStock: number;
  categoryId: string;
  supplierId: string;
  active: boolean;
  /** Foto nueva; null la quita; sin definir, queda la que tenga. */
  photo?: File | null;
}

@Injectable({
  providedIn: 'root'
})
export class InventoryService {
  private api = inject(ApiService);
  private _products = signal<Product[]>([]);

  products$ = this._products.asReadonly();

  /** Productos (también inactivos) con sus existencias en la sede principal. */
  async load(): Promise<void> {
    const [products, stock] = await Promise.all([
      this.api.all<ApiProduct>('/products'),
      this.api.all<ApiStock>('/inventory/stock'),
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
      const created = await this.api.post<ApiProduct>('/products', {
        name: input.name,
        description: input.description || null,
        categoryId: input.categoryId,
        supplierId: input.supplierId || null,
        isActive: input.active,
        variants: [
          { sku: input.code, price: input.price, minStock: input.minStock },
        ],
      });
      if (input.stock > 0) {
        try {
          await this.receive(created.variants[0].id, input);
        } catch {
          throw new Error(
            'El producto se creó, pero no se registraron sus existencias. Ciérralo y edítalo desde la lista para agregarlas.',
          );
        }
      }
      await this.savePhoto(created.id, input.photo);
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
        await this.api.patch(`/variants/${current.variantId}`, variant);
      await this.api.patch(`/products/${current.id}`, {
        name: input.name,
        description: input.description || null,
        categoryId: input.categoryId,
        supplierId: input.supplierId || null,
        isActive: input.active,
      });
      if (input.stock !== current.stock)
        await this.changeStock(current, input);
      await this.savePhoto(current.id!, input.photo);
    } finally {
      await this.load();
    }
  }

  /** Sube la nueva y después borra la anterior: si la subida falla, el producto conserva su foto. */
  private async savePhoto(productId: string, photo?: File | null) {
    if (photo === undefined) return;
    try {
      const { photos } = await this.api.get<{ photos: { id: string }[] }>(`/products/${productId}`);
      if (photo) await this.api.uploadPhoto(`/products/${productId}/photos`, photo);
      if (photos[0]) await this.api.delete(`/products/${productId}/photos/${photos[0].id}`);
    } catch (error) {
      throw new Error(
        `El producto se guardó, pero la foto no (${apiErrorMessage(error, 'no se pudo subir')}). Ciérralo y edítalo desde la lista para intentarlo de nuevo.`,
      );
    }
  }

  /** Lo oculta de la venta sin borrarlo: el historial lo conserva y se puede reactivar. */
  async deactivateProduct(id: string): Promise<void> {
    await this.api.patch(`/products/${id}`, { isActive: false });
    await this.load();
  }

  /** Estando en cero, lo que entra es mercancía con costo; si ya había, es un conteo. */
  private async changeStock(current: Product, input: ProductInput) {
    if (current.stock === 0) {
      await this.receive(current.variantId!, input);
      return;
    }
    await this.api.post('/inventory/counts', {
      reason: 'Corrección desde la ficha del producto',
      items: [{ variantId: current.variantId, counted: input.stock }],
    });
  }

  private receive(variantId: string, input: ProductInput) {
    return this.api.post('/inventory/receipts', {
      note: 'Registrado desde la ficha del producto',
      items: [{ variantId, quantity: input.stock, unitCost: input.cost }],
    });
  }
}
