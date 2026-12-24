import { Component, computed, inject, model, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Customer } from '@core/models/customer';
import { ApiService, Page } from '@core/services/api.service';
import { AuthService } from '@core/services/auth.service';
import { PagedList } from '@core/services/paged-list';
import { CustomerFormComponent } from '../../customers/customer-form.component';

/** Elige un cliente o lo crea sin salir de la venta. */
@Component({
  selector: 'app-customer-picker',
  standalone: true,
  imports: [FormsModule, CustomerFormComponent],
  styles: `
    .chosen { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
    ul { list-style: none; margin-top: 6px; border: 1px solid var(--border-light); border-radius: 6px; max-height: 220px; overflow-y: auto; }
    li button { width: 100%; padding: 8px 12px; border: 0; background: none; text-align: left; font-size: 0.875rem; cursor: pointer; }
    li button:hover, li button:focus-visible { background: var(--color-gray-100); }
    small { display: block; color: var(--color-gray-600); }
  `,
  template: `
    @if (customer(); as c) {
      <div class="chosen">
        <span><b>{{ c.name }}</b><small>{{ c.docType }} {{ c.docNumber }}</small></span>
        <button type="button" class="link" (click)="customer.set(null)">Cambiar</button>
      </div>
    } @else {
      <input
        class="control" type="search" name="customer" autocomplete="off"
        placeholder="Nombre, documento o teléfono" aria-label="Buscar cliente"
        [ngModel]="q()"
        (ngModelChange)="q.set($event); $event.trim() && list.search()"
        (keydown.enter)="$event.preventDefault()"
      />
      @if (list.error()) {<p class="field__error" role="alert">{{ list.error() }}</p>}
      @if (q().trim()) {
        <ul>
          @for (c of list.items(); track c.id) {
            <li><button type="button" (click)="choose(c)">{{ c.name }}<small>{{ c.docType }} {{ c.docNumber }}</small></button></li>
          } @empty {
            <li><button type="button" disabled>{{ list.loading() ? 'Buscando…' : 'Ningún cliente coincide' }}</button></li>
          }
        </ul>
      }
      @if (canCreate()) {<button type="button" class="link" (click)="creating.set(true)">+ Cliente nuevo</button>}
    }
    @if (creating()) {
      <app-customer-form (saved)="choose($event)" (closed)="creating.set(false)" />
    }
  `
})
export class CustomerPickerComponent {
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
