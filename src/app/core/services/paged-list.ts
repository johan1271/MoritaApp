import { signal } from '@angular/core';
import { apiErrorMessage } from './api-error';
import { Page } from './api.service';

/** Lista que la API busca y pagina. Si dos búsquedas se cruzan, gana la última. */
export class PagedList<T, P extends Page<T> = Page<T>> {
  readonly items = signal<T[]>([]);
  readonly total = signal(0);
  readonly page = signal(1);
  readonly loading = signal(false);
  readonly error = signal('');
  /** Respuesta completa, para totales que vienen junto a la página. */
  readonly response = signal<P | null>(null);

  private request = 0;
  private timer?: ReturnType<typeof setTimeout>;

  constructor(
    private readonly fetch: (page: number, pageSize: number) => Promise<P>,
    readonly pageSize = 20,
  ) {}

  async load(page = this.page()): Promise<void> {
    clearTimeout(this.timer);
    const request = ++this.request;
    this.loading.set(true);
    try {
      const res = await this.fetch(page, this.pageSize);
      if (request !== this.request) return;
      // Si se borró lo último de la página, se retrocede una.
      if (!res.items.length && page > 1 && res.total > 0) {
        return await this.load(Math.ceil(res.total / this.pageSize));
      }
      this.items.set(res.items);
      this.total.set(res.total);
      this.page.set(page);
      this.response.set(res);
      this.error.set('');
    } catch (error) {
      if (request === this.request) this.error.set(apiErrorMessage(error, 'No se pudo cargar la lista'));
    } finally {
      if (request === this.request) this.loading.set(false);
    }
  }

  /** Desde la primera página, esperando a que terminen de escribir. */
  search(): void {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.load(1), 250);
  }
}
