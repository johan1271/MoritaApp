import { Component, input, output, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Customer } from '@core/models';
import { SearchBoxComponent } from '@shared/components/search-box/search-box.component';
import { LucideAngularModule, User, Check } from 'lucide-angular';

@Component({
  selector: 'app-customer-selector',
  standalone: true,
  imports: [
    CommonModule,
    SearchBoxComponent,
    LucideAngularModule
  ],
  templateUrl: './customer-selector.component.html',
  styleUrls: ['./customer-selector.component.scss']
})
export class CustomerSelectorComponent {
  customers = input.required<Customer[]>();
  selectedCustomerId = input<string>('');
  customerSelected = output<Customer>();

  // Icons
  readonly UserIcon = User;
  readonly CheckIcon = Check;

  // State
  searchTerm = signal('');
  showDropdown = signal(false);

  // Computed
  selectedCustomer = computed(() => {
    const id = this.selectedCustomerId();
    return this.customers().find(c => c.id === id) || null;
  });

  filteredCustomers = computed(() => {
    const search = this.searchTerm().toLowerCase().trim();
    
    if (!search) {
      return this.customers().slice(0, 5); // Show first 5
    }

    return this.customers().filter(c =>
      c.name.toLowerCase().includes(search) ||
      c.email?.toLowerCase().includes(search) ||
      c.phone?.toLowerCase().includes(search)
    );
  });

  onSearchChange(value: string): void {
    this.searchTerm.set(value);
    this.showDropdown.set(true);
  }

  selectCustomer(customer: Customer): void {
    this.customerSelected.emit(customer);
    this.showDropdown.set(false);
    this.searchTerm.set('');
  }

  clearSelection(): void {
    this.customerSelected.emit({} as Customer); // Emit empty to clear
    this.searchTerm.set('');
  }

  toggleDropdown(): void {
    this.showDropdown.set(!this.showDropdown());
  }
}
