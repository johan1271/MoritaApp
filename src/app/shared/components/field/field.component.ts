import { Component, input } from '@angular/core';
import { AbstractControl } from '@angular/forms';

/** Etiqueta y mensaje de error alrededor de un control nativo. */
@Component({
  selector: 'app-field',
  standalone: true,
  template: `
    <label class="field">
      <span class="field__label">{{ label() }}@if (required()) {<b aria-hidden="true"> *</b>}</span>
      <ng-content />
    </label>
    @if (message; as text) {
      <small class="field__error" role="alert">{{ text }}</small>
    } @else if (hint()) {
      <small class="field__hint">{{ hint() }}</small>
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
    if (e['email']) return 'Correo inválido';
    return 'Revisa este dato';
  }
}
