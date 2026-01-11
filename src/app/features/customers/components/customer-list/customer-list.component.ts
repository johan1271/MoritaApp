import { Component, input, output, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Customer } from '../../../../core/models';

/**
 * Presentational Component - Customer List
 */
@Component({
  selector: 'app-customer-list',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './customer-list.component.html',
  styleUrl: './customer-list.component.scss'
})
export class CustomerListComponent {
  customers = input.required<Customer[]>();
  filterType = input<'all' | 'individual' | 'business'>('all');
  
  edit = output<Customer>();
  delete = output<string>();

  filteredCustomers = computed(() => {
    const filter = this.filterType();
    const customers = this.customers();
    
    if (filter === 'all') return customers;
    return customers.filter(c => c.type === filter);
  });

  onEdit(customer: Customer) {
    this.edit.emit(customer);
  }

  onDelete(id: string) {
    this.delete.emit(id);
  }

  formatCurrency(amount: number | undefined): string {
    return amount ? `$${amount.toFixed(2)}` : '$0.00';
  }

  formatDate(date: Date | undefined): string {
    if (!date) return '-';
    return new Date(date).toLocaleDateString();
  }
}
