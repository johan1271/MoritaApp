import { Component, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { Option } from '../atoms/select.component';

/** Cambia lo que se ve (`line`) o elige entre pocas opciones (`segment`). */
@Component({
  selector: 'ui-tabs',
  standalone: true,
  styleUrl: './tabs.component.scss',
  template: `
    <div role="group" [class]="look()" [attr.aria-label]="ariaLabel() || null">
      @for (o of options(); track o.value) {
        <button type="button" [class.active]="o.value === value()" [attr.aria-pressed]="o.value === value()" (click)="valueChange.emit(o.value)">{{ o.label }}</button>
      }
    </div>
  `
})
export class TabsComponent<T extends string | number | boolean> {
  options = input.required<readonly Option<T>[]>();
  value = input.required<T>();
  look = input<'line' | 'segment'>('line');
  ariaLabel = input<string>('');
  valueChange = output<T>();
}

/** Pestañas que llevan a otra pantalla: el valor de cada opción es su ruta. */
@Component({
  selector: 'ui-nav-tabs',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  styleUrl: './tabs.component.scss',
  template: `
    <nav class="line" [attr.aria-label]="ariaLabel()">
      @for (o of options(); track o.value) {
        <a [routerLink]="o.value" routerLinkActive="active" ariaCurrentWhenActive="page">{{ o.label }}</a>
      }
    </nav>
  `
})
export class NavTabsComponent {
  options = input.required<readonly Option[]>();
  ariaLabel = input.required<string>();
}
