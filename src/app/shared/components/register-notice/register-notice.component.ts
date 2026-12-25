import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RegisterService } from '@core/services/register.service';
import { UI } from '@ui';

/** Avisa si la caja de este equipo está cerrada: sin caja abierta no se cobra ni se devuelve. */
@Component({
  selector: 'app-register-notice',
  standalone: true,
  imports: [RouterLink, UI],
  template: `
    @if (registers.current(); as r) {
      @if (registers.isOpen()) {
        <p class="muted">Caja: {{ r.name }}</p>
      } @else {
        <ui-notice tone="warn">
          {{ r.name }} está cerrada. <a uiLink routerLink="/cash">Ábrela</a> para poder cobrar.
        </ui-notice>
      }
    }
  `
})
export class RegisterNoticeComponent {
  registers = inject(RegisterService);
  constructor() {
    // Quien no maneja la caja no puede verla; la API usa la que esté abierta.
    this.registers.load().catch(() => {});
  }
}
