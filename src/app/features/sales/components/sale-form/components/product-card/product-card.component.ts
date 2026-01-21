import { Component, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Product } from '@core/models';
import { ButtonComponent } from '@shared/components/button/button.component';
import { LucideAngularModule, Package, Plus, Minus } from 'lucide-angular';

@Component({
  selector: 'app-product-card',
  standalone: true,
  imports: [
    CommonModule,
    ButtonComponent,
    LucideAngularModule
  ],
  templateUrl: './product-card.component.html',
  styleUrls: ['./product-card.component.scss']
})
export class ProductCardComponent {
  product = input.required<Product>();
  addProduct = output<{ product: Product; quantity: number }>();

  // Icons
  readonly PackageIcon = Package;
  readonly PlusIcon = Plus;
  readonly MinusIcon = Minus;

  // State
  quantity = signal(1);

  incrementQuantity(): void {
    const current = this.quantity();
    const max = this.product().stock;
    
    if (current < max) {
      this.quantity.set(current + 1);
    }
  }

  decrementQuantity(): void {
    const current = this.quantity();
    
    if (current > 1) {
      this.quantity.set(current - 1);
    }
  }

  onQuantityChange(value: number): void {
    const max = this.product().stock;
    
    if (value < 1) {
      this.quantity.set(1);
    } else if (value > max) {
      this.quantity.set(max);
    } else {
      this.quantity.set(value);
    }
  }

  add(): void {
    this.addProduct.emit({
      product: this.product(),
      quantity: this.quantity()
    });
    
    // Reset quantity
    this.quantity.set(1);
  }

  get isLowStock(): boolean {
    const product = this.product();
    return product.stock < (product.minStock || 10);
  }
}
