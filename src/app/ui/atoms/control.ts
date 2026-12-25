import { Directive, InjectionToken, Signal, computed, inject, input, signal } from '@angular/core';
import { ControlValueAccessor } from '@angular/forms';

/** El `ui-field` que rodea al campo, para tomar su etiqueta. */
export const FIELD = new InjectionToken<{ label: Signal<string> }>('ui-field');

/** Lo común de los campos: sirven en formularios reactivos, con ngModel o con `[value]` y `(valueChange)`. */
@Directive()
export abstract class ControlBase<T> implements ControlValueAccessor {
  disabled = input<boolean>(false);
  /** Obligatorio si el campo no va dentro de un `ui-field`. */
  ariaLabel = input<string>('');

  private parent = inject(FIELD, { optional: true });
  /** Cómo se llama el campo, para lectores de pantalla. */
  name = computed(() => this.ariaLabel() || this.parent?.label() || null);

  private formDisabled = signal(false);
  isDisabled = computed(() => this.disabled() || this.formDisabled());

  protected onChange: (value: T) => void = () => {};
  protected onTouched: () => void = () => {};

  abstract writeValue(value: T): void;

  registerOnChange(fn: (value: T) => void) {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void) {
    this.onTouched = fn;
  }
  setDisabledState(disabled: boolean) {
    this.formDisabled.set(disabled);
  }
}
