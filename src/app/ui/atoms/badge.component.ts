import { Component, input } from '@angular/core';

export type Tone = 'neutral' | 'ok' | 'warn' | 'bad' | 'info';

/** Estado o categoría en una o dos palabras. */
@Component({
  selector: 'ui-badge',
  standalone: true,
  host: { '[class]': 'tone()' },
  styles: `
    :host {
      display: inline-flex; align-items: center; gap: var(--space-1); padding: 2px 10px; border-radius: var(--radius-full);
      background: var(--neutral-100); color: var(--neutral-700); font-size: var(--text-xs); font-weight: 600; line-height: 1.5; white-space: nowrap;
    }
    :host(.ok) { background: var(--ok-bg); color: var(--ok-text); }
    :host(.warn) { background: var(--warn-bg); color: var(--warn-text); }
    :host(.bad) { background: var(--bad-bg); color: var(--bad-text); }
    :host(.info) { background: var(--info-bg); color: var(--info-text); }
  `,
  template: '<ng-content />'
})
export class BadgeComponent {
  tone = input<Tone>('neutral');
}
