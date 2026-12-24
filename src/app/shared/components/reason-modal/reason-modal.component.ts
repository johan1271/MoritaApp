import { Component, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { apiErrorMessage } from '@core/services/api-error';
import { ButtonComponent } from '../button/button.component';
import { FieldComponent } from '../field/field.component';
import { ModalComponent } from '../modal/modal.component';

/** Confirma algo que exige motivo, como anular. Si falla, muestra el error sin cerrarse. */
@Component({
  selector: 'app-reason-modal',
  standalone: true,
  imports: [FormsModule, ButtonComponent, FieldComponent, ModalComponent],
  template: `
    <app-modal [title]="title()" [narrow]="true" (closed)="closed.emit()">
      <form class="modal-body" (ngSubmit)="confirm()">
        @if (error()) {<p class="notice" role="alert">{{ error() }}</p>}
        <p class="muted">{{ text() }}</p>
        <br />
        <app-field label="Motivo" [required]="true">
          <input class="control" name="reason" maxlength="300" [(ngModel)]="reason" />
        </app-field>
        <div class="modal-footer">
          <app-button variant="outline" label="Volver" (clicked)="closed.emit()" />
          <app-button type="submit" variant="danger" [label]="confirmLabel()" [loading]="saving()" [disabled]="reason.trim().length < 3" />
        </div>
      </form>
    </app-modal>
  `
})
export class ReasonModalComponent {
  title = input.required<string>();
  text = input<string>('');
  confirmLabel = input.required<string>();
  action = input.required<(reason: string) => Promise<unknown>>();
  done = output<void>();
  closed = output<void>();

  reason = '';
  saving = signal(false);
  error = signal('');

  async confirm() {
    if (this.reason.trim().length < 3 || this.saving()) return;
    this.saving.set(true);
    this.error.set('');
    try {
      await this.action()(this.reason.trim());
      this.done.emit();
    } catch (error) {
      this.error.set(apiErrorMessage(error, 'No se pudo completar'));
    } finally {
      this.saving.set(false);
    }
  }
}
