import { Component, input, output, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Customer } from '@core/models';
import { PaginationComponent } from '@shared/components/pagination/pagination.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { TableActionsComponent } from '@shared/components/table-actions/table-actions.component';
import { StatusBadgeComponent } from '@shared/components/status-badge/status-badge.component';
import { LucideAngularModule, User } from 'lucide-angular';

/**
 * Presentational Component - Customer List
 */
@Component({
  selector: 'app-customer-list',
  standalone: true,
  imports: [CommonModule, PaginationComponent, EmptyStateComponent, TableActionsComponent, StatusBadgeComponent, LucideAngularModule],
  templateUrl: './customer-list.component.html',
  styleUrl: './customer-list.component.scss'
})
export class CustomerListComponent {
  // Icons
  readonly User = User;

  customers = input.required<Customer[]>();
  filterType = input<'all' | 'individual' | 'business'>('all');
  
  edit = output<Customer>();
  delete = output<string>();

  // Pagination
  currentPage = signal(1);
  itemsPerPage = signal(10);

  filteredCustomers = computed(() => {
    const filter = this.filterType();
    const customers = this.customers();
    
    if (filter === 'all') return customers;
    return customers.filter(c => c.type === filter);
  });

  // Paginated customers
  paginatedCustomers = computed(() => {
    const start = (this.currentPage() - 1) * this.itemsPerPage();
    const end = start + this.itemsPerPage();
    return this.filteredCustomers().slice(start, end);
  });

  onPageChange(page: number) {
    this.currentPage.set(page);
  }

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
