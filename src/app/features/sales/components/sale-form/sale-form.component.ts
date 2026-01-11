import { Component, input, output, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Product, Customer, Sale, SaleItem } from '../../../../core/models';

interface SaleFormData {
  customerId: string;
  customerName: string;
  items: SaleItem[];
  paymentMethod: 'cash' | 'card' | 'transfer' | 'credit';
  status: 'completed' | 'pending' | 'cancelled';
  discount: number;
  notes: string;
  taxRate: number;
}

@Component({
  selector: 'app-sale-form',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './sale-form.component.html',
  styleUrls: ['./sale-form.component.scss']
})
export class SaleFormComponent implements OnInit {
  products = input.required<Product[]>();
  customers = input.required<Customer[]>();
  sale = input<Sale | null>(null);
  
  save = output<SaleFormData>();
  cancel = output<void>();

  // Form state
  formData = signal<SaleFormData>({
    customerId: '',
    customerName: '',
    items: [],
    paymentMethod: 'cash',
    status: 'completed',
    discount: 0,
    notes: '',
    taxRate: 0
  });

  // Current item being added
  selectedProductId = signal('');
  selectedProduct = signal<Product | null>(null);
  itemQuantity = signal(1);
  
  loading = signal(false);
  errorMessage = signal('');

  // Computed values
  subtotal = computed(() => {
    return this.formData().items.reduce((sum, item) => sum + item.subtotal, 0);
  });

  taxAmount = computed(() => {
    return this.subtotal() * (this.formData().taxRate / 100);
  });

  totalWithDiscount = computed(() => {
    return this.subtotal() + this.taxAmount() - this.formData().discount;
  });

  maxQuantity = computed(() => {
    const product = this.selectedProduct();
    return product ? product.stock : 0;
  });

  isFormValid = computed(() => {
    const data = this.formData();
    return data.items.length > 0 && 
           this.totalWithDiscount() > 0 &&
           data.customerId !== '';
  });

  ngOnInit() {
    const saleData = this.sale();
    if (saleData) {
      this.formData.set({
        customerId: saleData.customerId || '',
        customerName: saleData.customerName || '',
        items: [...saleData.items],
        paymentMethod: saleData.paymentMethod,
        status: saleData.status || 'completed',
        discount: saleData.discount || 0,
        notes: saleData.notes || '',
        taxRate: saleData.taxRate || 0
      });
    }
  }

  updateField(field: string, value: any) {
    this.formData.update(data => ({
      ...data,
      [field]: value
    }));
  }

  onCustomerChange(event: Event) {
    const customerId = (event.target as HTMLSelectElement).value;
    const customer = this.customers().find(c => c.id === customerId);
    
    this.formData.update(data => ({
      ...data,
      customerId,
      customerName: customer?.name || ''
    }));
  }

  onProductSelect(event: Event) {
    const productId = (event.target as HTMLSelectElement).value;
    this.selectedProductId.set(productId);
    
    const product = this.products().find(p => p.id === productId);
    this.selectedProduct.set(product || null);
    this.itemQuantity.set(1);
  }

  onCustomerSelect(event: Event) {
    const customerId = (event.target as HTMLSelectElement).value;
    const customer = this.customers().find(c => c.id === customerId);
    
    this.formData.update(data => ({
      ...data,
      customerId,
      customerName: customer?.name || ''
    }));
  }

  addItem() {
    const product = this.selectedProduct();
    const quantity = this.itemQuantity();

    if (!product) {
      this.errorMessage.set('Please select a product');
      return;
    }

    if (quantity <= 0 || quantity > product.stock) {
      this.errorMessage.set(`Invalid quantity. Available: ${product.stock}`);
      return;
    }

    // Check if product already in items
    const existingItemIndex = this.formData().items.findIndex(
      item => item.productId === product.id
    );

    if (existingItemIndex >= 0) {
      // Update existing item
      this.formData.update(data => {
        const items = [...data.items];
        const existingItem = items[existingItemIndex];
        const newQuantity = existingItem.quantity + quantity;

        if (newQuantity > product.stock) {
          this.errorMessage.set(`Total quantity exceeds stock. Available: ${product.stock}`);
          return data;
        }

        items[existingItemIndex] = {
          ...existingItem,
          quantity: newQuantity,
          subtotal: newQuantity * existingItem.unitPrice
        };

        return { ...data, items };
      });
    } else {
      // Add new item
      const newItem: SaleItem = {
        productId: product.id!,
        productName: product.name,
        quantity,
        unitPrice: product.price,
        subtotal: quantity * product.price
      };

      this.formData.update(data => ({
        ...data,
        items: [...data.items, newItem]
      }));
    }

    // Reset selection
    this.selectedProductId.set('');
    this.selectedProduct.set(null);
    this.itemQuantity.set(1);
    this.errorMessage.set('');
  }

  removeItem(index: number) {
    this.formData.update(data => ({
      ...data,
      items: data.items.filter((_, i) => i !== index)
    }));
  }

  updateItemQuantity(index: number, quantity: number) {
    const item = this.formData().items[index];
    const product = this.products().find(p => p.id === item.productId);

    if (!product) return;

    if (quantity <= 0 || quantity > product.stock) {
      this.errorMessage.set(`Invalid quantity. Available: ${product.stock}`);
      return;
    }

    this.formData.update(data => {
      const items = [...data.items];
      items[index] = {
        ...items[index],
        quantity,
        subtotal: quantity * items[index].unitPrice
      };
      return { ...data, items };
    });

    this.errorMessage.set('');
  }

  async onSubmit() {
    if (!this.isFormValid()) {
      this.errorMessage.set('Please add at least one item');
      return;
    }

    this.loading.set(true);
    this.errorMessage.set('');

    try {
      this.save.emit(this.formData());
    } catch (error: any) {
      this.errorMessage.set(error.message || 'Error creating sale');
      this.loading.set(false);
    }
  }

  onCancel() {
    this.cancel.emit();
  }
}
