import { Component, OnDestroy, computed, effect, inject, signal, untracked } from '@angular/core';
import { Router } from '@angular/router';
import { Camera, Images, Trash2 } from 'lucide-angular';
import { Supplier } from '@core/models/supplier';
import { apiErrorMessage } from '@core/services/api-error';
import { ApiService } from '@core/services/api.service';
import { CategoryService } from '@core/services/category.service';
import { InventoryService } from '@core/services/inventory.service';
import { ProductSuggestionsService, codePrefix } from '@core/services/product-suggestions.service';
import { MoneyPipe } from '@shared/pipes/money.pipe';
import { UI } from '@ui';
import { BulkRow, Column, FilledRow, MAX_ROWS, fillRows, isBlank, parsePaste, rowProblems } from './bulk-rows';

/** Varios productos simples de una vez: una fila por producto. */
@Component({
  selector: 'app-bulk-products',
  standalone: true,
  imports: [MoneyPipe, UI],
  templateUrl: './bulk-products.component.html',
  styles: `
    .photo { display: flex; align-items: center; gap: var(--space-1); }
    .name { min-width: 220px; }
    .code { min-width: 130px; }
    .category { min-width: 170px; }
    .row p { flex: 1 1 280px; }
  `
})
export class BulkProductsComponent implements OnDestroy {
  readonly Photos = Images;
  readonly Photo = Camera;
  readonly Remove = Trash2;

  private api = inject(ApiService);
  private inventory = inject(InventoryService);
  private categoryService = inject(CategoryService);
  private suggestions = inject(ProductSuggestionsService);
  private router = inject(Router);

  private lastId = 0;
  suppliers = signal<Supplier[]>([]);
  categoryId = signal('');
  supplierId = signal('');
  minStock = signal<number | null>(0);
  rows = signal<BulkRow[]>([this.blankRow()]);
  /** Número que sigue por prefijo; null mientras se consulta o si falló. */
  private next = signal<Record<string, number | null>>({});

  tried = signal(false);
  saving = signal(false);
  error = signal('');
  photoError = signal('');
  pending = signal<string[]>([]);
  leaving = signal<((leave: boolean) => void) | null>(null);

  categories = computed(() => this.categoryService.categories$().filter((c) => c.active));
  categoryOptions = computed(() => [
    { value: '', label: 'Elegir' },
    ...this.categories().map((c) => ({ value: c.id!, label: c.name })),
  ]);
  supplierOptions = computed(() => [
    { value: '', label: 'Sin proveedor' },
    ...this.suppliers().filter((s) => s.isActive).map((s) => ({ value: s.id, label: s.name })),
  ]);

  private category = (id: string) => this.categories().find((c) => c.id === id);
  private prefixOf = (id: string) => codePrefix(this.category(id));
  view = computed(() =>
    fillRows(this.rows(), this.prefixOf, this.next(), (cost, id) => this.suggestions.price(cost, this.category(id))),
  );
  filled = computed(() => this.view().filter((r) => !r.blank));
  problems = computed(() => rowProblems(this.view()));
  units = computed(() => this.filled().reduce((sum, r) => sum + (r.stock ?? 0), 0));
  totalCost = computed(() => this.filled().reduce((sum, r) => sum + (r.stock ?? 0) * (r.cost ?? 0), 0));
  costWithoutStock = computed(() => this.filled().some((r) => r.cost && !r.stock));
  hasMarkup = computed(() => this.suggestions.markup(this.category(this.categoryId())) !== null);
  saveLabel = computed(() => {
    const count = this.filled().length;
    return count === 1 ? 'Crear 1 producto' : count ? `Crear ${count} productos` : 'Crear productos';
  });

  constructor() {
    void this.load();
    effect(() => {
      const prefixes = new Set(this.rows().map((r) => this.prefixOf(r.categoryId)).filter(Boolean));
      untracked(() => {
        for (const prefix of prefixes) if (!(prefix in this.next())) void this.loadNext(prefix);
      });
    });
  }

  private async load() {
    try {
      const [suppliers] = await Promise.all([
        this.api.all<Supplier>('/suppliers'),
        this.categoryService.load(),
        this.suggestions.load(),
      ]);
      this.suppliers.set(suppliers);
    } catch (error) {
      this.error.set(apiErrorMessage(error, 'No se pudieron cargar las categorías y los proveedores'));
    }
  }

  private async loadNext(prefix: string) {
    this.next.update((n) => ({ ...n, [prefix]: null }));
    const number = await this.suggestions.nextNumber(prefix);
    this.next.update((n) => ({ ...n, [prefix]: number }));
  }

  private blankRow(categoryId = ''): BulkRow {
    return { id: ++this.lastId, name: '', cost: null, stock: null, price: null, code: '', categoryId, photo: null, preview: '' };
  }

  /** Siempre queda una fila en blanco al final para seguir escribiendo. */
  private setRows(rows: BulkRow[]) {
    const last = rows[rows.length - 1];
    if ((!last || !isBlank(last)) && rows.length < MAX_ROWS) rows = [...rows, this.blankRow(this.categoryId())];
    this.rows.set(rows);
  }

  patch(id: number, changes: Partial<BulkRow>) {
    this.setRows(this.rows().map((r) => (r.id === id ? { ...r, ...changes } : r)));
  }

  /** Dejar el sugerido, o borrarlo, no cuenta como cambiarlo. */
  setPrice(row: FilledRow, price: number | null) {
    if (price !== row.finalPrice) this.patch(row.id, { price });
  }

  setCode(row: FilledRow, text: string) {
    const code = text.trim().toUpperCase();
    if (code !== row.finalCode) this.patch(row.id, { code });
  }

  setCategory(categoryId: string) {
    this.categoryId.set(categoryId);
    this.rows.update((rows) => rows.map((r) => ({ ...r, categoryId })));
  }

  remove(id: number) {
    const row = this.rows().find((r) => r.id === id);
    if (row?.preview) URL.revokeObjectURL(row.preview);
    this.setRows(this.rows().filter((r) => r.id !== id));
  }

  setPhoto(id: number, photo: File) {
    const before = this.rows().find((r) => r.id === id)?.preview;
    if (before) URL.revokeObjectURL(before);
    this.patch(id, { photo, preview: URL.createObjectURL(photo) });
  }

  addPhotos(photos: File[]) {
    this.place(this.rows().filter((r) => !isBlank(r)).length, photos.map((photo) => ({ photo, preview: URL.createObjectURL(photo) })), true);
  }

  paste(event: ClipboardEvent, index: number, column: Column) {
    const text = event.clipboardData?.getData('text/plain') ?? '';
    const isTable = /[\t\n]/.test(text.trim());
    // Un solo texto se pega normal; un solo número no, porque «$ 12.000» no cabe en el campo.
    if (!isTable && (column === 'name' || column === 'code')) return;
    event.preventDefault();
    this.place(index, parsePaste(text, column, this.categories()));
  }

  /** Reparte los datos desde una fila. Con `append` no toca las que ya tienen algo. */
  private place(index: number, items: Partial<BulkRow>[], append = false) {
    const rows = append ? this.rows().filter((r) => !isBlank(r)) : [...this.rows()];
    const start = append ? rows.length : index;
    const fits = items.slice(0, MAX_ROWS - start);
    fits.forEach((item, i) => (rows[start + i] = { ...(rows[start + i] ?? this.blankRow(this.categoryId())), ...item }));
    this.setRows(rows);
    this.error.set(
      fits.length < items.length ? `Caben ${MAX_ROWS} productos por vez: ${items.length - fits.length} quedaron por fuera.` : '',
    );
  }

  async save() {
    this.tried.set(true);
    if (this.problems().size || !this.filled().length || this.saving()) return;
    this.saving.set(true);
    this.error.set('');
    this.pending.set([]);
    try {
      const pending = await this.inventory.addProducts(
        this.filled().map((r) => ({
          type: 'simple',
          name: r.name.trim(),
          description: '',
          categoryId: r.categoryId,
          supplierId: this.supplierId(),
          active: true,
          components: [],
          variants: [
            { id: '', code: r.finalCode, price: r.finalPrice!, cost: r.cost ?? 0, stock: r.stock ?? 0, minStock: this.minStock() ?? 0, valueIds: [] },
          ],
          photo: r.photo,
        })),
      );
      this.clear();
      if (pending.length) this.pending.set(pending);
      else await this.router.navigate(['/inventory']);
    } catch (error) {
      this.error.set(`No se creó ningún producto. ${apiErrorMessage(error, 'Intenta de nuevo.')}`);
    } finally {
      // Otra persona pudo usar los mismos códigos: se vuelven a consultar.
      this.next.set({});
      this.rows.update((rows) => [...rows]);
      this.saving.set(false);
    }
  }

  private clear() {
    this.freePreviews();
    this.tried.set(false);
    this.rows.set([this.blankRow(this.categoryId())]);
  }

  canLeave(): boolean | Promise<boolean> {
    if (!this.filled().length) return true;
    return new Promise((resolve) => this.leaving.set(resolve));
  }

  answer(leave: boolean) {
    this.leaving()?.(leave);
    this.leaving.set(null);
  }

  private freePreviews() {
    for (const { preview } of this.rows()) if (preview) URL.revokeObjectURL(preview);
  }

  ngOnDestroy() {
    this.freePreviews();
  }
}
