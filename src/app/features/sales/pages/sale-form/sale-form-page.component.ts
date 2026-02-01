import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
import { SalesService } from '@core/services/sales.service';
import { CustomerService } from '@core/services/customer.service';
import { InventoryService } from '@core/services/inventory.service';
import { Product, Sale, Customer, SaleItem } from '@core/models';
import { SaleFormComponent } from '../../components/sale-form/sale-form.component';
import { ButtonComponent } from '@shared/components/button/button.component';
import { ArrowLeft } from 'lucide-angular';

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
  selector: 'app-sale-form-page',
  standalone: true,
  imports: [
    CommonModule,
    SaleFormComponent,
    ButtonComponent
  ],
  templateUrl: './sale-form-page.component.html',
  styleUrls: ['./sale-form-page.component.scss']
})
export class SaleFormPageComponent implements OnInit {
  private salesService = inject(SalesService);
  private customerService = inject(CustomerService);
  private inventoryService = inject(InventoryService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  // Icons
  readonly ArrowLeftIcon = ArrowLeft;

  // State
  products = this.inventoryService.products$;
  customers = signal<Customer[]>([]);
  selectedSale = signal<Sale | null>(null);
  
  loading = signal(false);
  errorMessage = signal('');
  
  // Check if it's edit mode
  isEditMode = computed(() => !!this.selectedSale());
  pageTitle = computed(() => this.isEditMode() ? 'Ver Detalle de Venta' : 'Nueva Venta');

  ngOnInit() {
    this.loadData();
    
    // Check if we're editing an existing sale
    const saleId = this.route.snapshot.paramMap.get('id');
    if (saleId) {
      this.loadSale(saleId);
    }
  }

  private loadData() {
    this.loading.set(true);
    
    // Load customers
    this.customerService.getCustomers().subscribe({
      next: (customers) => this.customers.set(customers.filter(c => c.active)),
      error: (error) => {
        console.error('Error loading customers:', error);
        this.errorMessage.set('Error al cargar clientes');
      },
      complete: () => this.loading.set(false)
    });
  }

  private loadSale(saleId: string) {
    this.loading.set(true);
    
    this.salesService.getSales().subscribe({
      next: (sales) => {
        const sale = sales.find(s => s.id === saleId);
        if (sale) {
          this.selectedSale.set(sale);
        } else {
          this.errorMessage.set('Venta no encontrada');
          this.router.navigate(['/sales']);
        }
      },
      error: (error) => {
        console.error('Error loading sale:', error);
        this.errorMessage.set('Error al cargar la venta');
      },
      complete: () => this.loading.set(false)
    });
  }

  async onSaveSale(formData: SaleFormData) {
    this.loading.set(true);
    this.errorMessage.set('');

    try {
      const subtotal = formData.items.reduce((sum, item) => sum + item.subtotal, 0);
      const taxAmount = subtotal * (formData.taxRate / 100);
      const total = subtotal + taxAmount - formData.discount;

      const saleData: Omit<Sale, 'id' | 'saleNumber' | 'saleDate' | 'date' | 'createdAt' | 'userId' | 'userName'> = {
        customerId: formData.customerId,
        customerName: formData.customerName,
        items: formData.items,
        subtotal,
        taxRate: formData.taxRate,
        tax: taxAmount,
        discount: formData.discount,
        total,
        paymentMethod: formData.paymentMethod,
        paymentStatus: formData.status === 'completed' ? 'paid' : 'pending',
        status: formData.status,
        notes: formData.notes
      };

      if (this.selectedSale()) {
        // For now, we don't allow editing sales
        this.errorMessage.set('No se puede editar una venta existente. Por favor, cancélela y cree una nueva.');
        this.loading.set(false);
        return;
      } else {
        // Create new sale
        await this.salesService.createSale(saleData as any);
        this.router.navigate(['/sales']);
      }
    } catch (error: any) {
      this.errorMessage.set(error.message || 'Error al guardar la venta');
    } finally {
      this.loading.set(false);
    }
  }

  onCancel() {
    this.router.navigate(['/sales']);
  }

  onGoBack() {
    this.router.navigate(['/sales']);
  }
}
