import { Component } from '@angular/core';

/** Enlace dentro de la app: `<a uiLink routerLink="…">`. */
@Component({
  selector: 'a[uiLink]',
  standalone: true,
  styles: `
    :host { color: var(--text-link); font-weight: 600; text-decoration: none; border-radius: var(--radius-sm); }
    :host(:hover) { text-decoration: underline; text-underline-offset: 3px; }
  `,
  template: '<ng-content />'
})
export class LinkComponent {}
