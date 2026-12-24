import { Injectable, computed, inject, signal } from '@angular/core';
import { ApiService } from './api.service';

export interface Register {
  id: string;
  name: string;
  locationName: string;
  openSessionId: string | null;
}

const STORAGE_KEY = 'morita.register';

/** La caja con que trabaja este equipo: ventas, abonos y devoluciones entran o salen de ella. */
@Injectable({
  providedIn: 'root'
})
export class RegisterService {
  private api = inject(ApiService);
  private chosen = signal(localStorage.getItem(STORAGE_KEY));

  registers = signal<Register[]>([]);
  /** La elegida en este equipo; si no hay, una abierta, y si no, la primera. */
  current = computed<Register | null>(() => {
    const all = this.registers();
    return all.find((r) => r.id === this.chosen()) ?? all.find((r) => r.openSessionId) ?? all[0] ?? null;
  });
  isOpen = computed(() => !!this.current()?.openSessionId);

  async load(): Promise<void> {
    this.registers.set(await this.api.get<Register[]>('/cash/registers'));
  }

  choose(id: string): void {
    localStorage.setItem(STORAGE_KEY, id);
    this.chosen.set(id);
  }
}
