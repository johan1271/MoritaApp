import { Component, input } from '@angular/core';

/** Detalle que se abre al tocar su título. */
@Component({
  selector: 'ui-disclosure',
  standalone: true,
  styles: `
    summary { width: fit-content; border-radius: var(--radius-sm); color: var(--text-link); font-size: var(--text-sm); font-weight: 600; cursor: pointer; }
    summary:hover { text-decoration: underline; text-underline-offset: 3px; }
    details[open] summary { margin-bottom: var(--space-3); }
  `,
  template: '<details><summary>{{ label() }}</summary><ng-content /></details>'
})
export class DisclosureComponent {
  label = input.required<string>();
}
