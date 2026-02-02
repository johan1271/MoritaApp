import { Component, computed, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

export type BadgeVariant = 'success' | 'warning' | 'info' | 'danger' | 'primary';

export interface BadgeSelectOption {
  value: string;
  label: string;
  variant?: BadgeVariant;
}

@Component({
  selector: 'app-badge-select',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './badge-select.component.html',
  styleUrls: ['./badge-select.component.scss']
})
export class BadgeSelectComponent {
  // Inputs
  options = input.required<BadgeSelectOption[]>();
  value = input<string>('');
  disabled = input<boolean>(false);
  variant = input<BadgeVariant>('primary');
  placeholder = input<string>('Seleccionar...');

  // Outputs
  valueChange = output<string>();

  onChange(value: string): void {
    if (!this.disabled()) {
      this.valueChange.emit(value);
    }
  }

  variantClass = computed(() => {
    const currentOption = this.options().find(opt => opt.value === this.value());
    console.log('Current Option:', currentOption);
    return currentOption?.variant || this.variant();
  });

}
