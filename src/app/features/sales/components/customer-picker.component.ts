import { Component, computed, inject, model, signal } from '@angular/core';
import { Plus } from 'lucide-angular';
import { Customer } from '@core/models/customer';
import { ApiService, Page } from '@core/services/api.service';
import { AuthService } from '@core/services/auth.service';
import { PagedList } from '@core/services/paged-list';
import { UI } from '@ui';
import { CustomerFormComponent } from '../../customers/customer-form.component';

/** Elige un cliente o lo crea sin salir de la venta. */
@Component({
  selector: 'app-customer-picker',
  standalone: true,
  imports: [CustomerFormComponent, UI],
  styles: `
    :host { display: flex; flex-direction: column; align-items: stretch; gap: var(--space-2); }
    .chosen { display: flex; justify-content: space-between; align-items: center; gap: var(--space-3); }
    ul { display: grid; gap: var(--space-1); max-height: 240px; list-style: none; overflow-y: auto; }
    small { display: block; color: var(--text-muted); font-size: var(--text-xs); }
  `,
  template: `
    @if (customer(); as c) {
      <div class="chosen">
        <span><b>{{ c.name }}</b><small>{{ c.docType }} {{ c.docNumber }}</small></span>
        <ui-button variant="link" label="Cambiar" (clicked)="customer.set(null)" />
      </div>
    } @else {
      <ui-search-box
        placeholder="Nombre, documento o teléfono" ariaLabel="Buscar cliente" [value]="q()"
        (searchChange)="q.set($event); $event.trim() && list.search()" (keydown.enter)="$event.preventDefault()"
      />
      @if (list.error()) {<ui-notice>{{ list.error() }}</ui-notice>}
      @if (q().trim()) {
        <ul>
          @for (c of list.items(); track c.id) {
            <li><ui-item (chosen)="choose(c)"><span>{{ c.name }}<small>{{ c.docType }} {{ c.docNumber }}</small></span></ui-item></li>
          } @empty {
            <li class="muted">{{ list.loading() ? 'Buscando…' : 'Ningún cliente coincide' }}</li>
          }
        </ul>
      }
      @if (canCreate()) {<div><ui-button variant="link" label="Cliente nuevo" [icon]="Plus" (clicked)="creating.set(true)" /></div>}
    }
    @if (creating()) {
      <app-customer-form (saved)="choose($event)" (closed)="creating.set(false)" />
    }
  `
})
export class CustomerPickerComponent {
  readonly Plus = Plus;
  private api = inject(ApiService);
  private auth = inject(AuthService);

  customer = model<Customer | null>(null);
  canCreate = computed(() => this.auth.can('customers.manage'));
  creating = signal(false);
  q = signal('');
  list = new PagedList<Customer>(
    (page, pageSize) => this.api.get<Page<Customer>>('/customers', { q: this.q().trim(), page, pageSize }),
    8,
  );

  choose(customer: Customer) {
    this.customer.set(customer);
    this.creating.set(false);
    this.q.set('');
  }
}
