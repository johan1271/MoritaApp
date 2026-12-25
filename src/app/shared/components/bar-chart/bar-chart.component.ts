import { Component, computed, input, signal } from '@angular/core';

export interface BarPoint {
  /** Corto, para el eje. */
  label: string;
  /** Completo, para el detalle. */
  title: string;
  value: number;
}

/** Hasta cinco marcas redondas que cubren todos los valores y el cero. */
export function niceTicks(values: number[]): number[] {
  const max = Math.max(0, ...values);
  const min = Math.min(0, ...values);
  const raw = (max - min || 1) / 4;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((s) => s >= raw)!;
  const ticks: number[] = [];
  for (let t = Math.floor(min / step); t <= Math.ceil(max / step); t++) ticks.push(t * step);
  return ticks;
}

/** Barras de una sola serie, también con valores negativos. La tabla de respaldo la pone la pantalla. */
@Component({
  selector: 'app-bar-chart',
  standalone: true,
  styles: `
    :host { display: block; }
    .plot { position: relative; height: 240px; margin: 28px 0 24px 64px; }
    .grid { position: absolute; left: 0; right: 0; border-top: 1px solid var(--neutral-200); }
    .grid.zero { border-color: var(--neutral-400); }
    .grid span { position: absolute; right: 100%; padding-right: 8px; transform: translateY(-50%); color: var(--text-muted); font-size: var(--text-xs); white-space: nowrap; }
    .bars { position: absolute; inset: 0; display: flex; }
    .slot { position: relative; flex: 1; min-width: 0; }
    .slot:hover { background: var(--neutral-100); }
    .bar { position: absolute; left: 1px; right: 1px; max-width: 24px; margin: 0 auto; background: var(--brand-600); border-radius: 4px 4px 0 0; }
    .bar.negative { border-radius: 0 0 4px 4px; }
    .slot:hover .bar { background: var(--brand-700); }
    .label { position: absolute; top: calc(100% + 6px); left: 50%; transform: translateX(-50%); color: var(--text-muted); font-size: var(--text-xs); white-space: nowrap; }
    .tooltip { position: absolute; bottom: calc(100% + 4px); padding: 4px 10px; border-radius: var(--radius-sm); background: var(--neutral-900); color: #fff; font-size: var(--text-xs); white-space: nowrap; pointer-events: none; }
  `,
  template: `
    <div class="plot" role="img" [attr.aria-label]="label()" (mouseleave)="hovered.set(null)">
      @for (t of ticks(); track t) {
        <div class="grid" [class.zero]="t === 0" [style.top.%]="top(t)"><span>{{ axis(t) }}</span></div>
      }
      <div class="bars">
        @for (p of points(); track $index; let i = $index) {
          <div class="slot" (mouseenter)="hovered.set(i)">
            <div
              class="bar" [class.negative]="p.value < 0"
              [style.top.%]="top(max(p.value, 0))"
              [style.height.%]="top(min(p.value, 0)) - top(max(p.value, 0))"
            ></div>
            @if (i % labelEvery() === 0) {<span class="label">{{ p.label }}</span>}
          </div>
        }
      </div>
      @if (hovered() !== null && points()[hovered()!]; as p) {
        <div class="tooltip" [style.left.%]="tooltipLeft()" [style.transform]="'translateX(-' + tooltipLeft() + '%)'">
          {{ p.title }}: <b>{{ format()(p.value) }}</b>
        </div>
      }
    </div>
  `
})
export class BarChartComponent {
  points = input.required<BarPoint[]>();
  label = input.required<string>();
  format = input<(value: number) => string>(String);

  hovered = signal<number | null>(null);
  readonly max = Math.max;
  readonly min = Math.min;
  private compact = new Intl.NumberFormat('es-CO', { notation: 'compact', maximumFractionDigits: 1 });

  ticks = computed(() => niceTicks(this.points().map((p) => p.value)));
  labelEvery = computed(() => Math.ceil(this.points().length / 10));
  tooltipLeft = computed(() => (((this.hovered() ?? 0) + 0.5) / this.points().length) * 100);

  axis = (value: number) => this.compact.format(value);

  /** Distancia desde arriba, en porcentaje. */
  top(value: number): number {
    const ticks = this.ticks();
    const high = ticks[ticks.length - 1];
    return ((high - value) / (high - ticks[0])) * 100;
  }
}
