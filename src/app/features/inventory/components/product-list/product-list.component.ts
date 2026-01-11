import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Product } from '../../../../core/models';

@Component({
  selector: 'app-product-list',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './product-list.component.html',
  styleUrls: ['./product-list.component.scss']
})
export class ProductListComponent {
  products = input.required<Product[]>();
  edit = output<Product>();
  delete = output<string>();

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
