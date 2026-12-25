import { DatePipe, formatDate } from '@angular/common';
import { Component, WritableSignal, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { InventoryReport, ProductReport, ReceivablesReport, SalesReport } from '@core/models/report';
import { apiErrorMessage } from '@core/services/api-error';
import { ApiService, Page } from '@core/services/api.service';
import { localDate } from '@core/services/form-values';
import { PagedList } from '@core/services/paged-list';
import { BarChartComponent, BarPoint } from '@shared/components/bar-chart/bar-chart.component';
import { MoneyPipe, formatMoney } from '@shared/pipes/money.pipe';
import { UI } from '@ui';

type Tab = 'sales' | 'products' | 'receivables' | 'inventory';
/** A partir de aquí las barras por día ya no se leen: se agrupa por mes. */
const MAX_DAYS = 92;

@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [DatePipe, RouterLink, BarChartComponent, MoneyPipe, UI],
  templateUrl: './reports.component.html'
})
export class ReportsComponent {
  private api = inject(ApiService);
  readonly format = (value: number) => formatMoney(value);
  readonly tabs: { value: Tab; label: string }[] = [
    { value: 'sales', label: 'Ventas y utilidad' },
    { value: 'products', label: 'Más vendidos' },
    { value: 'receivables', label: 'Cartera' },
    { value: 'inventory', label: 'Inventario' },
  ];
  readonly presets = [
    { label: 'Hoy', range: () => [localDate(), localDate()] },
    { label: 'Últimos 7 días', range: () => [localDate(-6), localDate()] },
    { label: 'Este mes', range: () => [localDate().slice(0, 8) + '01', localDate()] },
    { label: 'Este año', range: () => [localDate().slice(0, 5) + '01-01', localDate()] },
  ];

  readonly sorts = [
    { value: 'amount', label: 'Valor vendido' },
    { value: 'quantity', label: 'Unidades' },
    { value: 'profit', label: 'Utilidad' },
  ];

  tab = signal<Tab>('sales');
  from = signal(localDate().slice(0, 8) + '01');
  to = signal(localDate());
  error = signal('');
  metric = signal<'amount' | 'profit'>('amount');
  /** Cómo vino agrupado lo que se ve, no lo que dicen los filtros. */
  byMonth = signal(false);
  metrics = computed(() => {
    const unit = this.byMonth() ? 'mes' : 'día';
    return [
      { value: 'amount' as const, label: `Vendido por ${unit}` },
      { value: 'profit' as const, label: `Utilidad por ${unit}` },
    ];
  });

  sales = signal<SalesReport | null>(null);
  receivables = signal<ReceivablesReport | null>(null);
  inventory = signal<InventoryReport | null>(null);
  sort = signal('amount');
  products = new PagedList<ProductReport>((page, pageSize) =>
    this.api.get<Page<ProductReport>>('/reports/products', {
      from: this.from(),
      to: this.to(),
      sort: this.sort(),
      page,
      pageSize,
    }),
  );

  points = computed<BarPoint[]>(() =>
    (this.sales()?.series ?? []).map((s) => ({
      label: formatDate(s.date, this.byMonth() ? 'MMM yy' : 'd MMM', 'es-CO'),
      title: formatDate(s.date, this.byMonth() ? 'MMMM yyyy' : 'EEE d MMM', 'es-CO'),
      value: Number(s[this.metric()]),
    })),
  );
  /** El saldo a favor paga una venta, pero no es plata que entre. */
  received = computed(() => (this.sales()?.methods ?? []).filter((m) => m.code !== 'store_credit'));
  private request = 0;

  constructor() {
    void this.load();
  }

  show(tab: Tab) {
    this.tab.set(tab);
    void this.load();
  }

  setDate(target: WritableSignal<string>, value: string) {
    if (!value) return;
    target.set(value);
    void this.load();
  }

  preset([from, to]: string[]) {
    this.from.set(from);
    this.to.set(to);
    void this.load();
  }

  async load() {
    const request = ++this.request;
    this.error.set('');
    const tab = this.tab();
    if (tab === 'products') return this.products.load(1);
    try {
      if (tab === 'sales') {
        const days = (Date.parse(this.to()) - Date.parse(this.from())) / 86_400_000;
        const byMonth = days > MAX_DAYS;
        const report = await this.api.get<SalesReport>('/reports/sales', {
          from: this.from(),
          to: this.to(),
          groupBy: byMonth ? 'month' : 'day',
        });
        if (request !== this.request) return;
        this.byMonth.set(byMonth);
        this.sales.set(report);
      } else if (tab === 'receivables') {
        this.receivables.set(await this.api.get<ReceivablesReport>('/reports/receivables'));
      } else {
        this.inventory.set(await this.api.get<InventoryReport>('/reports/inventory'));
      }
    } catch (error) {
      if (request === this.request) this.error.set(apiErrorMessage(error, 'No se pudo cargar el reporte'));
    }
  }
}
