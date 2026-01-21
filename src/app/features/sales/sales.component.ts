import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SalesService } from '@core/services/sales.service';
import { CustomerService } from '@core/services/customer.service';
import { InventoryService } from '@core/services/inventory.service';
import { Product, Sale, Customer, SaleItem } from '@core/models';
import { SaleFormComponent } from './components/sale-form/sale-form.component';
import { SaleListComponent } from './components/sale-list/sale-list.component';
import { ButtonComponent } from '@shared/components/button/button.component';
import { SearchBoxComponent } from '@shared/components/search-box/search-box.component';
import { SelectComponent } from '@shared/components/select/select.component';
import { StatsCardComponent } from '@shared/components/stats-card/stats-card.component';
import { ConfirmationModalComponent } from '@shared/components/confirmation-modal/confirmation-modal.component';
import { Plus, ShoppingCart, DollarSign, Clock, XCircle } from 'lucide-angular';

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
  selector: 'app-sales',
  standalone: true,
  imports: [
    CommonModule,
    SaleFormComponent,
    SaleListComponent,
    ButtonComponent,
    SearchBoxComponent,
    SelectComponent,
    StatsCardComponent,
    ConfirmationModalComponent
  ],
  templateUrl: './sales.component.html',
  styleUrls: ['./sales.component.scss']
})
export class SalesComponent implements OnInit {
  private salesService = inject(SalesService);
  private customerService = inject(CustomerService);
  private inventoryService = inject(InventoryService);

  // Icons
  readonly PlusIcon = Plus;
  readonly ShoppingCartIcon = ShoppingCart;
  readonly DollarSignIcon = DollarSign;
  readonly ClockIcon = Clock;
  readonly XCircleIcon = XCircle;

  // State
  sales = signal<Sale[]>([]);
  products = this.inventoryService.products$;
  customers = signal<Customer[]>([]);
  
  showForm = signal(false);
  selectedSale = signal<Sale | null>(null);
  errorMessage = signal('');
  loading = signal(false);
  
  // Modals
  showDeleteModal = signal(false);
  showCancelModal = signal(false);
  saleToDelete = signal<string | null>(null);
  saleToCancel = signal<string | null>(null);
  
  // Search
  searchTerm = signal('');

  // Filters
  selectedStatusFilter = signal<string>('all');
  selectedPaymentFilter = signal<string>('all');

  // Filter options
  statusOptions = computed(() => [
    { value: 'all', label: 'Todos' },
    { value: 'completed', label: 'Completadas' },
    { value: 'pending', label: 'Pendientes' },
    { value: 'cancelled', label: 'Canceladas' }
  ]);

  paymentOptions = computed(() => [
    { value: 'all', label: 'Todos' },
    { value: 'cash', label: 'Efectivo' },
    { value: 'card', label: 'Tarjeta' },
    { value: 'transfer', label: 'Transferencia' },
    { value: 'credit', label: 'Crédito' }
  ]);

  // Computed values
  filteredSales = computed(() => {
    let filtered = this.sales();

    // Filter by search term
    const search = this.searchTerm().toLowerCase().trim();
    if (search) {
      filtered = filtered.filter(s => 
        s.saleNumber.toLowerCase().includes(search) ||
        s.customerName?.toLowerCase().includes(search) ||
        s.notes?.toLowerCase().includes(search)
      );
    }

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

  onSearchChange(value: string): void {
    this.searchTerm.set(value);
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
        // Could implement cancelSale + createSale flow
        this.errorMessage.set('No se puede editar una venta existente. Por favor, cancélela y cree una nueva.');
        this.loading.set(false);
        return;
      } else {
        // Create new sale
        await this.salesService.createSale(saleData as any);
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

  onDeleteSale(id: string) {
    this.saleToDelete.set(id);
    this.showDeleteModal.set(true);
  }

  async onConfirmDelete() {
    const saleId = this.saleToDelete();
    if (!saleId) return;

    this.loading.set(true);
    this.errorMessage.set('');
    
    try {
      await this.salesService.deleteSale(saleId);
      this.showDeleteModal.set(false);
      this.saleToDelete.set(null);
      this.loadData();
    } catch (error: any) {
      this.errorMessage.set(error.message || 'Error al eliminar la venta');
    } finally {
      this.loading.set(false);
    }
  }

  onCancelDelete() {
    this.showDeleteModal.set(false);
    this.saleToDelete.set(null);
  }

  onCancelSale(id: string) {
    this.saleToCancel.set(id);
    this.showCancelModal.set(true);
  }

  async onConfirmCancel() {
    const saleId = this.saleToCancel();
    if (!saleId) return;

    this.loading.set(true);
    this.errorMessage.set('');
    
    try {
      await this.salesService.cancelSale(saleId);
      this.showCancelModal.set(false);
      this.saleToCancel.set(null);
      this.loadData();
    } catch (error: any) {
      this.errorMessage.set(error.message || 'Error al cancelar la venta');
    } finally {
      this.loading.set(false);
    }
  }

  onCancelCancelModal() {
    this.showCancelModal.set(false);
    this.saleToCancel.set(null);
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
