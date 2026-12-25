import { Component, ElementRef, computed, effect, forwardRef, input, output, signal, untracked, viewChild } from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { Check, ChevronDown, LucideAngularModule } from 'lucide-angular';
import { ControlBase } from './control';

export interface Option<T = string> {
  value: T;
  label: string;
}

/** Sin tildes ni mayúsculas, para buscar al teclear. */
const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
let nextId = 0;

/**
 * Lista para elegir una opción, con menú propio. Para «ninguna», agrega una opción con valor vacío.
 * El foco se queda en el campo; `aria-activedescendant` dice qué opción está marcada.
 */
@Component({
  selector: 'ui-select',
  standalone: true,
  imports: [LucideAngularModule],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => SelectComponent), multi: true }],
  styleUrls: ['./control.scss', './popover.scss', './select.component.scss'],
  template: `
    <button
      type="button" role="combobox" class="control" aria-haspopup="listbox" [attr.popovertarget]="id" [disabled]="isDisabled()"
      [style.anchor-name]="anchor" [attr.aria-label]="name()" [attr.aria-expanded]="open()" [attr.aria-controls]="id"
      [attr.aria-activedescendant]="open() && active() >= 0 ? id + '-' + active() : null"
      (keydown)="onKey($event)" (keyup.space)="$event.preventDefault()" (blur)="onTouched()"
    >
      <span class="value">
        <span class="longest" aria-hidden="true">{{ longest() }}</span>
        <span [class.empty]="!chosen()">{{ chosen()?.label ?? placeholder() }}</span>
      </span>
      <i-lucide [img]="ChevronDown" [size]="16"></i-lucide>
    </button>
    <!-- mousedown: el foco no sale del campo. click: dentro de la etiqueta de ui-field, volvería a abrir la lista. -->
    <div
      #menu popover class="popover menu" role="listbox" [id]="id" [style.position-anchor]="anchor" [attr.aria-label]="name()"
      (mousedown)="$event.preventDefault()" (click)="$event.preventDefault()" (beforetoggle)="onOpening($event)" (toggle)="onToggled($event)"
    >
      @if (open()) {
        @for (o of options(); track o.value; let i = $index) {
          <div
            class="option" role="option" [id]="id + '-' + i" [class.active]="i === active()" [attr.aria-selected]="o.value === current()"
            (pointermove)="active.set(i)" (click)="choose(i)"
          >
            {{ o.label }}
            @if (o.value === current()) {<i-lucide [img]="Check" [size]="16"></i-lucide>}
          </div>
        } @empty {
          <p class="none">No hay opciones.</p>
        }
      }
    </div>
  `
})
export class SelectComponent<T extends string | number> extends ControlBase<T | null> {
  readonly ChevronDown = ChevronDown;
  readonly Check = Check;
  readonly id = `lista-${++nextId}`;
  readonly anchor = `--${this.id}`;

  options = input.required<readonly Option<T>[]>();
  value = input<T | undefined>();
  /** Lo que se ve si no hay nada elegido. */
  placeholder = input<string>('Elegir');
  valueChange = output<T>();

  current = signal<T | null>(null);
  open = signal(false);
  /** La opción marcada, todavía sin elegir. */
  active = signal(-1);
  chosen = computed(() => this.options().find((o) => o.value === this.current()));
  longest = computed(() =>
    this.options().reduce((longest, { label }) => (label.length > longest.length ? label : longest), this.chosen() ? '' : this.placeholder()),
  );

  private menu = viewChild.required<ElementRef<HTMLElement>>('menu');
  private typed = '';
  private typedAt = 0;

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

  choose(index: number) {
    const option = this.options()[index];
    this.menu().nativeElement.hidePopover();
    if (!option || option.value === this.current()) return;
    this.current.set(option.value);
    this.onChange(option.value);
    this.valueChange.emit(option.value);
  }

  onOpening(event: Event) {
    if ((event as ToggleEvent).newState !== 'open') return;
    this.active.set(Math.max(0, this.options().findIndex((o) => o.value === this.current())));
    this.open.set(true);
  }

  onToggled(event: Event) {
    if ((event as ToggleEvent).newState === 'open') this.reveal(true);
    else this.open.set(false);
  }

  onKey(event: KeyboardEvent) {
    if (event.ctrlKey || event.metaKey || (event.altKey && !event.key.startsWith('Arrow'))) return;
    const { key } = event;
    const searching = event.timeStamp - this.typedAt < 700;
    if (key.length === 1 && (key !== ' ' || searching)) {
      event.preventDefault();
      this.search(key, searching, event.timeStamp);
      return;
    }
    if (!this.open()) {
      if (!['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(key)) return;
      event.preventDefault();
      this.menu().nativeElement.showPopover();
      return;
    }
    // Tab elige y sigue al próximo campo, como en la lista del navegador.
    if (key === 'Tab') return this.choose(this.active());
    if (key === 'Enter' || key === ' ') {
      event.preventDefault();
      return this.choose(this.active());
    }
    const last = this.options().length - 1;
    const moves: Record<string, number> = {
      ArrowDown: this.active() + 1, ArrowUp: this.active() - 1, PageDown: this.active() + 8, PageUp: this.active() - 8, Home: 0, End: last,
    };
    if (!(key in moves)) return;
    event.preventDefault();
    this.mark(Math.min(last, Math.max(0, moves[key])));
  }

  /** Va a la opción que empieza por lo tecleado; repetir una letra pasa a la siguiente. */
  private search(key: string, searching: boolean, now: number) {
    const letter = plain(key);
    const repeated = searching && this.typed === letter;
    this.typed = searching && !repeated ? this.typed + letter : letter;
    this.typedAt = now;
    if (!this.open()) this.menu().nativeElement.showPopover();
    const options = this.options();
    const from = this.typed.length === 1 ? this.active() + 1 : this.active();
    for (let i = 0; i < options.length; i++) {
      const index = (from + i) % options.length;
      if (plain(options[index].label).startsWith(this.typed)) return this.mark(index);
    }
  }

  private mark(index: number) {
    this.active.set(index);
    this.reveal();
  }

  /** Mueve solo la lista; `scrollIntoView` también movería la página. */
  private reveal(center = false) {
    const menu = this.menu().nativeElement;
    const option = menu.querySelectorAll<HTMLElement>('[role=option]')[this.active()];
    if (!option) return;
    const top = option.offsetTop;
    const bottom = top + option.offsetHeight;
    if (center) menu.scrollTop = (top + bottom - menu.clientHeight) / 2;
    else if (top < menu.scrollTop) menu.scrollTop = top - 4;
    else if (bottom > menu.scrollTop + menu.clientHeight) menu.scrollTop = bottom - menu.clientHeight + 4;
  }
}
