import {
  Component, ElementRef, Injector, afterNextRender, computed, effect, forwardRef, inject, input, output, signal, untracked, viewChild,
} from '@angular/core';
import { AbstractControl, NG_VALIDATORS, NG_VALUE_ACCESSOR, ValidationErrors, Validator } from '@angular/forms';
import { Calendar, ChevronLeft, ChevronRight, LucideAngularModule } from 'lucide-angular';
import { ButtonComponent } from '../atoms/button.component';
import { SelectComponent } from '../atoms/select.component';
import { TextControl } from '../atoms/text-control';
import { addDays, addMonths, formatDate, longDate, maskDate, parseDate, todayIso, weekday } from './date-value';
import { FieldComponent } from './field.component';

const DAYS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const MONTHS = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
let nextId = 0;

/**
 * Fecha: se escribe como dd/mm/aaaa o se elige en el calendario. Entrega AAAA-MM-DD, o '' si está vacía,
 * como el `<input type="date">` del navegador.
 */
@Component({
  selector: 'ui-date',
  standalone: true,
  imports: [ButtonComponent, LucideAngularModule, SelectComponent],
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => DateComponent), multi: true },
    { provide: NG_VALIDATORS, useExisting: forwardRef(() => DateComponent), multi: true },
  ],
  styleUrls: ['../atoms/control.scss', './date.component.scss'],
  template: `
    <div class="date" [style.anchor-name]="anchor">
      <input
        #field
        class="control" type="text" inputmode="numeric" autocomplete="off" size="10" maxlength="10" [value]="text()" [disabled]="isDisabled()"
        [placeholder]="placeholder()" [attr.aria-label]="label()"
        (input)="write()" (change)="commit()" (blur)="onTouched()" (keydown.arrowdown)="openCalendar($event)"
      />
      <button
        type="button" class="open" aria-haspopup="dialog" [attr.popovertarget]="id" [disabled]="isDisabled()"
        [attr.aria-label]="'Abrir calendario' + (label() ? ': ' + label() : '')"
      ><i-lucide [img]="Calendar" [size]="18"></i-lucide></button>
    </div>
    <!-- preventDefault: dentro de la etiqueta de ui-field, un clic en el calendario pasaría el foco al campo. -->
    <div
      #popup popover class="calendar" role="dialog" aria-label="Calendario" [id]="id" [style.position-anchor]="anchor"
      (click)="$event.preventDefault()" (beforetoggle)="onOpening($event)" (toggle)="onToggled($event)"
    >
      @if (open()) {
        <div class="month">
          <ui-button variant="ghost" size="sm" ariaLabel="Mes anterior" [icon]="Previous" [disabled]="!canMove(-1)" (clicked)="move(-1)" />
          <ui-select ariaLabel="Mes" [options]="months" [value]="month()" (valueChange)="move($event - month())" />
          <ui-select ariaLabel="Año" [options]="years()" [value]="year()" (valueChange)="move(($event - year()) * 12)" />
          <ui-button variant="ghost" size="sm" ariaLabel="Mes siguiente" [icon]="Next" [disabled]="!canMove(1)" (clicked)="move(1)" />
        </div>
        <table role="grid" [attr.aria-label]="months[month()].label + ' de ' + year()" (keydown)="onKey($event)">
          <thead>
            <tr>@for (d of weekdays(); track d) {<th scope="col" [attr.aria-label]="d">{{ d.slice(0, 2) }}</th>}</tr>
          </thead>
          <tbody>
            @for (week of weeks(); track week[0]) {
              <tr>
                @for (day of week; track day) {
                  <td role="gridcell" [attr.aria-selected]="day === selected()">
                    <button
                      type="button" [class.other]="day.slice(0, 7) !== cursor().slice(0, 7)" [class.today]="day === today()"
                      [class.chosen]="day === selected()" [disabled]="!allowed(day)" [tabIndex]="day === cursor() ? 0 : -1"
                      [attr.aria-label]="describe(day)" [attr.aria-current]="day === today() ? 'date' : null" (click)="pick(day)"
                    >{{ +day.slice(8) }}</button>
                  </td>
                }
              </tr>
            }
          </tbody>
        </table>
        <footer>
          @if (clearable()) {<ui-button variant="link" size="sm" label="Borrar" (clicked)="pick('')" />} @else {<span></span>}
          <ui-button variant="link" size="sm" label="Hoy" [disabled]="!allowed(today())" (clicked)="pick(today())" />
        </footer>
      }
    </div>
  `
})
export class DateComponent extends TextControl<string | null> implements Validator {
  readonly Calendar = Calendar;
  readonly Previous = ChevronLeft;
  readonly Next = ChevronRight;
  readonly id = `fecha-${++nextId}`;
  readonly anchor = `--${this.id}`;
  readonly months = MONTHS.map((label, value) => ({ value, label }));
  readonly describe = longDate;

  value = input<string | null | undefined>();
  placeholder = input<string>('dd/mm/aaaa');
  /** Primera y última fecha que se pueden elegir, como AAAA-MM-DD. */
  min = input<string | null>(null);
  max = input<string | null>(null);
  /** Con `false` no se puede dejar vacía: si se borra, vuelve la que estaba. */
  clearable = input<boolean>(true);
  /** Primer día de la semana: 1 = lunes, 0 = domingo. */
  weekStart = input<0 | 1>(1);
  /** Con cada fecha completa que se escribe o se elige. */
  valueChange = output<string>();
  /** Al elegir en el calendario o al terminar de escribir. */
  committed = output<string>();

  open = signal(false);
  today = signal(todayIso());
  selected = signal('');
  /** El día con el foco; decide el mes que se ve. */
  cursor = signal(todayIso());
  year = computed(() => Number(this.cursor().slice(0, 4)));
  month = computed(() => Number(this.cursor().slice(5, 7)) - 1);
  weekdays = computed(() => DAYS.map((_, i) => DAYS[(i + this.weekStart()) % 7]));
  years = computed(() => {
    const first = Number((this.min() ?? '1920').slice(0, 4));
    const last = Number((this.max() ?? `${Number(this.today().slice(0, 4)) + 20}`).slice(0, 4));
    // La fecha que ya estaba puede quedar por fuera.
    const from = Math.min(first, this.year());
    return Array.from({ length: Math.max(last, this.year()) - from + 1 }, (_, i) => ({ value: from + i, label: String(from + i) }));
  });
  /** Siempre seis semanas: así el calendario no cambia de alto. */
  weeks = computed(() => {
    const first = `${this.cursor().slice(0, 8)}01`;
    const start = addDays(first, -((weekday(first) - this.weekStart() + 7) % 7));
    return Array.from({ length: 6 }, (_, w) => Array.from({ length: 7 }, (_, d) => addDays(start, w * 7 + d)));
  });

  private parent = inject(FieldComponent, { optional: true });
  label = computed(() => this.ariaLabel() || this.parent?.label() || null);
  private host = inject<ElementRef<HTMLElement>>(ElementRef);
  private popup = viewChild.required<ElementRef<HTMLElement>>('popup');
  private viewInjector = inject(Injector);

  constructor() {
    super();
    effect(() => {
      const value = this.value();
      if (value !== undefined) untracked(() => this.writeValue(value));
    });
  }

  writeValue(value: string | null) {
    this.selected.set(value ?? '');
    this.show(formatDate(value ?? ''));
  }

  allowed(day: string) {
    const [min, max] = [this.min(), this.max()];
    return (!min || day >= min) && (!max || day <= max);
  }

  validate({ value }: AbstractControl): ValidationErrors | null {
    if (!value) return this.text() ? { date: true } : null;
    const [min, max] = [this.min(), this.max()];
    if (min && value < min) return { minDate: { min: formatDate(min) } };
    if (max && value > max) return { maxDate: { max: formatDate(max) } };
    return null;
  }

  write() {
    const input = this.input;
    // Las barras se ponen solo al escribir al final, para no mover el cursor al corregir en la mitad.
    const text = input.selectionStart === input.value.length ? maskDate(input.value) : input.value;
    this.show(text);
    const date = parseDate(text);
    if (date === this.selected() && date) return;
    this.selected.set(date);
    this.onChange(date);
    if (date || !text) this.valueChange.emit(date);
  }

  commit() {
    const text = this.input.value;
    const date = parseDate(text, true);
    const value = this.value();
    // Sin formulario no hay dónde mostrar el error: vuelve la fecha que estaba.
    const rejected = value !== undefined && (date ? !this.allowed(date) : !!text || !this.clearable());
    if (rejected) this.writeValue(value);
    else if (date || !text) this.set(date);
  }

  pick(day: string) {
    this.valueChange.emit(day);
    this.set(day);
    this.popup().nativeElement.hidePopover();
  }

  private set(date: string) {
    this.writeValue(date);
    this.onChange(date);
    this.committed.emit(date);
    this.resync(() => {
      const value = this.value();
      if (value !== undefined) this.writeValue(value);
    });
  }

  openCalendar(event: Event) {
    event.preventDefault();
    this.popup().nativeElement.showPopover();
  }

  onOpening(event: Event) {
    if ((event as ToggleEvent).newState !== 'open') return;
    this.today.set(todayIso());
    this.cursor.set(this.clamp(this.selected() || this.today()));
    this.open.set(true);
  }

  /** Se vacía ya cerrado: si no, el navegador no alcanza a devolver el foco a donde estaba. */
  onToggled(event: Event) {
    if ((event as ToggleEvent).newState === 'open') return this.focusDay();
    this.open.set(false);
    this.onTouched();
  }

  canMove(months: number) {
    const month = addMonths(`${this.cursor().slice(0, 8)}01`, months).slice(0, 7);
    return months < 0 ? month >= (this.min() ?? '1900').slice(0, 7) : month <= (this.max() ?? '9999').slice(0, 7);
  }

  move(months: number) {
    this.cursor.set(this.clamp(addMonths(this.cursor(), months)));
  }

  onKey(event: KeyboardEvent) {
    const day = this.cursor();
    const column = (weekday(day) - this.weekStart() + 7) % 7;
    const next: Record<string, () => string> = {
      ArrowLeft: () => addDays(day, -1),
      ArrowRight: () => addDays(day, 1),
      ArrowUp: () => addDays(day, -7),
      ArrowDown: () => addDays(day, 7),
      Home: () => addDays(day, -column),
      End: () => addDays(day, 6 - column),
      PageUp: () => addMonths(day, event.shiftKey ? -12 : -1),
      PageDown: () => addMonths(day, event.shiftKey ? 12 : 1),
    };
    if (!next[event.key]) return;
    event.preventDefault();
    this.cursor.set(this.clamp(next[event.key]()));
    afterNextRender(() => this.focusDay(), { injector: this.viewInjector });
  }

  private focusDay() {
    if (this.open()) this.host.nativeElement.querySelector<HTMLElement>('td [tabindex="0"]')?.focus();
  }

  private clamp(day: string) {
    const [min, max] = [this.min(), this.max()];
    if (max && day > max) return max;
    return min && day < min ? min : day;
  }
  private get input() {
    return this.host.nativeElement.querySelector('input')!;
  }
}
