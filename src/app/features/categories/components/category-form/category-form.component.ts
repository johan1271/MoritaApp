import { Component, input, output, signal, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormGroup, ReactiveFormsModule, NonNullableFormBuilder, Validators } from '@angular/forms';
import { Category } from '../../../../core/models';
import { ImageSelectorComponent } from '../../../../shared/components/image-selector/image-selector.component';
import { ToggleButtonComponent } from '../../../../shared/components/toggle-button/toggle-button.component';
import { ButtonComponent } from '../../../../shared/components/button/button.component';
import { Save, X } from 'lucide-angular';

interface CategoryFormGroup {
  name: any;
  description: any;
  imageUrl: any;
  active: any;
}

/**
 * Presentational Component - Category Form
 */
@Component({
  selector: 'app-category-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, ImageSelectorComponent, ToggleButtonComponent, ButtonComponent],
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
    imageUrl: [''],
    active: [true]
  });

  category = input<Category | null>(null);
  loading = input<boolean>(false);
  
  save = output<any>();
  cancel = output<void>();

  selectedFile = signal<File | null>(null);
  imagePreview = signal<string>('');
  uploadProgress = signal(0);
  errorMessage = signal('');

  // Getters for form controls
  get name() { return this.categoryForm.controls.name; }
  get description() { return this.categoryForm.controls.description; }
  get imageUrl() { return this.categoryForm.controls.imageUrl; }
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
        imageUrl: cat.imageUrl || '',
        active: cat.active
      });
      
      if (cat.imageUrl) {
        this.imagePreview.set(cat.imageUrl);
      }
    }
  }

  onFileSelected(file: File): void {
    this.selectedFile.set(file);
    this.errorMessage.set('');

    const reader = new FileReader();
    reader.onload = (e) => {
      this.imagePreview.set(e.target?.result as string);
    };
    reader.readAsDataURL(file);
  }

  onImageError(error: string): void {
    this.errorMessage.set(error);
  }

  clearImage() {
    this.selectedFile.set(null);
    this.imagePreview.set('');
    this.categoryForm.patchValue({ imageUrl: '' });
  }

  async onSubmit() {
    if (this.categoryForm.invalid) {
      this.categoryForm.markAllAsTouched();
      this.errorMessage.set('Por favor completa todos los campos requeridos correctamente');
      return;
    }

    this.errorMessage.set('');

    try {
      const dataToSave = {
        ...this.categoryForm.getRawValue(),
        file: this.selectedFile()
      };
      this.save.emit(dataToSave);
    } catch (error: any) {
      this.errorMessage.set(error.message || 'Error al guardar categoría');
    }
  }

  onCancel() {
    this.cancel.emit();
  }
}
