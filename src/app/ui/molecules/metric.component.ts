import { Component, input } from '@angular/core';

/** Una cifra con su nombre. Va dentro de `ui-metrics`. */
@Component({
  selector: 'ui-metric',
  standalone: true,
  host: { '[class]': 'tone()' },
  styles: `
    :host { display: block; min-width: 0; }
    span, small { display: block; color: var(--text-soft); font-size: var(--text-sm); }
    small { color: var(--text-muted); font-size: var(--text-xs); }
    strong { display: block; font-size: var(--text-xl); font-weight: 650; line-height: 1.35; font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
    :host(.bad) strong { color: var(--bad-text); }
    :host(.warn) strong { color: var(--warn-text); }
  `,
  template: `<span>{{ label() }}</span><strong>{{ value() }}</strong>@if (hint()) {<small>{{ hint() }}</small>}`
})
export class MetricComponent {
  label = input.required<string>();
  value = input.required<string | number>();
  hint = input<string>('');
  tone = input<'neutral' | 'warn' | 'bad'>('neutral');
}
