import { Component, input, output, signal, computed, OnInit, inject, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, NonNullableFormBuilder } from '@angular/forms';
import { Product, Customer, Sale, SaleItem } from '@core/models';
import { ButtonComponent } from '@shared/components/button/button.component';
import { SelectComponent } from '@shared/components/select/select.component';
import { ProductSelectorComponent } from './components/product-selector/product-selector.component';
import { CustomerSelectorComponent } from './components/customer-selector/customer-selector.component';
import { SaleItemsTableComponent } from '../sale-items-table/sale-items-table.component';
import { SaleSummaryComponent } from '../sale-summary/sale-summary.component';
import { LucideAngularModule, Save, X } from 'lucide-angular';
import { SaleFormGroup } from './models/sale-form';
import { InputNumberComponent } from '@app/shared/components/input-number/input-number.component';

interface SaleFormData {
  customerId: string;
  customerName: string;
  items: SaleItem[];
  paymentMethod: 'cash' | 'card' | 'transfer' | 'credit';
  paymentStatus: 'paid' | 'pending' | 'partial';
  status: 'completed' | 'pending' | 'cancelled';
  discount: number;
  notes: string;
  taxRate: number;
}

@Component({
  selector: 'app-sale-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    ButtonComponent,
    SelectComponent,
    InputNumberComponent,
    ProductSelectorComponent,
    CustomerSelectorComponent,
    SaleItemsTableComponent,
    SaleSummaryComponent,
    LucideAngularModule
  ],
  templateUrl: './sale-form.component.html',
  styleUrls: ['./sale-form.component.scss']
})
export class SaleFormComponent implements OnInit {
  private fb = inject(NonNullableFormBuilder);

  products = input.required<Product[]>();
  customers = input.required<Customer[]>();
  sale = input<Sale | null>(null);

  save = output<SaleFormData>();
  cancel = output<void>();

  // Icons
  readonly SaveIcon = Save;
  readonly XIcon = X;

  // Form
  saleForm: FormGroup<SaleFormGroup> = this.fb.group({
    customerId: ['', Validators.required],
    paymentMethod: ['', Validators.required],
    paymentStatus: ['', Validators.required],
    status: ['', Validators.required],
    taxRate: [0, [Validators.min(0), Validators.max(100)]],
    discount: [0, [Validators.min(0)]],
    notes: ['']
  });
  private formValidSignal = signal(false);

  // Items state
  items = signal<SaleItem[]>([]);

  loading = signal(false);
  errorMessage = signal('');

  // Options for selects
  paymentMethodOptions = [
    { value: 'cash', label: 'Efectivo' },
    { value: 'card', label: 'Tarjeta' },
    { value: 'transfer', label: 'Transferencia' },
    { value: 'credit', label: 'Crédito' }
  ];

  paymentStatusOptions = [
    { value: 'paid', label: 'Pagado' },
    { value: 'pending', label: 'Pendiente' },
    { value: 'partial', label: 'Parcial' }
  ];

  statusOptions = [
    { value: 'completed', label: 'Completada' },
    { value: 'pending', label: 'Pendiente' }
  ];

  // Computed values
  subtotal = computed(() => {
    return this.items().reduce((sum, item) => sum + item.subtotal, 0);
  });

  get customerId() {return this.saleForm.controls.customerId || ''}

  get taxRate() { return this.saleForm.controls.taxRate || 0}

  get discount() {return this.saleForm.controls.discount || 0}

  get taxAmount() {return this.subtotal() * (this.taxRate.value / 100);}

  total = computed(() => {
    return this.subtotal() + this.taxAmount - this.discount.value;
  });

  isFormValid = computed(() => {
    const hasItems = this.items().length > 0;
    const formIsValid = this.formValidSignal();
    const totalIsPositive = this.total() > 0;
    return hasItems && formIsValid && totalIsPositive;
  });

  saleEffect = effect(() => {
    const saleData = this.sale();
    if (saleData) {
      this.items.set([...saleData.items]);
      this.saleForm.patchValue({
        customerId: saleData.customerId || '',
        paymentMethod: saleData.paymentMethod,
        paymentStatus: saleData.paymentStatus,
        status: saleData.status || 'completed',
        discount: saleData.discount || 0,
        notes: saleData.notes || '',
        taxRate: saleData.taxRate || 0
      });
    };
  })

  ngOnInit() {
    this.initForm();
  }

  private initForm(): void {
    // Hacer el formulario reactivo con signals
    this.formValidSignal.set(this.saleForm.valid);

    this.saleForm.statusChanges.subscribe(() => {
      this.formValidSignal.set(this.saleForm.valid);
    });
  }

  onProductAdded(event: { product: Product; quantity: number }): void {
    const { product, quantity } = event;
    const currentItems = this.items();
    const existingItemIndex = currentItems.findIndex(
      item => item.productId === product.id
    );

    if (existingItemIndex >= 0) {
      // Update existing item
      const existingItem = currentItems[existingItemIndex];
      const newQuantity = existingItem.quantity + quantity;

      const updatedItems = [...currentItems];
      updatedItems[existingItemIndex] = {
        ...existingItem,
        quantity: newQuantity,
        subtotal: newQuantity * existingItem.unitPrice
      };
      this.items.set(updatedItems);
    } else {
      // Add new item
      const newItem: SaleItem = {
        productId: product.id!,
        productName: product.name,
        quantity,
        unitPrice: product.price,
        subtotal: quantity * product.price
      };
      this.items.set([...currentItems, newItem]);
    }

    this.errorMessage.set('');
  }

  onCustomerSelected(customer: Customer): void {
    if (customer.id) {
      this.saleForm.patchValue({ customerId: customer.id });
    } else {
      this.saleForm.patchValue({ customerId: '' });
    }
  }

  removeItem(index: number): void {
    const currentItems = this.items();
    this.items.set(currentItems.filter((_, i) => i !== index));
  }

  onQuantityChanged(event: { index: number; quantity: number }): void {
    this.updateItemQuantity(event.index, event.quantity);
  }

  onItemRemoved(index: number): void {
    this.removeItem(index);
  }

  updateItemQuantity(index: number, quantity: number): void {
    const currentItems = this.items();
    const item = currentItems[index];
    const product = this.products().find(p => p.id === item.productId);

    if (!product) return;

    if (quantity <= 0 || quantity > product.stock) {
      this.errorMessage.set(`Cantidad inválida. Disponible: ${product.stock}`);
      return;
    }

    const updatedItems = [...currentItems];
    updatedItems[index] = {
      ...updatedItems[index],
      quantity,
      subtotal: quantity * updatedItems[index].unitPrice
    };
    this.items.set(updatedItems);
    this.errorMessage.set('');
  }

  onSubmit(): void {
    console.log('=== FORM VALIDATION DEBUG ===');
    console.log('Items count:', this.items().length);
    console.log('Form valid:', this.saleForm?.valid);
    console.log('Form errors:', this.saleForm?.errors);
    console.log('Form value:', this.saleForm?.value);
    console.log('Total:', this.total());
    console.log('isFormValid:', this.isFormValid());

    // Check individual form controls
    Object.keys(this.saleForm.controls).forEach(key => {
      const control = this.saleForm.get(key);
      if (control?.invalid) {
        console.log(`${key} is invalid:`, control.errors);
      }
    });

    if (!this.isFormValid()) {
      this.errorMessage.set('Por favor completa todos los campos requeridos y agrega al menos un producto');
      return;
    }

    this.loading.set(true);
    this.errorMessage.set('');

    try {
      const formValue = this.saleForm.value;
      const customer = this.customers().find(c => c.id === formValue.customerId);

      const saleData: SaleFormData = {
        customerId: formValue.customerId,
        customerName: customer?.name || '',
        items: this.items(),
        paymentMethod: formValue.paymentMethod ,
        paymentStatus: formValue.paymentStatus,
        status: formValue.status,
        discount: formValue.discount,
        notes: formValue.notes,
        taxRate: formValue.taxRate
      } as SaleFormData;

      this.save.emit(saleData);
    } catch (error: any) {
      this.errorMessage.set(error.message || 'Error al crear la venta');
      this.loading.set(false);
    }
  }

  onCancel(): void {
    this.cancel.emit();
  }

  getErrorMessage(fieldName: string): string {
    const control = this.saleForm.get(fieldName);
    if (!control) return '';

    if (control.hasError('required')) {
      return 'Este campo es requerido';
    }
    if (control.hasError('min')) {
      return `El valor mínimo es ${control.errors?.['min'].min}`;
    }
    if (control.hasError('max')) {
      return `El valor máximo es ${control.errors?.['max'].max}`;
    }
    return '';
  }
}
