import { Component, input, output, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Supplier } from '../../../../core/models';
import { ButtonComponent } from '../../../../shared/components/button/button.component';
import { PaginationComponent } from '../../../../shared/components/pagination/pagination.component';
import { LucideAngularModule, Edit, Trash2, Truck } from 'lucide-angular';

/**
 * Presentational Component - Supplier List
 */
@Component({
  selector: 'app-supplier-list',
  standalone: true,
  imports: [CommonModule, ButtonComponent, PaginationComponent, LucideAngularModule],
  templateUrl: './supplier-list.component.html',
  styleUrl: './supplier-list.component.scss'
})
export class SupplierListComponent {
  // Icons
  readonly Edit = Edit;
  readonly Trash2 = Trash2;
  readonly Truck = Truck;

  suppliers = input.required<Supplier[]>();
  
  edit = output<Supplier>();
  delete = output<string>();

  // Pagination
  currentPage = signal(1);
  itemsPerPage = signal(10);

  // Paginated suppliers
  paginatedSuppliers = computed(() => {
    const start = (this.currentPage() - 1) * this.itemsPerPage();
    const end = start + this.itemsPerPage();
    return this.suppliers().slice(start, end);
  });

  onPageChange(page: number) {
    this.currentPage.set(page);
  }

  onEdit(supplier: Supplier) {
    this.edit.emit(supplier);
  }

  onDelete(id: string) {
    this.delete.emit(id);
  }
}
