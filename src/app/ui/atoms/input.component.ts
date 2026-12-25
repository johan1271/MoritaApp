import { Component, effect, forwardRef, input, output, signal, untracked } from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { Eye, EyeOff, LucideAngularModule } from 'lucide-angular';
import { TextControl } from './text-control';

/** Campo de texto, correo, teléfono, fecha o contraseña. Con `rows` es de varias líneas. */
@Component({
  selector: 'ui-input',
  standalone: true,
  imports: [LucideAngularModule],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => InputComponent), multi: true }],
  styleUrl: './control.scss',
  styles: `
    .password { position: relative; }
    .password .control { padding-right: 44px; }
    .password button {
      position: absolute; inset: 4px 4px 4px auto; width: 36px; display: grid; place-items: center;
      border: 0; border-radius: var(--radius-sm); background: none; color: var(--text-soft); cursor: pointer;
    }
    .password button:hover { background: var(--brand-100); color: var(--brand-800); }
    i-lucide { display: inline-flex; }
  `,
  template: `
    @if (rows()) {
      <textarea
        #field
        class="control" [rows]="rows()" [value]="text()" [disabled]="isDisabled()" [placeholder]="placeholder()"
        [attr.maxlength]="maxlength()" [attr.aria-label]="ariaLabel() || null"
        (input)="write($event)" (change)="committed.emit(field.value)" (blur)="leave()"
      ></textarea>
    } @else {
      <div [class.password]="type() === 'password'">
        <input
          #field
          class="control" [type]="type() === 'password' && visible() ? 'text' : type()" [value]="text()" [disabled]="isDisabled()"
          [placeholder]="placeholder()" [attr.maxlength]="maxlength()" [attr.min]="min()" [attr.autocomplete]="autocomplete()"
          [attr.aria-label]="ariaLabel() || null"
          (input)="write($event)" (change)="committed.emit(field.value)" (blur)="leave()"
        />
        @if (type() === 'password') {
          <button type="button" [attr.aria-label]="visible() ? 'Ocultar contraseña' : 'Mostrar contraseña'" (click)="visible.set(!visible())">
            <i-lucide [img]="visible() ? EyeOff : Eye" [size]="18"></i-lucide>
          </button>
        }
      </div>
    }
  `
})
export class InputComponent extends TextControl<string | null> {
  readonly Eye = Eye;
  readonly EyeOff = EyeOff;

  type = input<'text' | 'email' | 'tel' | 'url' | 'password' | 'search' | 'date'>('text');
  value = input<string | undefined>();
  placeholder = input<string>('');
  rows = input<number>(0);
  maxlength = input<number | string | null>(null);
  /** Fecha más temprana, en los de tipo fecha. */
  min = input<string | null>(null);
  autocomplete = input<string | null>(null);
  /** Con cada tecla. */
  valueChange = output<string>();
  /** Al terminar de escribir. */
  committed = output<string>();

  visible = signal(false);

  constructor() {
    super();
    effect(() => {
      const value = this.value();
      if (value !== undefined) untracked(() => this.show(value));
    });
  }

  writeValue(value: string | null) {
    this.show(value ?? '');
  }

  leave() {
    this.onTouched();
    this.resync(() => {
      const value = this.value();
      if (value !== undefined) this.show(value);
    });
  }

  write(event: Event) {
    const value = (event.target as HTMLInputElement).value;
    this.onChange(value);
    this.valueChange.emit(value);
  }
}
