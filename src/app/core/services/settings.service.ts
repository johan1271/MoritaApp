import { Injectable, inject, signal } from '@angular/core';
import { Settings } from '../models/settings';
import { ApiService } from './api.service';

@Injectable({
  providedIn: 'root'
})
export class SettingsService {
  private api = inject(ApiService);
  settings = signal<Settings | null>(null);

  async load(): Promise<Settings> {
    const settings = await this.api.get<Settings>('/settings');
    this.settings.set(settings);
    return settings;
  }

  async update(changes: Partial<Settings>): Promise<void> {
    this.settings.set(await this.api.patch<Settings>('/settings', changes));
  }
}

/** Último día para devolver una venta, o null si no hay límite. */
export function returnDeadline(soldAt: string, windowDays: number | null | undefined): Date | null {
  if (!windowDays) return null;
  const date = new Date(soldAt);
  // Hasta que termine ese día.
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + windowDays, 23, 59, 59, 999);
}
