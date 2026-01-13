import { Component, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Calendar, X, LucideAngularModule } from 'lucide-angular';

@Component({
  selector: 'app-date-picker',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  templateUrl: './date-picker.component.html',
  styleUrls: ['./date-picker.component.scss']
})
export class DatePickerComponent {
  readonly CalendarIcon = Calendar;
  readonly XIcon = X;

  // Inputs
  label = input<string>('');
  placeholder = input<string>('Seleccionar fecha');
  value = input<string>('');
  disabled = input<boolean>(false);
  minDate = input<string>('');
  maxDate = input<string>('');

  // Output
  dateChange = output<string>();

  // Internal state
  isFocused = signal(false);

  onDateChange(value: string): void {
    this.dateChange.emit(value);
  }

  clearDate(): void {
    this.dateChange.emit('');
  }

  onFocus(): void {
    this.isFocused.set(true);
  }

  onBlur(): void {
    this.isFocused.set(false);
  }

  getFormattedDate(): string {
    const dateValue = this.value();
    if (!dateValue) return '';
    
    const date = new Date(dateValue + 'T00:00:00');
    return date.toLocaleDateString('es-ES', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  }
}
