import { Component, effect, forwardRef, input, output, untracked } from '@angular/core';
import { AbstractControl, NG_VALIDATORS, NG_VALUE_ACCESSOR, ValidationErrors, Validator } from '@angular/forms';
import { TextControl } from './text-control';

/** Campo de número: entrega un número, o null si está vacío. */
@Component({
  selector: 'ui-number',
  standalone: true,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => NumberInputComponent), multi: true },
    { provide: NG_VALIDATORS, useExisting: forwardRef(() => NumberInputComponent), multi: true },
  ],
  styleUrl: './control.scss',
  styles: '.control { font-variant-numeric: tabular-nums; min-width: 84px; }',
  template: `
    <input
      #field
      class="control" type="number" inputmode="decimal" [value]="text()" [disabled]="isDisabled()" [placeholder]="placeholder()"
      [attr.min]="min()" [attr.max]="max()" [attr.step]="step()" [attr.aria-label]="ariaLabel() || null"
      (input)="write($event)" (change)="commit()" (blur)="onTouched()"
    />
  `
})
export class NumberInputComponent extends TextControl<number | null> implements Validator {
  value = input<number | null | undefined>();
  placeholder = input<string>('');
  min = input<number | null>(0);
  max = input<number | null>(null);
  step = input<number | 'any'>('any');
  /** Con cada tecla. */
  valueChange = output<number | null>();
  /** Al terminar de escribir. Si la pantalla corrige el valor, el campo muestra el corregido. */
  committed = output<number | null>();

  /** Lo último escrito o recibido. */
  private current: number | null = null;
  private typing = false;

  constructor() {
    super();
    effect(() => {
      const value = this.value();
      if (value === undefined) return;
      // Borrar el campo vale 0 en algunas pantallas: el 0 aparece al salir, no mientras se escribe.
      if (value !== (this.typing ? (this.current ?? 0) : this.current)) untracked(() => this.writeValue(value));
    });
  }

  writeValue(value: number | null) {
    this.current = value ?? null;
    this.show(this.current === null ? '' : String(this.current));
  }

  validate({ value }: AbstractControl): ValidationErrors | null {
    if (value === null || value === undefined || value === '') return null;
    const [min, max] = [this.min(), this.max()];
    if (min !== null && Number(value) < min) return { min: { min, actual: value } };
    if (max !== null && Number(value) > max) return { max: { max, actual: value } };
    return null;
  }

  write(event: Event) {
    const { value } = event.target as HTMLInputElement;
    this.typing = true;
    this.current = value === '' ? null : Number(value);
    this.onChange(this.current);
    this.valueChange.emit(this.current);
  }

  commit() {
    this.typing = false;
    this.committed.emit(this.current);
    this.resync(() => {
      const value = this.value();
      if (value !== undefined) this.writeValue(value);
    });
  }
}
