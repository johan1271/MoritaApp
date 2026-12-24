import { DatePipe } from '@angular/common';
import { Component, WritableSignal, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Plus } from 'lucide-angular';
import { SaleSummary } from '@core/models/sale';
import { ApiService, Page } from '@core/services/api.service';
import { AuthService } from '@core/services/auth.service';
import { localDate } from '@core/services/form-values';
import { PagedList } from '@core/services/paged-list';
import { ButtonComponent } from '@shared/components/button/button.component';
import { FieldComponent } from '@shared/components/field/field.component';
import { PaginationComponent } from '@shared/components/pagination/pagination.component';
import { SearchBoxComponent } from '@shared/components/search-box/search-box.component';
import { MoneyPipe } from '@shared/pipes/money.pipe';

type SalesPage = Page<SaleSummary> & { amount: string };

@Component({
  selector: 'app-sales',
  standalone: true,
  imports: [DatePipe, RouterLink, ButtonComponent, FieldComponent, PaginationComponent, SearchBoxComponent, MoneyPipe],
  templateUrl: './sales.component.html'
})
export class SalesComponent {
  readonly Plus = Plus;
  private api = inject(ApiService);
  private auth = inject(AuthService);
  private router = inject(Router);

  canSell = computed(() => this.auth.can('sales.create'));
  q = signal('');
  from = signal(localDate(-30));
  to = signal(localDate());
  status = signal('');

  list = new PagedList<SaleSummary, SalesPage>((page, pageSize) => {
    const q = this.q().trim();
    // Quien busca un número lo quiere encontrar sea de la fecha que sea.
    const dates = q ? {} : { from: this.from(), to: this.to() };
    return this.api.get<SalesPage>('/sales', { q, ...dates, status: this.status(), page, pageSize });
  });

  constructor() {
    void this.list.load();
  }

  set(target: WritableSignal<string>, event: Event) {
    target.set((event.target as HTMLInputElement | HTMLSelectElement).value);
    void this.list.load(1);
  }

  sell() {
    void this.router.navigate(['/sales/new']);
  }
}
