import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ArrowLeft, LucideAngularModule } from 'lucide-angular';

/** Una pantalla: título, acciones a la derecha (`pageActions`), dato bajo el título (`pageInfo`) y contenido. */
@Component({
  selector: 'ui-page',
  standalone: true,
  imports: [RouterLink, LucideAngularModule],
  styles: `
    :host { display: flex; flex-direction: column; gap: var(--space-5); max-width: 1360px; margin: 0 auto; padding: var(--space-6); }
    header { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-end; gap: var(--space-3) var(--space-5); }
    h1 { font-size: var(--text-2xl); letter-spacing: -0.015em; overflow-wrap: anywhere; }
    a { display: inline-flex; align-items: center; gap: var(--space-1); margin-bottom: var(--space-1); border-radius: var(--radius-sm); color: var(--text-link); font-size: var(--text-sm); font-weight: 600; text-decoration: none; }
    a:hover { text-decoration: underline; text-underline-offset: 3px; }
    i-lucide { display: inline-flex; }
    @media (max-width: 767px) { :host { padding: var(--space-4); gap: var(--space-4); } }
  `,
  template: `
    <header>
      <div>
        @if (back(); as b) {<a [routerLink]="b.to"><i-lucide [img]="ArrowLeft" [size]="16"></i-lucide>{{ b.label }}</a>}
        <h1>{{ heading() }}</h1>
        <ng-content select="[pageInfo]" />
      </div>
      <ng-content select="[pageActions]" />
    </header>
    <ng-content />
  `
})
export class PageComponent {
  readonly ArrowLeft = ArrowLeft;
  heading = input.required<string>();
  back = input<{ to: string | string[]; label: string } | null>(null);
}
