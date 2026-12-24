import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '@environments/environment';

export interface Page<T> {
  items: T[];
  total: number;
}
export type Query = Record<string, string | number | boolean | null | undefined>;

const MAX_PAGE_SIZE = 100;

/** Peticiones a la API como promesas. Los filtros vacíos no se envían. */
@Injectable({
  providedIn: 'root'
})
export class ApiService {
  private http = inject(HttpClient);

  get<T>(path: string, query: Query = {}): Promise<T> {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== '') params = params.set(key, value);
    }
    return firstValueFrom(this.http.get<T>(environment.apiUrl + path, { params }));
  }

  post<T>(path: string, body: unknown = {}): Promise<T> {
    return firstValueFrom(this.http.post<T>(environment.apiUrl + path, body));
  }

  patch<T>(path: string, body: unknown): Promise<T> {
    return firstValueFrom(this.http.patch<T>(environment.apiUrl + path, body));
  }

  put<T>(path: string, body: unknown): Promise<T> {
    return firstValueFrom(this.http.put<T>(environment.apiUrl + path, body));
  }

  delete<T = void>(path: string): Promise<T> {
    return firstValueFrom(this.http.delete<T>(environment.apiUrl + path));
  }

  uploadPhoto<T>(path: string, photo: File): Promise<T> {
    const body = new FormData();
    body.append('photo', photo);
    return this.post<T>(path, body);
  }

  /** Recorre todas las páginas. Para catálogos que se filtran en pantalla. */
  async all<T>(path: string, query: Query = {}): Promise<T[]> {
    const items: T[] = [];
    for (let page = 1; ; page++) {
      const res = await this.get<Page<T>>(path, { ...query, page, pageSize: MAX_PAGE_SIZE });
      items.push(...res.items);
      if (!res.items.length || items.length >= res.total) return items;
    }
  }
}
