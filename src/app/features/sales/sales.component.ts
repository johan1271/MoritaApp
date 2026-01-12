import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SalesService } from '../../core/services/sales.service';
import { CustomerService } from '../../core/services/customer.service';
import { InventoryService } from '../../core/services/inventory.service';
import { Product, Sale, Customer, SaleItem } from '../../core/models';
import { SaleFormComponent } from './components/sale-form/sale-form.component';
import { SaleListComponent } from './components/sale-list/sale-list.component';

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
  selector: 'app-sales',
  standalone: true,
  imports: [CommonModule, SaleFormComponent, SaleListComponent],
  templateUrl: './sales.component.html',
  styleUrls: ['./sales.component.scss']
})
export class SalesComponent implements OnInit {
  private salesService = inject(SalesService);
  private customerService = inject(CustomerService);
  private inventoryService = inject(InventoryService);

  sales = signal<Sale[]>([]);
  products = signal<Product[]>([]);
  customers = signal<Customer[]>([]);
  
  showForm = signal(false);
  selectedSale = signal<Sale | null>(null);
  errorMessage = signal('');
  loading = signal(false);

  // Filters
  selectedStatusFilter = signal<string>('all');
  selectedPaymentFilter = signal<string>('all');

  // Computed values
  filteredSales = computed(() => {
    let filtered = this.sales();

    // Filter by status
    if (this.selectedStatusFilter() !== 'all') {
      filtered = filtered.filter(s => s.status === this.selectedStatusFilter());
    }

    // Filter by payment method
    if (this.selectedPaymentFilter() !== 'all') {
      filtered = filtered.filter(s => s.paymentMethod === this.selectedPaymentFilter());
    }

    return filtered.sort((a, b) => 
      new Date(b.date).getTime() - new Date(a.date).getTime()
    );
  });

  todaySalesCount = computed(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return this.sales().filter(s => {
      const saleDate = new Date(s.date);
      saleDate.setHours(0, 0, 0, 0);
      return saleDate.getTime() === today.getTime() && s.status === 'completed';
    }).length;
  });

  todaySalesTotal = computed(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return this.sales()
      .filter(s => {
        const saleDate = new Date(s.date);
        saleDate.setHours(0, 0, 0, 0);
        return saleDate.getTime() === today.getTime() && s.status === 'completed';
      })
      .reduce((sum, s) => sum + s.total, 0);
  });

  totalRevenue = computed(() => {
    return this.sales()
      .filter(s => s.status === 'completed')
      .reduce((sum, s) => sum + s.total, 0);
  });

  pendingSalesCount = computed(() => {
    return this.sales().filter(s => s.status === 'pending').length;
  });

  pendingSalesTotal = computed(() => {
    return this.sales()
      .filter(s => s.status === 'pending')
      .reduce((sum, s) => sum + s.total, 0);
  });

  ngOnInit() {
    this.loadData();
  }

  private loadData() {
    this.loading.set(true);
    
    // Load sales
    this.salesService.getSales().subscribe({
      next: (sales) => this.sales.set(sales),
      error: (error) => {
        console.error('Error loading sales:', error);
        this.errorMessage.set('Error al cargar ventas');
      }
    });

    // Load products
    this.inventoryService.getProducts().subscribe({
      next: (products) => this.products.set(products.filter(p => p.active && p.stock > 0)),
      error: (error) => console.error('Error loading products:', error)
    });

    // Load customers
    this.customerService.getCustomers().subscribe({
      next: (customers) => this.customers.set(customers.filter(c => c.active)),
      error: (error) => console.error('Error loading customers:', error),
      complete: () => this.loading.set(false)
    });
  }

  onNewSale() {
    this.selectedSale.set(null);
    this.showForm.set(true);
    this.errorMessage.set('');
  }

  onViewSale(sale: Sale) {
    this.selectedSale.set(sale);
    this.showForm.set(true);
    this.errorMessage.set('');
  }

  async onSaveSale(formData: SaleFormData) {
    this.loading.set(true);
    this.errorMessage.set('');

    try {
      const subtotal = formData.items.reduce((sum, item) => sum + item.subtotal, 0);
      const taxAmount = subtotal * (formData.taxRate / 100);
      const total = subtotal + taxAmount - formData.discount;

      const saleData: Partial<Sale> = {
        customerId: formData.customerId,
        customerName: formData.customerName,
        items: formData.items,
        subtotal,
        taxRate: formData.taxRate,
        tax: taxAmount,
        discount: formData.discount,
        total,
        paymentMethod: formData.paymentMethod,
        status: formData.status,
        notes: formData.notes,
        date: new Date()
      };

      if (this.selectedSale()) {
        // Update existing sale
      //   await this.salesService.updateSale(this.selectedSale()!.id!, saleData);
      // } else {
      //   // Create new sale
      //   await this.salesService.createSale(saleData);
      }

      this.showForm.set(false);
      this.selectedSale.set(null);
      this.loadData();
    } catch (error: any) {
      this.errorMessage.set(error.message || 'Error al guardar la venta');
    } finally {
      this.loading.set(false);
    }
  }

  onCancelForm() {
    this.showForm.set(false);
    this.selectedSale.set(null);
    this.errorMessage.set('');
  }

  async onDeleteSale(id: string) {
    if (!confirm('¿Estás seguro de que deseas eliminar esta venta?')) {
      return;
    }

    this.loading.set(true);
    try {
      await this.salesService.deleteSale(id);
      this.loadData();
    } catch (error: any) {
      this.errorMessage.set(error.message || 'Error al eliminar la venta');
    } finally {
      this.loading.set(false);
    }
  }

  onFilterByStatus(status: string) {
    this.selectedStatusFilter.set(status);
  }

  onFilterByPayment(payment: string) {
    this.selectedPaymentFilter.set(payment);
  }

  onClearFilters() {
    this.selectedStatusFilter.set('all');
    this.selectedPaymentFilter.set('all');
  }
}
