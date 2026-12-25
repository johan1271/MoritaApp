import { Component, OnInit, inject, input, output } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Category } from '@core/models';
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
  });

  ngOnInit() {
    const c = this.category();
    if (c) this.form.patchValue({ name: c.name, description: c.description || '', active: c.active });
  }

  submit() {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.loading()) return;
    this.save.emit({ ...this.form.getRawValue(), photo: this.photo });
  }
}
