import { Component, OnInit, computed, inject, input, output } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Category } from '@core/models';
import { codePrefix } from '@core/services/product-suggestions.service';
import { UI } from '@ui';
import { CategoryFormData } from '../../models/category-form';

@Component({
  selector: 'app-category-form',
  standalone: true,
  imports: [ReactiveFormsModule, UI],
  templateUrl: './category-form.component.html'
})
export class CategoryFormComponent implements OnInit {
  private fb = inject(NonNullableFormBuilder);

  category = input<Category | null>(null);
  loading = input<boolean>(false);
  error = input<string>('');
  save = output<CategoryFormData>();
  cancel = output<void>();

  /** Foto nueva; null la quita; sin definir, queda la que tenga. */
  photo: File | null | undefined;
  form = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(3)]],
    description: [''],
    active: [true],
    skuPrefix: ['', [Validators.pattern(/^\s*[A-Za-z0-9]{2,10}\s*$/)]],
    markupPercent: this.fb.control<number | null>(null, [Validators.max(1000)]),
  });
  /** El que se usa si no escribe uno. */
  defaultPrefix = computed(() => codePrefix({ name: this.category()?.name ?? '' }) || 'ANI');

  ngOnInit() {
    const c = this.category();
    if (c) this.form.patchValue({ name: c.name, description: c.description || '', active: c.active, skuPrefix: c.skuPrefix ?? '', markupPercent: c.markupPercent ?? null });
  }

  submit() {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.loading()) return;
    const values = this.form.getRawValue();
    this.save.emit({ ...values, skuPrefix: values.skuPrefix.trim().toUpperCase(), photo: this.photo });
  }
}
