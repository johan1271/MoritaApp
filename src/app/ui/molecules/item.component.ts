import { Component, input, output } from '@angular/core';

/** Fila o ficha que se puede elegir, como un resultado de búsqueda. */
@Component({
  selector: 'ui-item',
  standalone: true,
  styles: `
    :host { display: block; min-width: 0; }
    button {
      display: flex; align-items: center; gap: var(--space-3); width: 100%; height: 100%; min-height: 44px; padding: var(--space-2) var(--space-3);
      border: 1px solid var(--border); border-radius: var(--radius-md); background: var(--surface); font-size: var(--text-sm); text-align: left; cursor: pointer;
      transition: border-color var(--fast), background-color var(--fast);
    }
    button:hover:not(:disabled) { border-color: var(--brand-600); background: var(--brand-50); }
    button:disabled { background: var(--surface-page); color: var(--text-muted); cursor: not-allowed; }
  `,
  template: '<button type="button" [disabled]="disabled()" (click)="chosen.emit()"><ng-content /></button>'
})
export class ItemComponent {
  disabled = input<boolean>(false);
  chosen = output<void>();
}
