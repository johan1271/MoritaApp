import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ButtonComponent } from '../button/button.component';
import { LucideAngularModule, LucideIconData, Info, X, TriangleAlert, CircleX, CircleCheckBig } from 'lucide-angular';

export type ConfirmationVariant = 'danger' | 'warning' | 'info' | 'success';

@Component({
  selector: 'app-confirmation-modal',
  standalone: true,
  imports: [CommonModule, ButtonComponent, LucideAngularModule],
  templateUrl: './confirmation-modal.component.html',
  styleUrls: ['./confirmation-modal.component.scss']
})
export class ConfirmationModalComponent {
  // Inputs
  title = input<string>('Confirmar Acción');
  message = input<string>('¿Estás seguro de que deseas continuar?');
  confirmText = input<string>('Confirmar');
  cancelText = input<string>('Cancelar');
  variant = input<ConfirmationVariant>('warning');
  icon = input<LucideIconData | null>(null);
  isOpen = input<boolean>(false);

  // Outputs
  confirm = output<void>();
  cancel = output<void>();

  // Icons
  readonly AlertTriangle = TriangleAlert;
  readonly Info = Info;
  readonly CheckCircle = CircleCheckBig;
  readonly XCircle = CircleX;
  readonly X = X;

  getDefaultIcon(): LucideIconData {
    const customIcon = this.icon();
    if (customIcon) return customIcon;

    switch (this.variant()) {
      case 'danger':
        return CircleX;
      case 'warning':
        return TriangleAlert;
      case 'info':
        return Info;
      case 'success':
        return CircleCheckBig;
      default:
        return TriangleAlert;
    }
  }

  onConfirm(): void {
    this.confirm.emit();
  }

  onCancel(): void {
    this.cancel.emit();
  }

  onOverlayClick(): void {
    this.onCancel();
  }

  onContentClick(event: Event): void {
    event.stopPropagation();
  }
}
