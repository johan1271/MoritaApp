import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Category } from '../../../../core/models';

/**
 * Presentational Component - Category List
 */
@Component({
  selector: 'app-category-list',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './category-list.component.html',
  styleUrl: './category-list.component.scss'
})
export class CategoryListComponent {
  categories = input.required<Category[]>();
  
  edit = output<Category>();
  delete = output<string>();

  onEdit(category: Category) {
    this.edit.emit(category);
  }

  onDelete(id: string) {
    this.delete.emit(id);
  }
}
