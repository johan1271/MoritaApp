import { Component, computed, input, output, signal } from '@angular/core';
import { Ban, SquarePen } from 'lucide-angular';
import { Category } from '@core/models';
import { ImagePreviewComponent } from '@shared/components/image-preview/image-preview.component';
import { UI } from '@ui';

@Component({
  selector: 'app-category-list',
  standalone: true,
  imports: [ImagePreviewComponent, UI],
  host: { class: 'stack' },
  templateUrl: './category-list.component.html',
  styles: `
    .category { display: flex; align-items: center; gap: var(--space-3); min-width: 160px; }
    b { font-weight: 600; }
  `
})
export class CategoryListComponent {
  readonly Edit = SquarePen;
  readonly Deactivate = Ban;
  readonly pageSize = 10;

  categories = input.required<Category[]>();
  canManage = input<boolean>(true);
  emptyText = input<string>('No hay categorías.');
  edit = output<Category>();
  delete = output<string>();

  preview = signal<Category | null>(null);
  wanted = signal(1);
  /** Al filtrar puede haber menos páginas que la que se estaba viendo. */
  page = computed(() => Math.max(1, Math.min(this.wanted(), Math.ceil(this.categories().length / this.pageSize))));
  pageItems = computed(() => this.categories().slice((this.page() - 1) * this.pageSize, this.page() * this.pageSize));
}
