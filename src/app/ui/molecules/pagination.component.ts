import { Component, computed, input, output } from '@angular/core';
import { ChevronLeft, ChevronRight } from 'lucide-angular';
import { ButtonComponent } from '../atoms/button.component';

/** Cuántos hay y el paso entre páginas. Con una sola página no muestra botones. */
@Component({
  selector: 'ui-pagination',
  standalone: true,
  imports: [ButtonComponent],
  styles: `
    :host { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: var(--space-2) var(--space-4); font-size: var(--text-sm); color: var(--text-soft); font-variant-numeric: tabular-nums; }
    nav { display: flex; align-items: center; gap: var(--space-2); }
  `,
  template: `
    <span>{{ first() }} a {{ last() }} de {{ totalItems() }} {{ itemLabel() }}</span>
    @if (pages() > 1) {
      <nav aria-label="Páginas">
        <ui-button variant="secondary" size="sm" ariaLabel="Página anterior" [icon]="ChevronLeft" [disabled]="currentPage() <= 1" (clicked)="pageChange.emit(currentPage() - 1)" />
        <span aria-live="polite">Página {{ currentPage() }} de {{ pages() }}</span>
        <ui-button variant="secondary" size="sm" ariaLabel="Página siguiente" [icon]="ChevronRight" [disabled]="currentPage() >= pages()" (clicked)="pageChange.emit(currentPage() + 1)" />
      </nav>
    }
  `
})
export class PaginationComponent {
  readonly ChevronLeft = ChevronLeft;
  readonly ChevronRight = ChevronRight;

  totalItems = input.required<number>();
  currentPage = input<number>(1);
  itemsPerPage = input<number>(10);
  itemLabel = input<string>('elementos');
  pageChange = output<number>();

  pages = computed(() => Math.max(1, Math.ceil(this.totalItems() / this.itemsPerPage())));
  first = computed(() => (this.totalItems() ? (this.currentPage() - 1) * this.itemsPerPage() + 1 : 0));
  last = computed(() => Math.min(this.currentPage() * this.itemsPerPage(), this.totalItems()));
}
