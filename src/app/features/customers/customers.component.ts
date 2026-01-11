import { Component, signal, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CustomerService } from '../../core/services/customer.service';
import { Customer } from '../../core/models';
import { CustomerListComponent } from './components/customer-list/customer-list.component';
import { CustomerFormComponent } from './components/customer-form/customer-form.component';

/**
 * Container Component - Manages state and business logic for customers
 */
@Component({
  selector: 'app-customers',
  standalone: true,
  imports: [CommonModule, CustomerListComponent, CustomerFormComponent],
  templateUrl: './customers.component.html',
  styleUrl: './customers.component.scss'
})
export class CustomersComponent implements OnInit {
  private customerService = inject(CustomerService);

  // State signals
  customers = signal<Customer[]>([]);
  showForm = signal(false);
  loading = signal(false);
  errorMessage = signal('');
  editingCustomer = signal<Customer | null>(null);
  filterType = signal<'all' | 'individual' | 'business'>('all');

  ngOnInit() {
    this.loadCustomers();
  }

  loadCustomers() {
    this.customerService.getCustomers().subscribe({
      next: (customers) => this.customers.set(customers),
      error: (error) => this.errorMessage.set('Error loading customers: ' + error.message)
    });
  }

  toggleForm() {
    this.showForm.update(show => !show);
    if (!this.showForm()) {
      this.editingCustomer.set(null);
    }
  }

  handleEdit(customer: Customer) {
    this.editingCustomer.set(customer);
    this.showForm.set(true);
  }

  async handleDelete(id: string) {
    if (confirm('Are you sure you want to delete this customer?')) {
      try {
        this.loading.set(true);
        await this.customerService.deleteCustomer(id);
      } catch (error: any) {
        this.errorMessage.set(error.message);
      } finally {
        this.loading.set(false);
      }
    }
  }

  async handleSave(customerData: Partial<Customer>) {
    this.loading.set(true);
    this.errorMessage.set('');

    try {
      const editing = this.editingCustomer();
      if (editing && editing.id) {
        await this.customerService.updateCustomer(editing.id, customerData);
      } else {
        await this.customerService.addCustomer({
          ...customerData,
          active: true,
          totalPurchases: 0
        } as Omit<Customer, 'id' | 'createdAt' | 'updatedAt'>);
      }
      this.showForm.set(false);
      this.editingCustomer.set(null);
    } catch (error: any) {
      this.errorMessage.set(error.message || 'Error saving customer');
    } finally {
      this.loading.set(false);
    }
  }

  handleCancel() {
    this.showForm.set(false);
    this.editingCustomer.set(null);
  }

  handleFilterChange(type: 'all' | 'individual' | 'business') {
    this.filterType.set(type);
  }
}
