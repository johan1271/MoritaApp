/** Fechas sin hora como AAAA-MM-DD, igual que las del navegador y la API. En UTC, para que el huso no corra el día. */
const utc = (iso: string) => new Date(`${iso}T00:00:00Z`);
const toIso = (date: Date) => date.toISOString().slice(0, 10);

export function todayIso(): string {
  const now = new Date();
  return toIso(new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())));
}

export function addDays(iso: string, days: number): string {
  const date = utc(iso);
  date.setUTCDate(date.getUTCDate() + days);
  return toIso(date);
}

/** El 31 de enero más un mes es el último de febrero. */
export function addMonths(iso: string, months: number): string {
  const date = utc(iso);
  const day = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + months);
  const last = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  date.setUTCDate(Math.min(day, last));
  return toIso(date);
}

/** 0 = domingo. */
export const weekday = (iso: string) => utc(iso).getUTCDay();

export const longDate = (iso: string) =>
  utc(iso).toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

/** 2026-12-05 → 05/12/2026 */
export const formatDate = (iso: string) => (iso ? iso.split('-').reverse().join('/') : '');

/** Lo escrito como AAAA-MM-DD, o '' si no es una fecha. Con `loose` también vale 5/1/27. */
export function parseDate(text: string, loose = false): string {
  const parts = text.trim().match(loose ? /^(\d{1,2})\/(\d{1,2})\/(\d{4}|\d{2})$/ : /^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!parts) return '';
  let year = Number(parts[3]);
  // Con dos cifras: 27 es 2027 y 90 es 1990.
  if (parts[3].length === 2) year += year > (new Date().getFullYear() % 100) + 20 ? 1900 : 2000;
  if (year < 1900) return '';
  const iso = `${year}-${parts[2].padStart(2, '0')}-${parts[1].padStart(2, '0')}`;
  const date = utc(iso);
  // El 31 de febrero no existe.
  return !Number.isNaN(date.getTime()) && toIso(date) === iso ? iso : '';
}

/** Pone las barras solas al teclear y entiende lo pegado con guiones, puntos o como AAAA-MM-DD. */
export function maskDate(text: string): string {
  const iso = text.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[3]}/${iso[2]}/${iso[1]}`;
  return text
    .replace(/[-.\s]/g, '/')
    .replace(/[^\d/]/g, '')
    .replace(/^(\d{2})(\d)/, '$1/$2')
    .replace(/^(\d{1,2}\/\d{2})(\d)/, '$1/$2')
    .slice(0, 10);
}
