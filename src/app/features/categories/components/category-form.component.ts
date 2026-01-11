import { Component, input, output, signal, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Category } from '../../../../core/models';

/**
 * Presentational Component - Category Form
 */
@Component({
  selector: 'app-category-form',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './category-form.component.html',
  styleUrl: './category-form.component.scss'
})
export class CategoryFormComponent {
  category = input<Category | null>(null);
  loading = input<boolean>(false);
  
  save = output<Partial<Category>>();
  cancel = output<void>();

  formData = signal({
    name: '',
    description: '',
    imageUrl: '',
    active: true
  });

  constructor() {
    effect(() => {
      const cat = this.category();
      if (cat) {
        this.formData.set({
          name: cat.name,
          description: cat.description || '',
          imageUrl: cat.imageUrl || '',
          active: cat.active
        });
      } else {
        this.resetForm();
      }
    });
  }

  onSubmit() {
    if (this.formData().name.trim()) {
      this.save.emit(this.formData());
    }
  }

  onCancel() {
    this.cancel.emit();
    this.resetForm();
  }

  updateField<K extends keyof typeof this.formData.prototype>(
    field: K,
    value: any
  ) {
    this.formData.update(data => ({ ...data, [field]: value }));
  }

  private resetForm() {
    this.formData.set({
      name: '',
      description: '',
      imageUrl: '',
      active: true
    });
  }
}
