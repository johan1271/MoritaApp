import { Component, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Sellable } from '@core/models/sale';
import { apiErrorMessage } from '@core/services/api-error';
import { SellablesService } from '@core/services/sellables.service';
import { MoneyPipe } from '@shared/pipes/money.pipe';

const MAX_RESULTS = 24;

/** Busca por nombre o código. Enter agrega el código leído o el único resultado. */
@Component({
  selector: 'app-product-picker',
  standalone: true,
  imports: [FormsModule, MoneyPipe],
  styles: `
    .results { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 8px; margin-top: 12px; max-height: 340px; overflow-y: auto; }
    .result { display: flex; gap: 10px; align-items: center; padding: 8px; border: 1px solid var(--border-light); border-radius: 8px; background: #fff; text-align: left; cursor: pointer; }
    .result:hover:not(:disabled), .result:focus-visible { border-color: var(--color-primary-dark); }
    .result:disabled { opacity: 0.55; cursor: not-allowed; }
    img, .no-photo { width: 44px; height: 44px; border-radius: 6px; object-fit: cover; flex-shrink: 0; background: var(--color-gray-100); }
    .result span { min-width: 0; font-size: 0.85rem; color: var(--color-gray-900); overflow-wrap: anywhere; }
    .result small { display: block; color: var(--color-gray-600); }
  `,
  template: `
    <input
      class="control"
      type="search"
      name="product"
      autocomplete="off"
      placeholder="Escanea el código o escribe el nombre"
      aria-label="Buscar producto"
      [ngModel]="query()"
      (ngModelChange)="query.set($event); error.set('')"
      (keydown.enter)="enter($event)"
    />
    @if (error()) {<p class="field__error" role="alert">{{ error() }}</p>}
    <div class="results">
      @for (p of results(); track p.variantId) {
        <button type="button" class="result" [disabled]="!forKit() && p.stock !== null && p.stock <= 0" (click)="pick({ item: p, quantity: 1 })">
          @if (p.imageUrl) {<img [src]="p.imageUrl" alt="" loading="lazy" />} @else {<div class="no-photo"></div>}
          <span>
            {{ p.name }}
            <small>{{ p.sku }}</small>
            <small><b>{{ p.price | money }}</b> · {{ p.stock === null ? 'Servicio' : p.stock > 0 ? 'Hay ' + p.stock : 'Agotado' }}</small>
          </span>
        </button>
      } @empty {
        <p class="muted">{{ query() ? 'Ningún producto coincide.' : 'No hay productos activos.' }}</p>
      }
    </div>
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
