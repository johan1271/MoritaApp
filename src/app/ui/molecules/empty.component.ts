import { Component, input } from '@angular/core';
import { LucideAngularModule, LucideIconData, PackageOpen } from 'lucide-angular';

/** Lo que se ve cuando no hay datos. Adentro puede ir el botón para agregar el primero. */
@Component({
  selector: 'ui-empty',
  standalone: true,
  imports: [LucideAngularModule],
  styles: `
    :host { display: flex; flex-direction: column; align-items: center; gap: var(--space-2); padding: var(--space-6) var(--space-4); text-align: center; font-size: var(--text-sm); color: var(--text-soft); }
    i-lucide { display: inline-flex; color: var(--brand-600); }
    p { max-width: 45ch; text-wrap: pretty; }
  `,
  template: `<i-lucide [img]="icon()" [size]="28" [strokeWidth]="1.75"></i-lucide><p>{{ text() }}</p><ng-content />`
})
export class EmptyComponent {
  text = input.required<string>();
  icon = input<LucideIconData>(PackageOpen);
}
