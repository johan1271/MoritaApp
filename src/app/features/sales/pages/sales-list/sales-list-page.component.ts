import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { SalesService } from '@core/services/sales.service';
import { Sale } from '@core/models';
import { SaleListComponent } from '../../components/sale-list/sale-list.component';
import { ButtonComponent } from '@shared/components/button/button.component';
import { SearchBoxComponent } from '@shared/components/search-box/search-box.component';
import { SelectComponent } from '@shared/components/select/select.component';
import { StatsCardComponent } from '@shared/components/stats-card/stats-card.component';
import { ConfirmationModalComponent } from '@shared/components/confirmation-modal/confirmation-modal.component';
import { DatePickerComponent } from '@shared/components/date-picker/date-picker.component';
import { Plus, ShoppingCart, DollarSign, Clock, XCircle } from 'lucide-angular';

@Component({
  selector: 'app-sales-list-page',
  standalone: true,
  imports: [
    CommonModule,
    SaleListComponent,
    ButtonComponent,
    SearchBoxComponent,
    SelectComponent,
    StatsCardComponent,
    ConfirmationModalComponent,
    DatePickerComponent
  ],
  templateUrl: './sales-list-page.component.html',
  styleUrls: ['./sales-list-page.component.scss']
})
export class SalesListPageComponent {
  private salesService = inject(SalesService);
  private router = inject(Router);

  // Icons
  readonly PlusIcon = Plus;
  readonly ShoppingCartIcon = ShoppingCart;
  readonly DollarSignIcon = DollarSign;
  readonly ClockIcon = Clock;
  readonly XCircleIcon = XCircle;

  // State
  sales = this.salesService.sales$;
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
  startDate = signal<string>('');
  endDate = signal<string>('');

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

    // Filter by date range
    const start = this.startDate();
    const end = this.endDate();
    
    if (start) {
      const startTime = new Date(start + 'T00:00:00').getTime();
      filtered = filtered.filter(s => new Date(s.date).getTime() >= startTime);
    }
    
    if (end) {
      const endTime = new Date(end + 'T23:59:59').getTime();
      filtered = filtered.filter(s => new Date(s.date).getTime() <= endTime);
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

  onNewSale() {
    this.router.navigate(['/sales/new']);
  }

  onSearchChange(value: string): void {
    this.searchTerm.set(value);
  }

  onViewSale(sale: Sale) {
    this.router.navigate(['/sales', sale.id]);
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

  async onUpdatePaymentStatus(event: { sale: Sale; newStatus: 'paid' | 'pending' | 'partial' }) {
    const { sale, newStatus } = event;
    
    if (sale.paymentStatus === newStatus) return;

    this.loading.set(true);
    this.errorMessage.set('');
    
    try {
      await this.salesService.updatePaymentStatus(sale.id!, newStatus);
    } catch (error: any) {
      this.errorMessage.set(error.message || 'Error al actualizar el estado de pago');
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
    this.startDate.set('');
    this.endDate.set('');
  }

  onStartDateChange(date: string) {
    this.startDate.set(date);
  }

  onEndDateChange(date: string) {
    this.endDate.set(date);
  }
}
