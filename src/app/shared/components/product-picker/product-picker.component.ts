import { Component, computed, inject, input, output, signal } from '@angular/core';
import { Sellable } from '@core/models/sale';
import { apiErrorMessage } from '@core/services/api-error';
import { SellablesService } from '@core/services/sellables.service';
import { MoneyPipe } from '@shared/pipes/money.pipe';
import { UI } from '@ui';

const MAX_RESULTS = 24;

/** Busca por nombre o código. Enter agrega el código leído o el único resultado. */
@Component({
  selector: 'app-product-picker',
  standalone: true,
  imports: [MoneyPipe, UI],
  host: { class: 'stack' },
  styles: `
    .results { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(210px, 100%), 1fr)); gap: var(--space-2); max-height: 340px; padding: 2px; overflow-y: auto; }
    .name { min-width: 0; overflow-wrap: anywhere; }
    small { display: block; color: var(--text-soft); font-size: var(--text-xs); }
  `,
  template: `
    <ui-search-box
      placeholder="Escanea el código o escribe el nombre" ariaLabel="Buscar producto" [value]="query()"
      (searchChange)="query.set($event); error.set('')" (keydown.enter)="enter($event)"
    />
    @if (error()) {<ui-notice>{{ error() }}</ui-notice>}
    @if (results().length) {
      <div class="results">
        @for (p of results(); track p.variantId) {
          <ui-item [disabled]="!forKit() && p.stock !== null && p.stock <= 0" (chosen)="pick({ item: p, quantity: 1 })">
            <ui-thumbnail [src]="p.imageUrl" />
            <span class="name">
              {{ p.name }}
              <small>{{ p.sku }}</small>
              <small><b>{{ p.price | money }}</b> · {{ p.stock === null ? 'Servicio' : p.stock > 0 ? 'Hay ' + p.stock : 'Agotado' }}</small>
            </span>
          </ui-item>
        }
      </div>
    } @else {
      <ui-empty [text]="query() ? 'Ningún producto coincide.' : 'No hay productos activos.'" />
    }
  `
})
export class ProductPickerComponent {
  private sellables = inject(SellablesService);
  /** Para armar un kit: solo lo que lleva inventario, aunque hoy esté agotado. */
  forKit = input<boolean>(false);
  picked = output<{ item: Sellable; quantity: number }>();

  query = signal('');
  error = signal('');
  results = computed(() => {
    const words = this.query().toLowerCase().split(/\s+/).filter(Boolean);
    return this.sellables
      .items()
      .filter((p) => !this.forKit() || p.type === 'simple' || p.type === 'variant')
      .filter((p) => words.every((w) => `${p.name} ${p.sku}`.toLowerCase().includes(w)))
      .slice(0, MAX_RESULTS);
  });

  pick(hit: { item: Sellable; quantity: number }) {
    this.picked.emit(hit);
    this.query.set('');
  }

  async enter(event: Event) {
    event.preventDefault();
    const code = this.query().trim();
    if (!code) return;
    try {
      const only = this.results();
      const hit =
        only.length === 1 ? { item: only[0], quantity: 1 } : await this.sellables.scan(code);
      if (!hit || (this.forKit() && hit.item.type !== 'simple' && hit.item.type !== 'variant'))
        return this.error.set('Ese producto no está disponible');
      this.pick(hit);
    } catch (error) {
      this.error.set(apiErrorMessage(error, 'No se pudo buscar ese código'));
    }
  }
}
