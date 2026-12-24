import { Component, input, output, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Category } from '@core/models';
import { TableActionsComponent } from '@shared/components/table-actions/table-actions.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { PaginationComponent } from '@shared/components/pagination/pagination.component';
import { ImagePreviewComponent } from '@shared/components/image-preview/image-preview.component';
import { StatusBadgeComponent } from '@shared/components/status-badge/status-badge.component';
import { Image, LucideAngularModule } from 'lucide-angular';

/**
 * Presentational Component - Category List
 */
@Component({
  selector: 'app-category-list',
  standalone: true,
  imports: [CommonModule, TableActionsComponent, EmptyStateComponent, PaginationComponent, ImagePreviewComponent, StatusBadgeComponent, LucideAngularModule],
  templateUrl: './category-list.component.html',
  styleUrl: './category-list.component.scss'
})
export class CategoryListComponent {
  // Icons
  readonly ImageIcon = Image;

  categories = input.required<Category[]>();
  canManage = input<boolean>(true);
  
  edit = output<Category>();
  delete = output<string>();

  // Image preview
  showImagePreview = signal(false);
  previewImageUrl = signal('');
  previewImageAlt = signal('');

  // Pagination
  currentPage = signal(1);
  itemsPerPage = signal(10);

  // Paginated categories
  paginatedCategories = computed(() => {
    const start = (this.currentPage() - 1) * this.itemsPerPage();
    const end = start + this.itemsPerPage();
    return this.categories().slice(start, end);
  });

  onPageChange(page: number) {
    this.currentPage.set(page);
  }

  onImageClick(category: Category) {
    if (category.imageUrl) {
      this.previewImageUrl.set(category.imageUrl);
      this.previewImageAlt.set(category.name);
      this.showImagePreview.set(true);
    }
  }

  onClosePreview() {
    this.showImagePreview.set(false);
  }

  onEdit(category: Category) {
    this.edit.emit(category);
  }

  onDelete(id: string) {
    this.delete.emit(id);
  }
}
