import { Component, input, output, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Sale } from '@core/models';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { TableActionsComponent } from '@shared/components/table-actions/table-actions.component';
import { PaginationComponent } from '@shared/components/pagination/pagination.component';
import { BadgeSelectComponent, BadgeSelectOption } from '@shared/components/badge-select/badge-select.component';
import { LucideAngularModule, ShoppingCart, X, Eye } from 'lucide-angular';

@Component({
  selector: 'app-sale-list',
  standalone: true,
  imports: [
    CommonModule,
    EmptyStateComponent,
    TableActionsComponent,
    PaginationComponent,
    LucideAngularModule,
    BadgeSelectComponent
  ],
  templateUrl: './sale-list.component.html',
  styleUrls: ['./sale-list.component.scss']
})
export class SaleListComponent {
  sales = input.required<Sale[]>();
  edit = output<Sale>();
  view = output<Sale>();
  delete = output<string>();
  cancel = output<string>();
  updatePaymentStatus = output<{ sale: Sale; newStatus: 'paid' | 'pending' | 'partial' }>();

  // Icons
  readonly ShoppingCartIcon = ShoppingCart;
  readonly XIcon = X;
  readonly EyeIcon = Eye;

  // Pagination
  currentPage = signal(1);
  itemsPerPage = signal(10);

  // Payment status options
  paymentStatusOptions = signal<BadgeSelectOption[]>([
    { value: 'paid', label: 'Pagado', variant: 'success' },
    { value: 'pending', label: 'Pendiente', variant: 'warning' },
    { value: 'partial', label: 'Parcial', variant: 'info' }
  ]);

  paginatedSales = computed(() => {
    const start = (this.currentPage() - 1) * this.itemsPerPage();
    const end = start + this.itemsPerPage();
    return this.sales().slice(start, end);
  });

  onPageChange(page: number): void {
    this.currentPage.set(page);
  }

  onEdit(sale: Sale) {
    this.edit.emit(sale);
  }

  onView(sale: Sale) {
    this.view.emit(sale);
  }

  onCancel(saleId: string) {
    this.cancel.emit(saleId);
  }

  onUpdatePaymentStatus(sale: Sale, newStatus: 'paid' | 'pending' | 'partial') {
    this.updatePaymentStatus.emit({ sale, newStatus });
  }

  onDelete(saleId: string) {
    this.delete.emit(saleId);
  }

  formatDate(date: Date): string {
    return new Date(date).toLocaleString('es-ES', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  getStatusClass(status: string): string {
    return status === 'paid' ? 'status-paid' : 'status-pending';
  }

  getPaymentMethodLabel(method: string): string {
    const labels: { [key: string]: string } = {
      'cash': 'Efectivo',
      'card': 'Tarjeta',
      'transfer': 'Transferencia',
      'credit': 'Crédito'
    };
    return labels[method] || method;
  }

  getPaymentLabel(method: string): string {
    return this.getPaymentMethodLabel(method);
  }

  getStatusLabel(status: string): string {
    const labels: { [key: string]: string } = {
      'completed': 'Completada',
      'pending': 'Pendiente',
      'cancelled': 'Cancelada'
    };
    return labels[status] || status;
  }

  getPaymentStatusLabel(status: string): string {
    const labels: { [key: string]: string } = {
      'paid': 'Pagado',
      'pending': 'Pendiente',
      'partial': 'Parcial'
    };
    return labels[status] || status;
  }
}
