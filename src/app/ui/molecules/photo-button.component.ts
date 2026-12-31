import { Component, input, output } from '@angular/core';
import { LucideIconData } from 'lucide-angular';
import { ButtonComponent, ButtonVariant } from '../atoms/button.component';
import { photoProblem } from '../photo';

/** Botón que abre el selector de fotos. Entrega solo las que sirven y avisa por qué no las demás. */
@Component({
  selector: 'ui-photo-button',
  standalone: true,
  imports: [ButtonComponent],
  styles: 'input { display: none; }',
  template: `
    <ui-button [variant]="variant()" [label]="label()" [icon]="icon()" [ariaLabel]="ariaLabel()" [disabled]="disabled()" (clicked)="file.click()" />
    <input #file type="file" accept="image/jpeg,image/png,image/gif,image/webp" [multiple]="multiple()" (change)="read(file)" />
  `
})
export class PhotoButtonComponent {
  label = input<string>('');
  icon = input<LucideIconData | null>(null);
  variant = input<ButtonVariant>('secondary');
  ariaLabel = input<string>('');
  multiple = input<boolean>(false);
  disabled = input<boolean>(false);
  picked = output<File[]>();
  rejected = output<string>();

  read(field: HTMLInputElement) {
    const files = Array.from(field.files ?? []);
    // Para poder elegir otra vez el mismo archivo.
    field.value = '';
    const good = files.filter((f) => !photoProblem(f));
    const bad = files.filter((f) => photoProblem(f));
    if (good.length) this.picked.emit(good);
    this.rejected.emit(bad.map((f) => `${f.name}: ${photoProblem(f)}.`).join(' '));
  }
}
