import { Component } from '@angular/core';

/** Resumen de cifras en una sola franja. */
@Component({
  selector: 'ui-metrics',
  standalone: true,
  styles: `
    :host {
      display: grid; grid-template-columns: repeat(auto-fit, minmax(min(130px, 100%), 1fr)); gap: var(--space-4) var(--space-5); padding: var(--space-4) var(--space-5);
      border: 1px solid var(--brand-200); border-radius: var(--radius-lg); background: var(--brand-50);
    }
    @media (max-width: 767px) { :host { padding: var(--space-3) var(--space-4); } }
  `,
  template: '<ng-content />'
})
export class MetricsComponent {}
