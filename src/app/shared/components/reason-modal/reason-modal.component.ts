import { Component, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { apiErrorMessage } from '@core/services/api-error';
import { UI } from '@ui';

/** Confirma algo que exige motivo, como anular. Si falla, muestra el error sin cerrarse. */
@Component({
  selector: 'app-reason-modal',
  standalone: true,
  imports: [FormsModule, UI],
  template: `
    <ui-modal [heading]="title()" size="sm" (closed)="closed.emit()">
      <form class="stack" (ngSubmit)="confirm()">
        @if (error()) {<ui-notice>{{ error() }}</ui-notice>}
        <p class="muted">{{ text() }}</p>
        <ui-field label="Motivo" [required]="true">
          <ui-input name="reason" maxlength="300" [(ngModel)]="reason" />
        </ui-field>
        <ui-actions>
          <ui-button variant="secondary" label="Volver" (clicked)="closed.emit()" />
          <ui-button type="submit" variant="danger" [label]="confirmLabel()" [loading]="saving()" [disabled]="reason.trim().length < 3" />
        </ui-actions>
      </form>
    </ui-modal>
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
