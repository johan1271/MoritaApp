import { Component, input, signal, forwardRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

/**
 * Reusable Input Number Component
 * Compatible with Reactive Forms via ControlValueAccessor
 */
@Component({
  selector: 'app-input-number',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './input-number.component.html',
  styleUrls: ['./input-number.component.scss'],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => InputNumberComponent),
      multi: true
    }
  ]
})
export class InputNumberComponent implements ControlValueAccessor {
  // Inputs
  label = input<string>('');
  placeholder = input<string>('0');
  required = input<boolean>(false);
  disabled = input<boolean>(false);
  errorMessage = input<string>('');
  helperText = input<string>('');
  min = input<number | undefined>(undefined);
  max = input<number | undefined>(undefined);
  step = input<number>(1);
  id = input<string>('');
  prefix = input<string>(''); // For currency symbols like "$"
  suffix = input<string>(''); // For units like "kg", "units"

  // Internal state
  value = signal<number | null>(null);
  focused = signal<boolean>(false);
  touched = signal<boolean>(false);

  // ControlValueAccessor
  private onChange: (value: number | null) => void = () => {};
  private onTouched: () => void = () => {};

  onInput(event: Event): void {
    const target = event.target as HTMLInputElement;
    const stringValue = target.value;
    
    if (stringValue === '' || stringValue === null) {
      this.value.set(null);
      this.onChange(null);
      return;
    }

    const numValue = parseFloat(stringValue);
    if (!isNaN(numValue)) {
      this.value.set(numValue);
      this.onChange(numValue);
    }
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
  writeValue(value: number | null): void {
    this.value.set(value);
  }

  registerOnChange(fn: (value: number | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    // Handled by input signal
  }
}
