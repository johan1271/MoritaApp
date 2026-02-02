import { Component, signal, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CategoryService } from '@core/services/category.service';
import { FileUploadService } from '@core/services/file-upload.service';
import { Category } from '@core/models';
import { CategoryListComponent } from './components/category-list/category-list.component';
import { CategoryFormComponent } from './components/category-form/category-form.component';
import { ButtonComponent } from '@shared/components/button/button.component';
import { SearchBoxComponent } from '@shared/components/search-box/search-box.component';
import { DatePickerComponent } from '@shared/components/date-picker/date-picker.component';
import { SelectComponent } from '@shared/components/select/select.component';
import { ConfirmationModalComponent } from '@shared/components/confirmation-modal/confirmation-modal.component';
import { Plus, Trash2 } from 'lucide-angular';
import { CategoryFormData } from './models/category-form';

/**
 * Container Component - Manages state and business logic for categories
 */
@Component({
  selector: 'app-categories',
  standalone: true,
  imports: [CommonModule, FormsModule, CategoryListComponent, CategoryFormComponent, ButtonComponent, SearchBoxComponent, DatePickerComponent, SelectComponent, ConfirmationModalComponent],
  templateUrl: './categories.component.html',
  styleUrl: './categories.component.scss'
})
export class CategoriesComponent {
  private categoryService = inject(CategoryService);
  private fileUploadService = inject(FileUploadService);

  // Icons
  readonly PlusIcon = Plus;
  readonly Trash2Icon = Trash2;

  // State signals
  categories = this.categoryService.categories$;
  showForm = signal(false);
  loading = signal(false);
  uploadProgress = signal(0);
  errorMessage = signal('');
  editingCategory = signal<Category | null>(null);
  showDeleteModal = signal(false);
  categoryToDelete = signal<string | null>(null);

  // Filter signals
  searchTerm = signal('');
  activeFilter = signal<'all' | 'active' | 'inactive'>('all');
  dateFilter = signal<string>('');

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

    // Filter by date
    const dateFilterValue = this.dateFilter();
    if (dateFilterValue) {
      const filterDate = new Date(dateFilterValue);
      filterDate.setHours(0, 0, 0, 0);
      
      filtered = filtered.filter(cat => {
        const catDate = new Date(cat.createdAt);
        catDate.setHours(0, 0, 0, 0);
        return catDate >= filterDate;
      });
    }

    return filtered;
  });

  onSearchChange(value: string): void {
    this.searchTerm.set(value);
  }

  onActiveFilterChange(value: string): void {
    this.activeFilter.set(value as 'all' | 'active' | 'inactive');
  }

  onDateFilterChange(value: string): void {
    this.dateFilter.set(value);
  }

  clearFilters(): void {
    this.searchTerm.set('');
    this.activeFilter.set('all');
    this.dateFilter.set('');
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

  handleDelete(id: string) {
    this.categoryToDelete.set(id);
    this.showDeleteModal.set(true);
  }

  async onConfirmDelete() {
    const id = this.categoryToDelete();
    if (!id) return;

    try {
      this.loading.set(true);
      await this.categoryService.deleteCategory(id);
      this.showDeleteModal.set(false);
      this.categoryToDelete.set(null);
    } catch (error: any) {
      this.errorMessage.set(error.message);
    } finally {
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
    this.uploadProgress.set(0);

    try {
      let imageUrl = formData.imageUrl || '';

      // Upload image if a file was selected
      if (formData.file) {
        imageUrl = await this.fileUploadService.uploadFile(
          formData.file,
          'categories',
          (progress) => {
            this.uploadProgress.set(progress.progress);
          }
        );
      }

      const categoryData: Partial<Category> = {
        name: formData.name,
        description: formData.description || '',
        imageUrl,
        active: formData.active
      };

      const editing = this.editingCategory();
      if (editing && editing.id) {
        // Delete old image if a new one was uploaded
        if (formData.file && editing.imageUrl) {
          await this.fileUploadService.deleteFile(editing.imageUrl);
        }
        await this.categoryService.updateCategory(editing.id, categoryData);
      } else {
        await this.categoryService.addCategory(categoryData as Omit<Category, 'id' | 'createdAt' | 'updatedAt'>);
      }
      
      this.showForm.set(false);
      this.editingCategory.set(null);
      this.uploadProgress.set(0);
    } catch (error: any) {
      this.errorMessage.set(error.message || 'Error al guardar la categoría');
    } finally {
      this.loading.set(false);
    }
  }

  handleCancel() {
    this.showForm.set(false);
    this.editingCategory.set(null);
  }

  // ========== SEED DATA - ELIMINAR CUANDO YA NO SE NECESITE ==========
  async seedInitialCategories() {
    const initialCategories = [
      { name: 'Aretes', description: 'Aretes y pendientes de diversos estilos' },
      { name: 'Anillos', description: 'Anillos para toda ocasión' },
      { name: 'Topos', description: 'Topos y aretes pequeños' },
      { name: 'Cadenas', description: 'Cadenas y collares elegantes' },
      { name: 'Pulseras', description: 'Pulseras y brazaletes' },
      { name: 'Collares', description: 'Collares y gargantillas' },
      { name: 'Dijes', description: 'Dijes y pendientes decorativos' },
      { name: 'Tobilleras', description: 'Tobilleras y accesorios para el tobillo' },
      { name: 'Broches', description: 'Broches y prendedores' },
      { name: 'Piercing', description: 'Piercings y joyería corporal' },
      { name: 'Juegos', description: 'Juegos y sets de joyería' },
      { name: 'Relojes', description: 'Relojes y accesorios de tiempo' },
      { name: 'Gemelos', description: 'Gemelos y mancuernillas' },
      { name: 'Pasadores', description: 'Pasadores y accesorios para el cabello' },
      { name: 'Chokers', description: 'Chokers y gargantillas ajustadas' }
    ];

    this.loading.set(true);
    try {
      for (const cat of initialCategories) {
        await this.categoryService.addCategory({
          name: cat.name,
          description: cat.description,
          active: true,
          imageUrl: ''
        });
      }
      alert('✅ ' + initialCategories.length + ' categorías iniciales creadas exitosamente');
    } catch (error: any) {
      alert('❌ Error: ' + error.message);
    } finally {
      this.loading.set(false);
    }
  }
  // ========== FIN SEED DATA ==========
}
