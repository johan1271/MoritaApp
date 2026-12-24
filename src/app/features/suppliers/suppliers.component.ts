import { Component, inject, signal } from '@angular/core';
import { Plus } from 'lucide-angular';
import { Supplier } from '@core/models/supplier';
import { apiErrorMessage } from '@core/services/api-error';
import { ApiService, Page } from '@core/services/api.service';
import { PagedList } from '@core/services/paged-list';
import { ButtonComponent } from '@shared/components/button/button.component';
import { ConfirmationModalComponent } from '@shared/components/confirmation-modal/confirmation-modal.component';
import { PaginationComponent } from '@shared/components/pagination/pagination.component';
import { SearchBoxComponent } from '@shared/components/search-box/search-box.component';
import { SupplierFormComponent } from './supplier-form.component';

@Component({
  selector: 'app-suppliers',
  standalone: true,
  imports: [ButtonComponent, ConfirmationModalComponent, PaginationComponent, SearchBoxComponent, SupplierFormComponent],
  templateUrl: './suppliers.component.html'
})
export class SuppliersComponent {
  readonly Plus = Plus;
  private api = inject(ApiService);

  q = signal('');
  showInactive = signal(false);
  error = signal('');
  editing = signal<{ supplier: Supplier | null } | null>(null);
  toDelete = signal<Supplier | null>(null);

  list = new PagedList<Supplier>((page, pageSize) =>
    this.api.get<Page<Supplier>>('/suppliers', {
      q: this.q().trim(),
      isActive: this.showInactive() ? undefined : true,
      page,
      pageSize,
    }),
  );

  constructor() {
    void this.list.load();
  }

  open(supplier: Supplier | null) {
    this.error.set('');
    this.editing.set({ supplier });
  }

  onSaved() {
    this.editing.set(null);
    void this.list.load();
  }

  async remove() {
    const supplier = this.toDelete();
    if (!supplier) return;
    this.toDelete.set(null);
    this.error.set('');
    try {
      await this.api.delete(`/suppliers/${supplier.id}`);
      await this.list.load();
    } catch (error) {
      this.error.set(apiErrorMessage(error, 'No se pudo borrar el proveedor'));
    }
  }
}
