import { Component, input, output, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Product } from '../../../../core/models';
import { ButtonComponent } from '../../../../shared/components/button/button.component';
import { PaginationComponent } from '../../../../shared/components/pagination/pagination.component';
import { ImagePreviewComponent } from '../../../../shared/components/image-preview/image-preview.component';
import { LucideAngularModule, Edit, Trash2, Package } from 'lucide-angular';

@Component({
  selector: 'app-product-list',
  standalone: true,
  imports: [CommonModule, ButtonComponent, PaginationComponent, ImagePreviewComponent, LucideAngularModule],
  templateUrl: './product-list.component.html',
  styleUrls: ['./product-list.component.scss']
})
export class ProductListComponent {
  // Icons
  readonly Edit = Edit;
  readonly Trash2 = Trash2;
  readonly Package = Package;

  products = input.required<Product[]>();
  edit = output<Product>();
  delete = output<string>();

  // Image preview
  showImagePreview = signal(false);
  previewImageUrl = signal('');
  previewImageAlt = signal('');

  // Pagination
  currentPage = signal(1);
  itemsPerPage = signal(10);

  // Computed
  totalPages = computed(() => Math.ceil(this.products().length / this.itemsPerPage()));
  paginatedProducts = computed(() => {
    const start = (this.currentPage() - 1) * this.itemsPerPage();
    const end = start + this.itemsPerPage();
    return this.products().slice(start, end);
  });

  startItem = computed(() => (this.currentPage() - 1) * this.itemsPerPage() + 1);
  endItem = computed(() => Math.min(this.currentPage() * this.itemsPerPage(), this.products().length));

  // Pagination handler
  onPageChange(page: number) {
    this.currentPage.set(page);
  }

  onEdit(product: Product) {
    this.edit.emit(product);
  }

  onDelete(productId: string) {
    this.delete.emit(productId);
  }

  getProfit(product: Product): number {
    if (!product.cost) return 0;
    return product.price - product.cost;
  }

  getProfitMargin(product: Product): number {
    if (!product.cost || product.cost === 0) return 0;
    return ((product.price - product.cost) / product.cost) * 100;
  }

  isLowStock(product: Product): boolean {
    return product.minStock ? product.stock <= product.minStock : false;
  }

  getStockClass(product: Product): string {
    if (this.isLowStock(product)) return 'low-stock';
    if (product.stock === 0) return 'out-of-stock';
    return '';
  }

  onImageClick(product: Product) {
    if (product.imageUrl) {
      this.previewImageUrl.set(product.imageUrl);
      this.previewImageAlt.set(product.name);
      this.showImagePreview.set(true);
    }
  }

  onClosePreview() {
    this.showImagePreview.set(false);
    this.previewImageUrl.set('');
    this.previewImageAlt.set('');
  }
}
