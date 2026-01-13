import { Component, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Category } from '../../../core/models';

@Component({
  selector: 'app-category-filter',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './category-filter.component.html',
  styleUrls: ['./category-filter.component.scss']
})
export class CategoryFilterComponent {
  categories = input.required<Category[]>();
  selectedCategory = input<string>('all');
  
  categorySelected = output<string>();
}
