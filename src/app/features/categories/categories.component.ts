import { Component, signal, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CategoryService } from '@core/services/category.service';
import { AuthService } from '@core/services/auth.service';
import { apiErrorMessage } from '@core/services/api-error';
import { Category } from '@core/models';
import { CategoryListComponent } from './components/category-list/category-list.component';
import { CategoryFormComponent } from './components/category-form/category-form.component';
import { ButtonComponent } from '@shared/components/button/button.component';
import { SearchBoxComponent } from '@shared/components/search-box/search-box.component';
import { SelectComponent } from '@shared/components/select/select.component';
import { ConfirmationModalComponent } from '@shared/components/confirmation-modal/confirmation-modal.component';
import { CatalogTabsComponent } from '@shared/components/catalog-tabs/catalog-tabs.component';
import { Plus, Trash2 } from 'lucide-angular';
import { CategoryFormData } from './models/category-form';

/**
 * Container Component - Manages state and business logic for categories
 */
@Component({
  selector: 'app-categories',
  standalone: true,
  imports: [CommonModule, CatalogTabsComponent, FormsModule, CategoryListComponent, CategoryFormComponent, ButtonComponent, SearchBoxComponent, SelectComponent, ConfirmationModalComponent],
  templateUrl: './categories.component.html',
  styleUrl: './categories.component.scss'
})
export class CategoriesComponent {
  private categoryService = inject(CategoryService);
  private authService = inject(AuthService);

  canManage = computed(() => this.authService.can('catalog.manage'));

  // Icons
  readonly PlusIcon = Plus;
  readonly Trash2Icon = Trash2;

  // State signals
  categories = this.categoryService.categories$;
  showForm = signal(false);
  loading = signal(false);
  errorMessage = signal('');
  editingCategory = signal<Category | null>(null);
  showDeleteModal = signal(false);
  categoryToDelete = signal<string | null>(null);

  // Filter signals
  searchTerm = signal('');
  activeFilter = signal<'all' | 'active' | 'inactive'>('all');

  // Computed filtered categories
  filteredCategories = computed(() => {
    let filtered = this.categories();

    // Filter by search term
    const search = this.searchTerm().toLowerCase().trim();
    if (search) {
      filtered = filtered.filter(cat => 
        cat.name.toLowerCase().includes(search) ||
        cat.description?.toLowerCase().includes(search)
      );
    }

    // Filter by active status
    const activeStatus = this.activeFilter();
    if (activeStatus === 'active') {
      filtered = filtered.filter(cat => cat.active === true);
    } else if (activeStatus === 'inactive') {
      filtered = filtered.filter(cat => cat.active === false);
    }

    return filtered;
  });

  constructor() {
    this.load();
  }

  private async load() {
    this.loading.set(true);
    try {
      await this.categoryService.load();
    } catch (error) {
      this.errorMessage.set(apiErrorMessage(error, 'No se pudieron cargar las categorías'));
    } finally {
      this.loading.set(false);
    }
  }

  onSearchChange(value: string): void {
    this.searchTerm.set(value);
  }

  onActiveFilterChange(value: string): void {
    this.activeFilter.set(value as 'all' | 'active' | 'inactive');
  }

  clearFilters(): void {
    this.searchTerm.set('');
    this.activeFilter.set('all');
  }


  toggleForm() {
    this.errorMessage.set('');
    this.showForm.update(show => !show);
    if (!this.showForm()) {
      this.editingCategory.set(null);
    }
  }

  handleEdit(category: Category) {
    this.errorMessage.set('');
    this.editingCategory.set(category);
    this.showForm.set(true);
  }

  handleDelete(id: string) {
    this.categoryToDelete.set(id);
    this.showDeleteModal.set(true);
  }

  async onConfirmDelete() {
    const id = this.categoryToDelete();
    if (!id) return;

    try {
      this.loading.set(true);
      await this.categoryService.deactivateCategory(id);
    } catch (error) {
      this.errorMessage.set(apiErrorMessage(error, 'No se pudo desactivar la categoría'));
    } finally {
      this.showDeleteModal.set(false);
      this.categoryToDelete.set(null);
      this.loading.set(false);
    }
  }

  onCancelDelete() {
    this.showDeleteModal.set(false);
    this.categoryToDelete.set(null);
  }

  async handleSave(formData: CategoryFormData) {
    this.loading.set(true);
    this.errorMessage.set('');

    try {
      const categoryData: Partial<Category> = {
        name: formData.name,
        description: formData.description || '',
        active: formData.active
      };

      const editing = this.editingCategory();
      if (editing && editing.id) {
        await this.categoryService.updateCategory(editing.id, categoryData, formData.photo);
      } else {
        await this.categoryService.addCategory(categoryData, formData.photo);
      }
      
      this.showForm.set(false);
      this.editingCategory.set(null);
    } catch (error) {
      const fallback = error instanceof Error ? error.message : 'Error al guardar la categoría';
      this.errorMessage.set(apiErrorMessage(error, fallback));
    } finally {
      this.loading.set(false);
    }
  }

  handleCancel() {
    this.errorMessage.set('');
    this.showForm.set(false);
    this.editingCategory.set(null);
  }
}
