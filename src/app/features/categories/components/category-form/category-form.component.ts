import { Component, input, output, signal, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormGroup, ReactiveFormsModule, NonNullableFormBuilder, Validators } from '@angular/forms';
import { Category } from '@core/models';
import { ToggleButtonComponent } from '@shared/components/toggle-button/toggle-button.component';
import { ButtonComponent } from '@shared/components/button/button.component';
import { ImageSelectorComponent } from '@shared/components/image-selector/image-selector.component';
import { Save, X } from 'lucide-angular';
import { CategoryFormData, CategoryFormGroup } from '../../models/category-form';


/**
 * Presentational Component - Category Form
 */
@Component({
  selector: 'app-category-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, ToggleButtonComponent, ButtonComponent, ImageSelectorComponent],
  templateUrl: './category-form.component.html',
  styleUrl: './category-form.component.scss'
})
export class CategoryFormComponent implements OnInit {
  fb = inject(NonNullableFormBuilder);

  // Icons
  readonly Save = Save;
  readonly X = X;

  categoryForm: FormGroup<CategoryFormGroup> = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(3)]],
    description: [''],
    active: [true]
  });

  category = input<Category | null>(null);
  loading = input<boolean>(false);

  save = output<CategoryFormData>();
  cancel = output<void>();

  errorMessage = signal('');
  /** Foto nueva; null la quita; sin definir, queda la que tenga. */
  photo: File | null | undefined;

  // Getters for form controls
  get name() { return this.categoryForm.controls.name; }
  get description() { return this.categoryForm.controls.description; }
  get active() { return this.categoryForm.controls.active; }

  getErrorMessage(controlName: keyof CategoryFormGroup): string {
    const control = this.categoryForm.get(controlName as string);
    if (!control || !control.errors || !control.touched) return '';

    const errors = control.errors;
    if (errors['required']) return 'Este campo es requerido';
    if (errors['minlength']) {
      const minLength = errors['minlength'].requiredLength;
      return `Mínimo ${minLength} caracteres`;
    }
    return '';
  }

  ngOnInit() {
    const cat = this.category();
    if (cat) {
      this.categoryForm.patchValue({
        name: cat.name,
        description: cat.description || '',
        active: cat.active
      });
    }
  }

  async onSubmit() {
    if (this.categoryForm.invalid) {
      this.categoryForm.markAllAsTouched();
      this.errorMessage.set('Por favor completa todos los campos requeridos correctamente');
      return;
    }

    this.errorMessage.set('');
    this.save.emit({ ...this.categoryForm.getRawValue(), photo: this.photo });
  }

  onCancel() {
    this.cancel.emit();
  }
}
