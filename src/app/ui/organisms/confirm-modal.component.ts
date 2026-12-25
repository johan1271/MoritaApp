import { Component, input, output } from '@angular/core';
import { ButtonComponent } from '../atoms/button.component';
import { ActionsComponent } from '../molecules/actions.component';
import { ModalComponent } from './modal.component';

/** Pregunta antes de algo delicado. */
@Component({
  selector: 'ui-confirm-modal',
  standalone: true,
  imports: [ActionsComponent, ButtonComponent, ModalComponent],
  template: `
    <ui-modal [heading]="heading()" size="sm" (closed)="closed.emit()">
      <p>{{ message() }}</p>
      <ui-actions>
        <ui-button variant="secondary" label="Cancelar" (clicked)="closed.emit()" />
        <ui-button variant="danger" [label]="confirmLabel()" [loading]="loading()" (clicked)="confirmed.emit()" />
      </ui-actions>
    </ui-modal>
  `
})
export class ConfirmModalComponent {
  heading = input.required<string>();
  message = input.required<string>();
  confirmLabel = input.required<string>();
  loading = input<boolean>(false);
  confirmed = output<void>();
  closed = output<void>();
}
