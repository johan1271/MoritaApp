import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Category } from '../../../../core/models';
import { ButtonComponent } from '../../../../shared/components/button/button.component';
import { Edit, Trash2, Image, LucideAngularModule } from 'lucide-angular';

/**
 * Presentational Component - Category List
 */
@Component({
  selector: 'app-category-list',
  standalone: true,
  imports: [CommonModule, ButtonComponent, LucideAngularModule],
  templateUrl: './category-list.component.html',
  styleUrl: './category-list.component.scss'
})
export class CategoryListComponent {
  // Icons
  readonly Edit = Edit;
  readonly Trash2 = Trash2;
  readonly ImageIcon = Image;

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
