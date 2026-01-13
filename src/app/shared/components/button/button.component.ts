import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule, LucideIconData, Loader2 } from 'lucide-angular';

@Component({
  selector: 'app-button',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  templateUrl: './button.component.html',
  styleUrls: ['./button.component.scss']
})
export class ButtonComponent {
  // Lucide loader icon
  readonly Loader2 = Loader2;

  // Inputs
  label = input<string>('');
  icon = input<LucideIconData | null>(null);
  loading = input<boolean>(false);
  disabled = input<boolean>(false);
  variant = input<'primary' | 'secondary' | 'danger' | 'success' | 'outline' | 'ghost'>('primary');
  size = input<'sm' | 'md' | 'lg'>('md');
  type = input<'button' | 'submit' | 'reset'>('button');
  fullWidth = input<boolean>(false);

  // Output
  clicked = output<void>();

  // Computed disabled state
  get isDisabled(): boolean {
    return this.disabled() || this.loading();
  }

  onClick(event: Event): void {
    if (this.isDisabled) {
      event.preventDefault();
      return;
    }
    this.clicked.emit();
  }
}
