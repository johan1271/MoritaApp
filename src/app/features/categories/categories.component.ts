import { Component, signal, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CategoryService } from '../../core/services/category.service';
import { Category } from '../../core/models';
import { CategoryListComponent } from './components/category-list/category-list.component';
import { CategoryFormComponent } from './components/category-form/category-form.component';

/**
 * Container Component - Manages state and business logic for categories
 */
@Component({
  selector: 'app-categories',
  standalone: true,
  imports: [CommonModule, CategoryListComponent, CategoryFormComponent],
  templateUrl: './categories.component.html',
  styleUrl: './categories.component.scss'
})
export class CategoriesComponent implements OnInit {
  private categoryService = inject(CategoryService);

  // State signals
  categories = signal<Category[]>([]);
  showForm = signal(false);
  loading = signal(false);
  errorMessage = signal('');
  editingCategory = signal<Category | null>(null);

  ngOnInit() {
    this.loadCategories();
  }

  loadCategories() {
    this.categoryService.getCategories().subscribe({
      next: (categories) => this.categories.set(categories),
      error: (error) => this.errorMessage.set('Error loading categories: ' + error.message)
    });
  }

  toggleForm() {
    this.showForm.update(show => !show);
    if (!this.showForm()) {
      this.editingCategory.set(null);
    }
  }

  handleEdit(category: Category) {
    this.editingCategory.set(category);
    this.showForm.set(true);
  }

  async handleDelete(id: string) {
    if (confirm('Are you sure you want to delete this category?')) {
      try {
        this.loading.set(true);
        await this.categoryService.deleteCategory(id);
      } catch (error: any) {
        this.errorMessage.set(error.message);
      } finally {
        this.loading.set(false);
      }
    }
  }

  async handleSave(categoryData: Partial<Category>) {
    this.loading.set(true);
    this.errorMessage.set('');

    try {
      const editing = this.editingCategory();
      if (editing && editing.id) {
        await this.categoryService.updateCategory(editing.id, categoryData);
      } else {
        await this.categoryService.addCategory({
          ...categoryData,
          active: true
        } as Omit<Category, 'id' | 'createdAt' | 'updatedAt'>);
      }
      this.showForm.set(false);
      this.editingCategory.set(null);
    } catch (error: any) {
      this.errorMessage.set(error.message || 'Error saving category');
    } finally {
      this.loading.set(false);
    }
  }

  handleCancel() {
    this.showForm.set(false);
    this.editingCategory.set(null);
  }
}
