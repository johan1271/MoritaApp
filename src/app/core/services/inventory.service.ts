import { Injectable, inject, signal } from '@angular/core';
import { ApiProduct, ApiStock, ApiVariant, toProduct } from '../mappers/product.mapper';
import { Product, ProductVariant } from '../models';
import { apiErrorMessage } from './api-error';
import { ApiService } from './api.service';

export interface VariantInput {
  /** Vacío si es nueva. */
  id: string;
  code: string;
  price: number;
  cost: number;
  stock: number;
  minStock: number;
  valueIds: string[];
}

export interface ProductInput {
  type: Product['type'];
  name: string;
  description: string;
  categoryId: string;
  supplierId: string;
  active: boolean;
  variants: VariantInput[];
  /** Solo en un kit. */
  components: { variantId: string; quantity: number }[];
  /** Foto nueva; null la quita; sin definir, queda la que tenga. */
  photo?: File | null;
}

const same = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x));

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
        ...this.productBody(input),
        type: input.type,
        variants: input.variants.map((v) => this.variantBody(v)),
        ...(input.type === 'bundle' && { components: input.components }),
      });
      if (this.tracksStock(input)) {
        // La API no promete el orden: cada una se busca por su código.
        const idOf = new Map(created.variants.map((v) => [v.sku, v.id]));
        try {
          await this.receive(input.variants.map((v) => ({ ...v, id: idOf.get(v.code.toUpperCase())! })));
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

  /**
   * Crea varios productos de un solo código: todos o ninguno. Si ya se crearon y algo falla después
   * (existencias o fotos) no lanza error: devuelve qué quedó pendiente, para no crearlos dos veces.
   */
  async addProducts(inputs: ProductInput[]): Promise<string[]> {
    const { items } = await this.api.post<{ items: ApiProduct[] }>('/products/batch', {
      products: inputs.map((input) => ({
        ...this.productBody(input),
        type: input.type,
        variants: input.variants.map((v) => this.variantBody(v)),
      })),
    });
    const pending: string[] = [];
    const bySku = new Map(items.flatMap((p) => p.variants.map((v) => [v.sku, { productId: p.id, variantId: v.id }])));
    const created = (code: string) => bySku.get(code.toUpperCase())!;
    try {
      await this.receive(
        inputs.flatMap((p) => p.variants).map((v) => ({ ...v, id: created(v.code).variantId })),
        inputs[0].supplierId,
      );
    } catch (error) {
      pending.push(`No se registraron las existencias (${apiErrorMessage(error, 'error de conexión')}). Agrégalas editando cada producto.`);
    }
    for (const { name, photo, variants } of inputs) {
      if (!photo) continue;
      try {
        await this.api.uploadPhoto(`/products/${created(variants[0].code).productId}/photos`, photo);
      } catch (error) {
        pending.push(`No se subió la foto de «${name}» (${apiErrorMessage(error, 'error de conexión')}).`);
      }
    }
    return pending;
  }

  /** Envía solo lo que cambió: precio y existencias tienen permisos e historial propios. */
  async updateProduct(current: Product, input: ProductInput): Promise<void> {
    const url = `/products/${current.id}`;
    try {
      await this.api.patch(url, {
        ...this.productBody(input),
        ...(input.type !== current.type && { type: input.type }),
      });
      if (input.type === 'bundle' && this.piecesChanged(current, input))
        await this.api.put(`${url}/components`, { components: input.components });

      const kept = new Set(input.variants.map((v) => v.id));
      for (const v of current.variants) if (!kept.has(v.id)) await this.api.delete(`/variants/${v.id}`);
      const received: VariantInput[] = [];
      const counted: VariantInput[] = [];
      for (const v of input.variants) {
        const before = current.variants.find((c) => c.id === v.id);
        if (!before) {
          const created = await this.api.post<ApiVariant>(`${url}/variants`, this.variantBody(v));
          received.push({ ...v, id: created.id });
          continue;
        }
        const changes = this.variantChanges(before, v);
        if (Object.keys(changes).length) await this.api.patch(`/variants/${v.id}`, changes);
        // Estando en cero, lo que entra es mercancía con costo; si ya había, es un conteo.
        if (v.stock !== before.stock) (before.stock === 0 ? received : counted).push(v);
      }
      if (this.tracksStock(input)) {
        await this.receive(received);
        if (counted.length)
          await this.api.post('/inventory/counts', {
            reason: 'Corrección desde la ficha del producto',
            items: counted.map((v) => ({ variantId: v.id, counted: v.stock })),
          });
      }
      await this.savePhoto(current.id!, input.photo);
    } finally {
      await this.load();
    }
  }

  /** Lo oculta de la venta sin borrarlo: el historial lo conserva y se puede reactivar. */
  async deactivateProduct(id: string): Promise<void> {
    await this.api.patch(`/products/${id}`, { isActive: false });
    await this.load();
  }

  private tracksStock = (input: ProductInput) => input.type === 'simple' || input.type === 'variant';

  private productBody = (input: ProductInput) => ({
    name: input.name,
    description: input.description || null,
    categoryId: input.categoryId,
    supplierId: input.supplierId || null,
    isActive: input.active,
  });

  private variantBody = (v: VariantInput) => ({
    sku: v.code,
    price: v.price,
    minStock: v.minStock,
    attributeValueIds: v.valueIds,
  });

  private variantChanges(before: ProductVariant, v: VariantInput): Record<string, unknown> {
    return {
      ...(v.code.toUpperCase() !== before.code && { sku: v.code }),
      ...(v.price !== before.price && { price: v.price }),
      ...(v.minStock !== before.minStock && { minStock: v.minStock }),
      ...(!same(v.valueIds, before.valueIds) && { attributeValueIds: v.valueIds }),
    };
  }

  private piecesChanged(current: Product, input: ProductInput): boolean {
    const key = (c: { variantId: string; quantity: number }) => `${c.variantId}:${c.quantity}`;
    return !same(input.components.map(key), current.variants[0].components.map(key));
  }

  private async receive(variants: VariantInput[], supplierId = '') {
    const items = variants
      .filter((v) => v.stock > 0)
      .map((v) => ({ variantId: v.id, quantity: v.stock, unitCost: v.cost }));
    if (items.length)
      await this.api.post('/inventory/receipts', {
        note: 'Registrado al crear o editar productos',
        ...(supplierId && { supplierId }),
        items,
      });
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
}
