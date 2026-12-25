import { Component, computed, input, output } from '@angular/core';
import { LoaderCircle, LucideAngularModule, LucideIconData } from 'lucide-angular';

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost' | 'link' | 'link-danger';

/** El único botón de la app. Sin texto, solo ícono: necesita `ariaLabel`. */
@Component({
  selector: 'ui-button',
  standalone: true,
  imports: [LucideAngularModule],
  styleUrl: './button.component.scss',
  host: { '[class.full]': 'fullWidth()' },
  template: `
    <button
      [type]="type()"
      [class]="'button ' + variant() + ' ' + size()"
      [class.icon-only]="iconOnly()"
      [disabled]="disabled() || loading()"
      [attr.aria-label]="ariaLabel() || null"
      [attr.title]="iconOnly() ? ariaLabel() : null"
      [attr.aria-busy]="loading() || null"
      (click)="clicked.emit()"
    >
      @if (loading()) {
        <i-lucide class="spin" [img]="LoaderCircle" [size]="iconSize()"></i-lucide>
      } @else if (icon()) {
        <i-lucide [img]="icon()!" [size]="iconSize()"></i-lucide>
      }
      @if (label()) {<span>{{ label() }}</span>}
      <ng-content />
    </button>
  `
})
export class ButtonComponent {
  readonly LoaderCircle = LoaderCircle;

  label = input<string>('');
  icon = input<LucideIconData | null>(null);
  variant = input<ButtonVariant>('primary');
  size = input<'sm' | 'md' | 'lg'>('md');
  type = input<'button' | 'submit'>('button');
  loading = input<boolean>(false);
  disabled = input<boolean>(false);
  fullWidth = input<boolean>(false);
  ariaLabel = input<string>('');
  clicked = output<void>();

  /** Ícono sin texto: queda cuadrado. */
  iconOnly = computed(() => !!this.icon() && !this.label());
  iconSize = computed(() => (this.size() === 'lg' ? 20 : 18));
}
