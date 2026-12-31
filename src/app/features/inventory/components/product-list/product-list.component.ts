import { Component, computed, input, output, signal } from '@angular/core';
import { Ban, Copy, SquarePen } from 'lucide-angular';
import { Product } from '@core/models';
import { ImagePreviewComponent } from '@shared/components/image-preview/image-preview.component';
import { MoneyPipe } from '@shared/pipes/money.pipe';
import { UI } from '@ui';

@Component({
  selector: 'app-product-list',
  standalone: true,
  imports: [MoneyPipe, ImagePreviewComponent, UI],
  host: { class: 'stack' },
  templateUrl: './product-list.component.html',
  styles: `
    .product { display: flex; align-items: center; gap: var(--space-3); min-width: 200px; }
    b { font-weight: 600; overflow-wrap: anywhere; }
  `
})
export class ProductListComponent {
  readonly Edit = SquarePen;
  readonly Duplicate = Copy;
  readonly Deactivate = Ban;
  readonly pageSize = 10;

  products = input.required<Product[]>();
  canManage = input<boolean>(true);
  emptyText = input<string>('No hay productos.');
  edit = output<Product>();
  duplicate = output<Product>();
  delete = output<string>();

  preview = signal<Product | null>(null);
  wanted = signal(1);
  /** Al filtrar puede haber menos páginas que la que se estaba viendo. */
  page = computed(() => Math.max(1, Math.min(this.wanted(), Math.ceil(this.products().length / this.pageSize))));
  pageItems = computed(() => this.products().slice((this.page() - 1) * this.pageSize, this.page() * this.pageSize));

  getProfit(product: Product): number {
    if (!product.cost) return 0;
    return product.price - product.cost;
  }

  getProfitMargin(product: Product): number {
    if (!product.cost || product.cost === 0) return 0;
    return ((product.price - product.cost) / product.cost) * 100;
  }

  minPrice(product: Product): number {
    return Math.min(...product.variants.map((v) => v.price));
  }

  hasRange(product: Product): boolean {
    return product.variants.some((v) => v.price !== product.variants[0].price);
  }

  isLowStock(product: Product): boolean {
    return product.variants.some((v) => v.minStock > 0 && v.stock <= v.minStock);
  }
}
