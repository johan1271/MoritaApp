import { Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Plus } from 'lucide-angular';
import { Category, KitPiece, Product, ProductVariant } from '@core/models';
import { Attribute } from '@core/models/attribute';
import { Sellable } from '@core/models/sale';
import { Supplier } from '@core/models/supplier';
import { ProductInput } from '@core/services/inventory.service';
import { ProductSuggestionsService, codePrefix, formatCode } from '@core/services/product-suggestions.service';
import { ProductPickerComponent } from '@shared/components/product-picker/product-picker.component';
import { formatMoney } from '@shared/pipes/money.pipe';
import { UI } from '@ui';

type VariantRow = ReturnType<ProductFormComponent['newRow']>;

@Component({
  selector: 'app-product-form',
  standalone: true,
  imports: [ReactiveFormsModule, ProductPickerComponent, UI],
  templateUrl: './product-form.component.html',
  styles: `
    .code { min-width: 130px; }
    td ui-select { min-width: 110px; }
    .piece { display: grid; grid-template-columns: 1fr 100px auto; gap: var(--space-3); align-items: center; font-size: var(--text-sm); }
  `
})
export class ProductFormComponent implements OnInit {
  readonly Plus = Plus;
  private fb = inject(NonNullableFormBuilder);
  private suggestions = inject(ProductSuggestionsService);

  product = input<Product | null>(null);
  /** Para crear uno nuevo a partir de otro. */
  copyOf = input<Product | null>(null);
  categories = input.required<Category[]>();
  suppliers = input<Supplier[]>([]);
  attributes = input<Attribute[]>([]);
  saving = input<boolean>(false);
  error = input<string>('');
  save = output<ProductInput>();
  cancel = output<void>();

  type = signal<Product['type']>('simple');
  /** Atributos que distinguen las variantes de este producto. */
  axes = signal<string[]>([]);
  components = signal<KitPiece[]>([]);
  problem = signal('');
  /** Código sugerido, sin el número de variante. */
  private baseCode = '';
  /** Lo que se propuso en cada fila: si sigue igual, nadie lo ha cambiado y se puede actualizar. */
  private proposed = new WeakMap<VariantRow, { code: string; price: number | null }>();
  /** Foto nueva; null la quita; sin definir, queda la que tenga. */
  photo: File | null | undefined;

  form = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    description: [''],
    categoryId: ['', [Validators.required]],
    supplierId: [''],
    active: [true],
    variants: this.fb.array([this.newRow()]),
  });
  get variants() {
    return this.form.controls.variants;
  }

  /** Al editar, un producto simple puede pasar a tener variantes; un kit sigue siendo kit. */
  types = computed(() => {
    const all: { value: Product['type']; label: string }[] = [
      { value: 'simple', label: 'Un solo producto' },
      { value: 'variant', label: 'Con variantes (color, talla…)' },
      { value: 'bundle', label: 'Kit de varios productos' },
    ];
    const product = this.product();
    if (!product) return all;
    return product.type === 'simple' ? all.slice(0, 2) : [];
  });
  private source = computed(() => this.product() ?? this.copyOf());
  usedAttributes = computed(() => this.attributes().filter((a) => this.axes().includes(a.id)));
  /** Las activas, más la que ya tenga el producto aunque esté inactiva. */
  selectableCategories = computed(() =>
    this.categories().filter((c) => c.active || c.id === this.source()?.categoryId),
  );
  selectableSuppliers = computed(() =>
    this.suppliers().filter((s) => s.isActive || s.id === this.source()?.supplierId),
  );
  categoryOptions = computed(() => [
    { value: '', label: 'Selecciona una categoría' },
    ...this.selectableCategories().map((c) => ({ value: c.id!, label: c.name })),
  ]);
  supplierOptions = computed(() => [
    { value: '', label: 'Sin proveedor' },
    ...this.selectableSuppliers().map((s) => ({ value: s.id, label: s.name })),
  ]);
  valueOptions = (a: Attribute) => [{ value: '', label: '—' }, ...a.values.map((v) => ({ value: v.id, label: v.value }))];
  valueOf = (row: VariantRow, a: Attribute) => a.values.find((v) => row.controls.valueIds.value.includes(v.id))?.id ?? '';

  ngOnInit() {
    void this.suggestions.load().then(() => this.suggestPrices());
    this.form.controls.categoryId.valueChanges.subscribe(() => this.onCategory());
    const p = this.source();
    if (!p) return;
    const copying = !this.product();
    this.type.set(p.type);
    this.form.patchValue({
      name: p.name,
      description: p.description,
      categoryId: p.categoryId,
      supplierId: p.supplierId ?? '',
      active: p.active,
    });
    this.variants.clear();
    for (const v of p.variants) this.variants.push(this.newRow(copying ? { ...v, id: '', code: '', stock: 0 } : v));
    this.components.set(p.variants[0]?.components ?? []);
    const used = new Set(p.variants.flatMap((v) => v.valueIds));
    this.axes.set(this.attributes().filter((a) => a.values.some((v) => used.has(v.id))).map((a) => a.id));
  }

  newRow(v?: ProductVariant) {
    const row = this.fb.group({
      id: [v?.id ?? ''],
      code: [v?.code ?? '', [Validators.required, Validators.maxLength(40), Validators.pattern(/^\s*[A-Za-z0-9._-]+\s*$/)]],
      price: [v?.price ?? 0, [Validators.required, Validators.min(0.01)]],
      cost: [v?.cost ?? 0, [Validators.required, Validators.min(0)]],
      stock: [v?.stock ?? 0, [Validators.required]],
      minStock: [v?.minStock ?? 0, [Validators.required, Validators.min(0)]],
      valueIds: [v?.valueIds ?? ([] as string[])],
    });
    // Con existencias, el costo es el promedio de las entradas: no se escribe a mano.
    if (v && v.stock !== 0) row.controls.cost.disable();
    return row;
  }

  private category = () => this.categories().find((c) => c.id === this.form.controls.categoryId.value);

  private async onCategory() {
    this.suggestPrices();
    if (this.product()) return;
    const category = this.category();
    const prefix = codePrefix(category);
    const next = prefix ? await this.suggestions.nextNumber(prefix) : null;
    // Mientras respondía pudo elegir otra.
    if (category !== this.category()) return;
    this.baseCode = next ? formatCode(prefix, next) : '';
    this.suggestCodes();
  }

  /** ANI-014, o ANI-014-1, ANI-014-2… si tiene variantes. Respeta los que escribieron a mano. */
  private suggestCodes() {
    if (this.product()) return;
    this.variants.controls.forEach((row, i) => {
      const { code } = row.controls;
      const before = this.proposed.get(row);
      if (code.value && code.value !== before?.code) return;
      const next = this.baseCode && (this.type() === 'variant' ? `${this.baseCode}-${i + 1}` : this.baseCode);
      code.setValue(next);
      this.proposed.set(row, { price: before?.price ?? null, code: next });
    });
  }

  /** Al crear, el precio sigue al costo mientras nadie lo cambie. Al editar solo se muestra la sugerencia. */
  suggestPrices() {
    if (this.product()) return;
    for (const row of this.variants.controls) {
      const { price, cost } = row.controls;
      const before = this.proposed.get(row);
      const next = this.suggestions.price(cost.value, this.category());
      if (price.value && price.value !== before?.price && price.value !== next) continue;
      if (next !== null) price.setValue(next);
      this.proposed.set(row, { code: before?.code ?? '', price: next });
    }
  }

  /** «Costo + 100 %: $ 24.000» */
  priceHint(row: VariantRow): string {
    if (this.type() === 'bundle') return '';
    const price = this.suggestions.price(row.controls.cost.value, this.category());
    return price === null ? '' : `Costo + ${this.suggestions.markup(this.category())!.toLocaleString('es-CO')} %: ${formatMoney(price)}`;
  }

  removeVariant(index: number) {
    this.variants.removeAt(index);
    this.suggestCodes();
  }

  setType(type: Product['type']) {
    this.type.set(type);
    this.problem.set('');
    if (type !== 'variant') while (this.variants.length > 1) this.variants.removeAt(this.variants.length - 1);
    this.suggestCodes();
  }

  addVariant() {
    const last = this.variants.at(this.variants.length - 1).getRawValue();
    const row = this.newRow();
    // Casi siempre valen lo mismo.
    row.patchValue({ price: last.price, cost: last.cost, minStock: last.minStock });
    this.variants.push(row);
    this.suggestCodes();
    this.suggestPrices();
  }

  toggleAxis(id: string) {
    const removing = this.axes().includes(id);
    this.axes.update((axes) => (removing ? axes.filter((a) => a !== id) : [...axes, id]));
    if (removing) {
      const attribute = this.attributes().find((a) => a.id === id)!;
      for (const row of this.variants.controls) this.setValue(row, attribute, '');
    }
  }

  setValue(row: VariantRow, attribute: Attribute, valueId: string) {
    const others = row.controls.valueIds.value.filter((id) => !attribute.values.some((v) => v.id === id));
    row.controls.valueIds.setValue(valueId ? [...others, valueId] : others);
  }

  addPiece(item: Sellable, quantity: number) {
    const current = this.components().find((c) => c.variantId === item.variantId);
    if (current) this.setPiece(item.variantId, current.quantity + quantity);
    else this.components.update((c) => [...c, { variantId: item.variantId, sku: item.sku, name: item.name, quantity }]);
  }

  setPiece(variantId: string, quantity: number) {
    this.components.update((list) =>
      quantity > 0
        ? list.map((c) => (c.variantId === variantId ? { ...c, quantity } : c))
        : list.filter((c) => c.variantId !== variantId),
    );
  }

  submit() {
    this.form.markAllAsTouched();
    this.problem.set(this.findProblem());
    if (this.problem() || this.saving()) return;
    const { variants, ...fields } = this.form.getRawValue();
    this.save.emit({
      ...fields,
      name: fields.name.trim(),
      description: fields.description.trim(),
      type: this.type(),
      variants: variants.map((v) => ({
        ...v,
        code: v.code.trim(),
        valueIds: this.type() === 'variant' ? v.valueIds : [],
      })),
      components: this.components().map(({ variantId, quantity }) => ({ variantId, quantity })),
      photo: this.photo,
    });
  }

  private findProblem(): string {
    if (this.form.invalid) return 'Revisa los campos marcados.';
    if (this.type() === 'bundle' && !this.components().length) return 'Agrega las piezas del kit.';
    if (this.type() !== 'variant') return '';
    const rows = this.variants.getRawValue();
    if (!this.axes().length) return 'Marca en qué se diferencian las variantes.';
    if (rows.some((r) => r.valueIds.length !== this.axes().length)) return 'A alguna variante le falta un valor.';
    if (new Set(rows.map((r) => [...r.valueIds].sort().join())).size !== rows.length)
      return 'Hay dos variantes con la misma combinación.';
    return '';
  }
}
