import { Component, computed, input } from '@angular/core';
import { CircleAlert, CircleCheck, Info, LucideAngularModule, TriangleAlert } from 'lucide-angular';

const ICONS = { bad: CircleAlert, warn: TriangleAlert, ok: CircleCheck, info: Info };

/** Aviso dentro de la pantalla. Por defecto es un error. */
@Component({
  selector: 'ui-notice',
  standalone: true,
  imports: [LucideAngularModule],
  host: { '[class]': 'tone()', '[attr.role]': "tone() === 'bad' ? 'alert' : 'status'" },
  styles: `
    :host {
      display: flex; gap: var(--space-2); align-items: flex-start; padding: var(--space-3); border: 1px solid; border-radius: var(--radius-md);
      font-size: var(--text-sm); overflow-wrap: anywhere;
    }
    :host(.bad) { background: var(--bad-bg); border-color: var(--bad-border); color: var(--bad-text); }
    :host(.warn) { background: var(--warn-bg); border-color: var(--warn-border); color: var(--warn-text); }
    :host(.ok) { background: var(--ok-bg); border-color: var(--ok-border); color: var(--ok-text); }
    :host(.info) { background: var(--info-bg); border-color: var(--info-border); color: var(--info-text); }
    i-lucide { display: inline-flex; margin-top: 2px; }
    div { min-width: 0; }
  `,
  template: `<i-lucide [img]="icon()" [size]="18"></i-lucide><div><ng-content /></div>`
})
export class NoticeComponent {
  tone = input<keyof typeof ICONS>('bad');
  icon = computed(() => ICONS[this.tone()]);
}
