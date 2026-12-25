import { Component, input, output } from '@angular/core';
import { ImageIcon, LucideAngularModule } from 'lucide-angular';

/** Foto pequeña de una lista, o un ícono si no hay. Con `zoom`, al tocarla avisa para verla en grande. */
@Component({
  selector: 'ui-thumbnail',
  standalone: true,
  imports: [LucideAngularModule],
  styles: `
    :host { display: block; flex: none; width: 44px; height: 44px; }
    img, button, span { display: grid; place-items: center; width: 100%; height: 100%; border: 0; border-radius: var(--radius-md); }
    img { object-fit: cover; }
    button { padding: 0; background: none; cursor: zoom-in; }
    span { background: var(--brand-100); color: var(--brand-700); }
    i-lucide { display: inline-flex; }
  `,
  template: `
    @if (!src()) {
      <span><i-lucide [img]="ImageIcon" [size]="18"></i-lucide></span>
    } @else if (zoom()) {
      <button type="button" [attr.aria-label]="'Ver la foto de ' + alt()" (click)="opened.emit()"><img [src]="src()" alt="" loading="lazy" /></button>
    } @else {
      <img [src]="src()" [alt]="alt()" loading="lazy" />
    }
  `
})
export class ThumbnailComponent {
  readonly ImageIcon = ImageIcon;
  src = input<string | null | undefined>('');
  alt = input<string>('');
  zoom = input<boolean>(false);
  opened = output<void>();
}
