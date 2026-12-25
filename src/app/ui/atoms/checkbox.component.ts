import { Component, effect, forwardRef, input, output, signal, untracked } from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { Check, LucideAngularModule } from 'lucide-angular';
import { ControlBase } from './control';

/** Casilla con su texto: `<ui-checkbox>Activo</ui-checkbox>`. */
@Component({
  selector: 'ui-checkbox',
  standalone: true,
  imports: [LucideAngularModule],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => CheckboxComponent), multi: true }],
  styles: `
    :host { display: inline-flex; align-items: center; min-height: 32px; }
    label { position: relative; display: inline-flex; align-items: center; gap: var(--space-2); font-size: var(--text-sm); color: var(--neutral-700); cursor: pointer; }
    input {
      appearance: none; flex: none; width: 20px; height: 20px; border: 1px solid var(--border-control); border-radius: var(--radius-sm);
      background: var(--surface); cursor: inherit; transition: background-color var(--fast), border-color var(--fast);
    }
    label:hover input:not(:disabled) { border-color: var(--brand-600); }
    input:checked { border-color: var(--action); background: var(--action); }
    i-lucide { position: absolute; left: 3px; display: inline-flex; color: var(--neutral-0); opacity: 0; pointer-events: none; }
    input:checked + i-lucide { opacity: 1; }
    label:has(:disabled) { opacity: 0.55; cursor: not-allowed; }
  `,
  template: `
    <label>
      <input type="checkbox" [checked]="current()" [disabled]="isDisabled()" [attr.aria-label]="ariaLabel() || null" (change)="toggle($event)" (blur)="onTouched()" />
      <i-lucide [img]="Check" [size]="14" [strokeWidth]="3"></i-lucide>
      <span><ng-content /></span>
    </label>
  `
})
export class CheckboxComponent extends ControlBase<boolean | null> {
  readonly Check = Check;

  checked = input<boolean | undefined>();
  checkedChange = output<boolean>();
  current = signal(false);

  constructor() {
    super();
    effect(() => {
      const checked = this.checked();
      if (checked !== undefined) untracked(() => this.current.set(checked));
    });
  }

  writeValue(value: boolean | null) {
    this.current.set(!!value);
  }

  toggle(event: Event) {
    const { checked } = event.target as HTMLInputElement;
    this.current.set(checked);
    this.onChange(checked);
    this.checkedChange.emit(checked);
  }
}
