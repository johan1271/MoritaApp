import { Component, signal, inject, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CustomerService } from '@core/services/customer.service';
import { Customer } from '@core/models';
import { CustomerListComponent } from './components/customer-list/customer-list.component';
import { CustomerFormComponent } from './components/customer-form/customer-form.component';
import { ButtonComponent } from '@shared/components/button/button.component';
import { SearchBoxComponent } from '@shared/components/search-box/search-box.component';
import { DatePickerComponent } from '@shared/components/date-picker/date-picker.component';
import { SelectComponent } from '@shared/components/select/select.component';
import { ConfirmationModalComponent } from '@shared/components/confirmation-modal/confirmation-modal.component';
import { Plus, Trash2 } from 'lucide-angular';

/**
 * Container Component - Manages state and business logic for customers
 */
@Component({
  selector: 'app-customers',
  standalone: true,
  imports: [
    CommonModule,
    CustomerListComponent,
    CustomerFormComponent,
    ButtonComponent,
    SearchBoxComponent,
    DatePickerComponent,
    SelectComponent,
    ConfirmationModalComponent
  ],
  templateUrl: './customers.component.html',
  styleUrl: './customers.component.scss'
})
export class CustomersComponent implements OnInit {
  private customerService = inject(CustomerService);

  // Icons
  PlusIcon = Plus;
  Trash2Icon = Trash2;

  // State signals
  customers = signal<Customer[]>([]);
  showForm = signal(false);
  loading = signal(false);
  errorMessage = signal('');
  editingCustomer = signal<Customer | null>(null);
  showDeleteModal = signal(false);
  customerToDelete = signal<string | null>(null);
  
  // Filter signals
  searchTerm = signal('');
  filterType = signal<'all' | 'individual' | 'business'>('all');
  activeFilter = signal<'all' | 'active' | 'inactive'>('all');
  dateFilter = signal<string>('');

  // Computed filtered customers
  filteredCustomers = computed(() => {
    let filtered = this.customers();

    // Search filter
    const search = this.searchTerm().toLowerCase();
    if (search) {
      filtered = filtered.filter(customer =>
        customer.name.toLowerCase().includes(search) ||
        customer.email?.toLowerCase().includes(search) ||
        customer.phone?.toLowerCase().includes(search) ||
        customer.taxId?.toLowerCase().includes(search)
      );
    }

    // Type filter
    const type = this.filterType();
    if (type !== 'all') {
      filtered = filtered.filter(customer => customer.type === type);
    }

    // Active filter
    const active = this.activeFilter();
    if (active !== 'all') {
      filtered = filtered.filter(customer =>
        active === 'active' ? customer.active : !customer.active
      );
    }

    // Date filter
    const dateStr = this.dateFilter();
    if (dateStr) {
      const filterDate = new Date(dateStr);
      filtered = filtered.filter(customer => {
        const customerDate = new Date(customer.createdAt);
        return customerDate >= filterDate;
      });
    }

    return filtered;
  });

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

  handleDelete(id: string) {
    this.customerToDelete.set(id);
    this.showDeleteModal.set(true);
  }

  async onConfirmDelete() {
    const id = this.customerToDelete();
    if (!id) return;

    try {
      this.loading.set(true);
      await this.customerService.deleteCustomer(id);
      this.showDeleteModal.set(false);
      this.customerToDelete.set(null);
    } catch (error: any) {
      this.errorMessage.set(error.message);
    } finally {
      this.loading.set(false);
    }
  }

  onCancelDelete() {
    this.showDeleteModal.set(false);
    this.customerToDelete.set(null);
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

  onSearchChange(term: string) {
    this.searchTerm.set(term);
  }

  onTypeFilterChange(type: string) {
    this.filterType.set(type as 'all' | 'individual' | 'business');
  }

  onActiveFilterChange(filter: string) {
    this.activeFilter.set(filter as 'all' | 'active' | 'inactive');
  }

  onDateFilterChange(date: string) {
    this.dateFilter.set(date);
  }

  clearFilters() {
    this.searchTerm.set('');
    this.filterType.set('all');
    this.activeFilter.set('all');
    this.dateFilter.set('');
  }
}
