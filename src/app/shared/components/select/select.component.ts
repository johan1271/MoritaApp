import { Component, input, signal, forwardRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

export interface SelectOption {
  label: string;
  value: any;
}

/**
 * Reusable Select Component
 * Compatible with Reactive Forms via ControlValueAccessor
 */
@Component({
  selector: 'app-select',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './select.component.html',
  styleUrls: ['./select.component.scss'],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => SelectComponent),
      multi: true
    }
  ]
})
export class SelectComponent implements ControlValueAccessor {
  // Inputs
  label = input<string>('');
  placeholder = input<string>('Selecciona una opción');
  options = input.required<SelectOption[]>();
  required = input<boolean>(false);
  disabled = input<boolean>(false);
  errorMessage = input<string>('');
  id = input<string>('');
  value = input<any>(null);

  // Internal state
  internalValue = signal<any>(null);
  focused = signal<boolean>(false);
  touched = signal<boolean>(false);

  // ControlValueAccessor
  private onChange: (value: any) => void = () => {};
  private onTouched: () => void = () => {};

  onSelectChange(event: Event): void {
    const target = event.target as HTMLSelectElement;
    const newValue = target.value === '' ? null : target.value;
    this.internalValue.set(newValue);
    this.onChange(newValue);
  }

  onBlur(): void {
    this.focused.set(false);
    this.touched.set(true);
    this.onTouched();
  }

  onFocus(): void {
    this.focused.set(true);
  }

  // ControlValueAccessor implementation
  writeValue(value: any): void {
    this.internalValue.set(value);
  }

  registerOnChange(fn: (value: any) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    // Handled by input signal
  }
}
