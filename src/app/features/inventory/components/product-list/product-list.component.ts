import { Component, input, output, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Product } from '../../../../core/models';
import { ButtonComponent } from '../../../../shared/components/button/button.component';
import { LucideAngularModule, Edit, Trash2, Package, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-angular';

@Component({
  selector: 'app-product-list',
  standalone: true,
  imports: [CommonModule, ButtonComponent, LucideAngularModule],
  templateUrl: './product-list.component.html',
  styleUrls: ['./product-list.component.scss']
})
export class ProductListComponent {
  // Icons
  readonly Edit = Edit;
  readonly Trash2 = Trash2;
  readonly Package = Package;
  readonly ChevronLeft = ChevronLeft;
  readonly ChevronRight = ChevronRight;
  readonly ChevronsLeft = ChevronsLeft;
  readonly ChevronsRight = ChevronsRight;

  products = input.required<Product[]>();
  edit = output<Product>();
  delete = output<string>();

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

  // Pagination methods
  goToFirstPage() {
    this.currentPage.set(1);
  }

  goToPreviousPage() {
    if (this.currentPage() > 1) {
      this.currentPage.update(page => page - 1);
    }
  }

  goToNextPage() {
    if (this.currentPage() < this.totalPages()) {
      this.currentPage.update(page => page + 1);
    }
  }

  goToLastPage() {
    this.currentPage.set(this.totalPages());
  }

  goToPage(page: number) {
    if (page >= 1 && page <= this.totalPages()) {
      this.currentPage.set(page);
    }
  }

  getPageNumbers(): number[] {
    const total = this.totalPages();
    const current = this.currentPage();
    const pages: number[] = [];

    if (total <= 7) {
      for (let i = 1; i <= total; i++) {
        pages.push(i);
      }
    } else {
      if (current <= 4) {
        for (let i = 1; i <= 5; i++) pages.push(i);
        pages.push(-1); // ellipsis
        pages.push(total);
      } else if (current >= total - 3) {
        pages.push(1);
        pages.push(-1); // ellipsis
        for (let i = total - 4; i <= total; i++) pages.push(i);
      } else {
        pages.push(1);
        pages.push(-1); // ellipsis
        for (let i = current - 1; i <= current + 1; i++) pages.push(i);
        pages.push(-1); // ellipsis
        pages.push(total);
      }
    }

    return pages;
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
}
