import { Component, input, output } from '@angular/core';
import { LucideAngularModule, Search, X } from 'lucide-angular';

/** Buscador con lupa y botón para limpiar. */
@Component({
  selector: 'ui-search-box',
  standalone: true,
  imports: [LucideAngularModule],
  styleUrl: '../atoms/control.scss',
  styles: `
    :host { position: relative; }
    i-lucide { display: inline-flex; }
    .icon { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: var(--text-muted); pointer-events: none; }
    .control { padding: 0 44px 0 38px; }
    .control::-webkit-search-cancel-button { display: none; }
    button {
      position: absolute; inset: 4px 4px 4px auto; width: 36px; display: grid; place-items: center;
      border: 0; border-radius: var(--radius-sm); background: none; color: var(--text-soft); cursor: pointer;
    }
    button:hover { background: var(--brand-100); color: var(--brand-800); }
  `,
  template: `
    <i-lucide class="icon" [img]="Search" [size]="18"></i-lucide>
    <input
      class="control" type="search" autocomplete="off" [value]="value()" [placeholder]="placeholder()" [attr.aria-label]="ariaLabel() || placeholder()"
      (input)="searchChange.emit($any($event.target).value)"
    />
    @if (value()) {
      <button type="button" aria-label="Limpiar la búsqueda" (click)="searchChange.emit('')"><i-lucide [img]="X" [size]="16"></i-lucide></button>
    }
  `
})
export class SearchBoxComponent {
  readonly Search = Search;
  readonly X = X;
  placeholder = input<string>('Buscar');
  ariaLabel = input<string>('');
  value = input<string>('');
  searchChange = output<string>();
}
