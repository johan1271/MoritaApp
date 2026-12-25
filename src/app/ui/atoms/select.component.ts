import { Component, effect, forwardRef, input, output, signal, untracked } from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { ChevronDown, LucideAngularModule } from 'lucide-angular';
import { ControlBase } from './control';

export interface Option<T = string> {
  value: T;
  label: string;
}

/** Lista para elegir una opción. Para «ninguna», agrega una opción con valor vacío. */
@Component({
  selector: 'ui-select',
  standalone: true,
  imports: [LucideAngularModule],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => SelectComponent), multi: true }],
  styleUrl: './control.scss',
  styles: `
    .select { position: relative; }
    .control { appearance: none; padding-right: 36px; text-overflow: ellipsis; cursor: pointer; }
    i-lucide { position: absolute; right: 10px; top: 50%; display: inline-flex; transform: translateY(-50%); color: var(--text-soft); pointer-events: none; }
  `,
  template: `
    <div class="select">
      <select class="control" [disabled]="isDisabled()" [attr.aria-label]="ariaLabel() || null" (change)="choose($event)" (blur)="onTouched()">
        @for (o of options(); track o.value; let i = $index) {
          <option [value]="i" [selected]="o.value === current()">{{ o.label }}</option>
        }
      </select>
      <i-lucide [img]="ChevronDown" [size]="16"></i-lucide>
    </div>
  `
})
export class SelectComponent<T extends string | number> extends ControlBase<T | null> {
  readonly ChevronDown = ChevronDown;

  options = input.required<readonly Option<T>[]>();
  value = input<T | undefined>();
  valueChange = output<T>();

  current = signal<T | null>(null);

  constructor() {
    super();
    effect(() => {
      const value = this.value();
      if (value !== undefined) untracked(() => this.current.set(value));
    });
  }

  writeValue(value: T | null) {
    this.current.set(value);
  }

  choose(event: Event) {
    const { value } = this.options()[(event.target as HTMLSelectElement).selectedIndex];
    this.current.set(value);
    this.onChange(value);
    this.valueChange.emit(value);
  }
}
