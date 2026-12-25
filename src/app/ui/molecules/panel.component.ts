import { Component, input } from '@angular/core';

/** Sección de una pantalla. Lo que lleve `panelActions` queda a la derecha del título. */
@Component({
  selector: 'ui-panel',
  standalone: true,
  styles: `
    :host {
      display: flex; flex-direction: column; gap: var(--space-4); min-width: 0; padding: var(--space-5);
      border: 1px solid var(--border); border-radius: var(--radius-lg); background: var(--surface);
    }
    header { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: var(--space-2) var(--space-4); }
    h2 { font-size: var(--text-lg); }
    p { color: var(--text-muted); font-size: var(--text-sm); }
    @media (max-width: 767px) { :host { padding: var(--space-4); } }
  `,
  template: `
    @if (heading()) {
      <header>
        <div><h2>{{ heading() }}</h2>@if (hint()) {<p>{{ hint() }}</p>}</div>
        <ng-content select="[panelActions]" />
      </header>
    }
    <ng-content />
  `
})
export class PanelComponent {
  heading = input<string>('');
  hint = input<string>('');
}
