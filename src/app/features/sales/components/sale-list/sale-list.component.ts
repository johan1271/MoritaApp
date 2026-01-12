import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Sale } from '../../../../core/models';

@Component({
  selector: 'app-sale-list',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './sale-list.component.html',
  styleUrls: ['./sale-list.component.scss']
})
export class SaleListComponent {
  sales = input.required<Sale[]>();
  edit = output<Sale>();
  view = output<Sale>();
  delete = output<string>();

  onEdit(sale: Sale) {
    this.edit.emit(sale);
  }

  formatDate(date: Date): string {
    return new Date(date).toLocaleString('en-US', {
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
}
