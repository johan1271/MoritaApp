import { Component, input, output, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Product } from '@core/models';
import { SearchBoxComponent } from '@shared/components/search-box/search-box.component';
import { ProductCardComponent } from '../product-card/product-card.component';
import { LucideAngularModule, Package } from 'lucide-angular';

@Component({
  selector: 'app-product-selector',
  standalone: true,
  imports: [
    CommonModule,
    SearchBoxComponent,
    ProductCardComponent,
    LucideAngularModule
  ],
  templateUrl: './product-selector.component.html',
  styleUrls: ['./product-selector.component.scss']
})
export class ProductSelectorComponent {
  products = input.required<Product[]>();
  productAdded = output<{ product: Product; quantity: number }>();

  // Icons
  readonly PackageIcon = Package;

  // State
  searchTerm = signal('');

  // Filtered products
  filteredProducts = computed(() => {
    const search = this.searchTerm().toLowerCase().trim();
    const prods = this.products().filter(p => p.active && p.stock > 0);

    if (!search) {
      return prods.slice(0, 12); // Show first 12 products
    }

    return prods.filter(p =>
      p.name.toLowerCase().includes(search) ||
      p.code.toLowerCase().includes(search) ||
      p.description.toLowerCase().includes(search)
    );
  });

  onSearchChange(value: string): void {
    this.searchTerm.set(value);
  }

  onProductAdded(event: { product: Product; quantity: number }): void {
    this.productAdded.emit(event);
  }
}
