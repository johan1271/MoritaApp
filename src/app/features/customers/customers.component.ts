import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Plus } from 'lucide-angular';
import { Customer, DueInstallment } from '@core/models/customer';
import { ApiService, Page } from '@core/services/api.service';
import { AuthService } from '@core/services/auth.service';
import { localDate } from '@core/services/form-values';
import { PagedList } from '@core/services/paged-list';
import { ButtonComponent } from '@shared/components/button/button.component';
import { FieldComponent } from '@shared/components/field/field.component';
import { PaginationComponent } from '@shared/components/pagination/pagination.component';
import { SearchBoxComponent } from '@shared/components/search-box/search-box.component';
import { MoneyPipe } from '@shared/pipes/money.pipe';
import { CustomerFormComponent } from './customer-form.component';

type DuePage = Page<DueInstallment> & { amount: string };

@Component({
  selector: 'app-customers',
  standalone: true,
  imports: [DatePipe, RouterLink, ButtonComponent, FieldComponent, PaginationComponent, SearchBoxComponent, MoneyPipe, CustomerFormComponent],
  templateUrl: './customers.component.html'
})
export class CustomersComponent {
  readonly Plus = Plus;
  private api = inject(ApiService);
  private auth = inject(AuthService);
  private router = inject(Router);

  canManage = computed(() => this.auth.can('customers.manage'));
  tab = signal<'all' | 'due'>('all');
  creating = signal(false);

  q = signal('');
  onlyDebt = signal(false);
  list = new PagedList<Customer>((page, pageSize) =>
    this.api.get<Page<Customer>>('/customers', {
      q: this.q().trim(),
      withBalance: this.onlyDebt() || undefined,
      page,
      pageSize,
    }),
  );

  until = signal(localDate(7));
  due = new PagedList<DueInstallment, DuePage>((page, pageSize) =>
    this.api.get<DuePage>('/installments/due', { until: this.until(), page, pageSize }),
  );

  constructor() {
    void this.list.load();
  }

  show(tab: 'all' | 'due') {
    this.tab.set(tab);
    void (tab === 'due' ? this.due : this.list).load(1);
  }

  onCreated(customer: Customer) {
    void this.router.navigate(['/customers', customer.id]);
  }
}
