import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CashSession, CashSessionSummary } from '@core/models/cash';
import { apiErrorMessage } from '@core/services/api-error';
import { ApiService, Page } from '@core/services/api.service';
import { AuthService } from '@core/services/auth.service';
import { PagedList } from '@core/services/paged-list';
import { RegisterService } from '@core/services/register.service';
import { ButtonComponent } from '@shared/components/button/button.component';
import { FieldComponent } from '@shared/components/field/field.component';
import { ModalComponent } from '@shared/components/modal/modal.component';
import { PaginationComponent } from '@shared/components/pagination/pagination.component';
import { MoneyPipe } from '@shared/pipes/money.pipe';
import { CashSummaryComponent } from './cash-summary.component';

type Action = 'in' | 'out' | 'close';

@Component({
  selector: 'app-cash',
  standalone: true,
  imports: [DatePipe, FormsModule, MoneyPipe, ButtonComponent, FieldComponent, ModalComponent, PaginationComponent, CashSummaryComponent],
  templateUrl: './cash.component.html'
})
export class CashComponent {
  private api = inject(ApiService);
  private auth = inject(AuthService);
  readonly registers = inject(RegisterService);
  readonly abs = Math.abs;
  readonly titles: Record<Action, string> = {
    in: 'Entrada de efectivo',
    out: 'Salida de efectivo',
    close: 'Cerrar caja',
  };

  canOperate = computed(() => this.auth.can('cash.operate'));
  tab = signal<'today' | 'history'>(this.canOperate() ? 'today' : 'history');
  loaded = signal(false);
  session = signal<CashSession | null>(null);
  detail = signal<CashSession | null>(null);
  action = signal<Action | null>(null);
  saving = signal(false);
  error = signal('');
  message = signal('');
  amount: number | null = null;
  reason = '';

  list = new PagedList<CashSessionSummary>((page, pageSize) =>
    this.api.get<Page<CashSessionSummary>>('/cash/sessions', { page, pageSize }),
  );

  constructor() {
    void this.load();
    if (this.tab() === 'history') void this.list.load();
  }

  async load() {
    try {
      await this.registers.load();
      const id = this.registers.current()?.openSessionId;
      this.session.set(id && this.canOperate() ? await this.api.get<CashSession>(`/cash/sessions/${id}`) : null);
      this.loaded.set(true);
      this.error.set('');
    } catch (error) {
      this.error.set(apiErrorMessage(error, 'No se pudo cargar la caja'));
    }
  }

  show(tab: 'today' | 'history') {
    this.tab.set(tab);
    this.message.set('');
    void (tab === 'today' ? this.load() : this.list.load(1));
  }

  choose(id: string) {
    this.registers.choose(id);
    void this.load();
  }

  async openDetail(id: string) {
    try {
      this.detail.set(await this.api.get<CashSession>(`/cash/sessions/${id}`));
    } catch (error) {
      this.error.set(apiErrorMessage(error, 'No se pudo abrir el cierre'));
    }
  }

  start(action: Action) {
    this.amount = null;
    this.reason = '';
    this.error.set('');
    this.message.set('');
    this.action.set(action);
    // Que la cuenta sea contra lo último, no contra lo que había al abrir la pantalla.
    if (action === 'close') void this.load();
  }

  difference(): number {
    return Math.round(((this.amount ?? 0) - Number(this.session()?.expectedAmount ?? 0)) * 100) / 100;
  }

  ready(): boolean {
    if (this.amount === null || this.amount < 0) return false;
    if (this.action() === 'close') return !this.difference() || !!this.reason.trim();
    return this.amount > 0 && this.reason.trim().length >= 3;
  }

  openCash() {
    return this.run(async () => {
      await this.api.post('/cash/sessions', {
        registerId: this.registers.current()?.id,
        openingAmount: this.amount,
      });
      this.message.set('Caja abierta.');
    });
  }

  confirm() {
    const action = this.action();
    const session = this.session();
    if (!action || !session || !this.ready()) return;
    return this.run(async () => {
      if (action === 'close') {
        await this.api.post(`/cash/sessions/${session.id}/close`, {
          countedAmount: this.amount,
          notes: this.reason.trim() || undefined,
        });
        this.message.set('Caja cerrada.');
      } else {
        await this.api.post(`/cash/sessions/${session.id}/movements`, {
          type: action,
          amount: this.amount,
          reason: this.reason.trim(),
        });
      }
      this.action.set(null);
    });
  }

  private async run(work: () => Promise<void>) {
    if (this.saving()) return;
    this.saving.set(true);
    this.error.set('');
    try {
      await work();
      this.amount = null;
      await this.load();
    } catch (error) {
      this.error.set(apiErrorMessage(error, 'No se pudo guardar'));
    } finally {
      this.saving.set(false);
    }
  }
}
