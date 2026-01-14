import { Component, input, output, signal, computed, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ButtonComponent } from '../button/button.component';
import { LucideAngularModule, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-angular';

/**
 * Reusable Pagination Component
 * Handles pagination logic and UI for any list
 */
@Component({
  selector: 'app-pagination',
  standalone: true,
  imports: [CommonModule, ButtonComponent, LucideAngularModule],
  templateUrl: './pagination.component.html',
  styleUrls: ['./pagination.component.scss']
})
export class PaginationComponent {
  // Icons
  readonly ChevronLeft = ChevronLeft;
  readonly ChevronRight = ChevronRight;
  readonly ChevronsLeft = ChevronsLeft;
  readonly ChevronsRight = ChevronsRight;

  // Inputs
  totalItems = input.required<number>();
  currentPage = input(1);
  itemsPerPage = input(10);
  itemLabel = input('elementos'); 

  // Outputs
  pageChange = output<number>();

  // Internal state
  internalPage = signal(1);

  // Computed
  totalPages = computed(() => Math.ceil(this.totalItems() / this.itemsPerPage()));
  startItem = computed(() => (this.internalPage() - 1) * this.itemsPerPage() + 1);
  endItem = computed(() => Math.min(this.internalPage() * this.itemsPerPage(), this.totalItems()));

  constructor() {
    // Sync internal page with input
    effect(() => {
      this.internalPage.set(this.currentPage());
    });
  }

  // Pagination methods
  goToFirstPage() {
    this.changePage(1);
  }

  goToPreviousPage() {
    if (this.internalPage() > 1) {
      this.changePage(this.internalPage() - 1);
    }
  }

  goToNextPage() {
    if (this.internalPage() < this.totalPages()) {
      this.changePage(this.internalPage() + 1);
    }
  }

  goToLastPage() {
    this.changePage(this.totalPages());
  }

  goToPage(page: number) {
    if (page >= 1 && page <= this.totalPages()) {
      this.changePage(page);
    }
  }

  private changePage(page: number) {
    this.internalPage.set(page);
    this.pageChange.emit(page);
  }

  getPageNumbers(): number[] {
    const total = this.totalPages();
    const current = this.internalPage();
    const pages: number[] = [];

    if (total <= 7) {
      for (let i = 1; i <= total; i++) {
        pages.push(i);
      }
    } else {
      if (current <= 4) {
        for (let i = 1; i <= 5; i++) pages.push(i);
        pages.push(-1); // ellipsis
        pages.push(total);
      } else if (current >= total - 3) {
        pages.push(1);
        pages.push(-1); // ellipsis
        for (let i = total - 4; i <= total; i++) pages.push(i);
      } else {
        pages.push(1);
        pages.push(-1); // ellipsis
        for (let i = current - 1; i <= current + 1; i++) pages.push(i);
        pages.push(-1); // ellipsis
        pages.push(total);
      }
    }

    return pages;
  }
}
