import { Component, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Search, X, LucideAngularModule } from 'lucide-angular';

@Component({
  selector: 'app-search-box',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  templateUrl: './search-box.component.html',
  styleUrls: ['./search-box.component.scss']
})
export class SearchBoxComponent {
  readonly SearchIcon = Search;
  readonly XIcon = X;

  // Inputs
  placeholder = input<string>('Buscar...');
  value = input<string>('');
  disabled = input<boolean>(false);

  // Output
  searchChange = output<string>();

  // Internal state
  isFocused = signal(false);

  onInputChange(value: string): void {
    this.searchChange.emit(value);
  }

  clearSearch(): void {
    this.searchChange.emit('');
  }

  onFocus(): void {
    this.isFocused.set(true);
  }

  onBlur(): void {
    this.isFocused.set(false);
  }
}
