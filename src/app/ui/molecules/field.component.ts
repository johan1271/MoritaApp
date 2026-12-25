import { Component, input } from '@angular/core';
import { AbstractControl } from '@angular/forms';
import { FIELD } from '../atoms/control';

/** Etiqueta, ayuda y error alrededor de un campo. Con `control` muestra el error solo. */
@Component({
  selector: 'ui-field',
  standalone: true,
  providers: [{ provide: FIELD, useExisting: FieldComponent }],
  styles: `
    :host { display: block; min-width: 0; }
    label > span { display: block; margin-bottom: var(--space-1); color: var(--neutral-700); font-size: var(--text-sm); font-weight: 550; }
    b { color: var(--bad-text); font-weight: 600; }
    small { display: block; margin-top: var(--space-1); color: var(--text-muted); font-size: var(--text-xs); }
    .error { color: var(--bad-text); font-weight: 550; }
  `,
  template: `
    <label>
      <span>{{ label() }}@if (required()) {<b aria-hidden="true"> *</b>}</span>
      <ng-content />
    </label>
    @if (message; as text) {
      <small class="error" role="alert">{{ text }}</small>
    } @else if (hint()) {
      <small>{{ hint() }}</small>
    }
  `
})
export class FieldComponent {
  label = input.required<string>();
  hint = input<string>('');
  required = input<boolean>(false);
  control = input<AbstractControl | null>(null);

  get message(): string {
    const control = this.control();
    if (!control?.errors || !control.touched) return '';
    const e = control.errors;
    if (e['required']) return 'Este campo es requerido';
    if (e['minlength']) return `Mínimo ${e['minlength'].requiredLength} caracteres`;
    if (e['maxlength']) return `Máximo ${e['maxlength'].requiredLength} caracteres`;
    if (e['min']) return `El valor mínimo es ${e['min'].min}`;
    if (e['max']) return `El valor máximo es ${e['max'].max}`;
    if (e['date']) return 'Escribe la fecha como dd/mm/aaaa';
    if (e['minDate']) return `Desde el ${e['minDate'].min}`;
    if (e['maxDate']) return `Hasta el ${e['maxDate'].max}`;
    if (e['email']) return 'Correo inválido';
    return 'Revisa este dato';
  }
}
