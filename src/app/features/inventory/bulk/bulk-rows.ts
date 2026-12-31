import { formatCode } from '@core/services/product-suggestions.service';

export const MAX_ROWS = 100;

/** Una fila como la escribieron. */
export interface BulkRow {
  id: number;
  name: string;
  cost: number | null;
  stock: number | null;
  /** Null: el sugerido. */
  price: number | null;
  /** Vacío: el sugerido. */
  code: string;
  categoryId: string;
  photo: File | null;
  preview: string;
}

/** La fila con lo sugerido ya puesto. */
export interface FilledRow extends BulkRow {
  blank: boolean;
  finalCode: string;
  finalPrice: number | null;
}

/** Orden de las columnas que se pueden pegar desde Excel. */
export const COLUMNS = ['name', 'cost', 'stock', 'price', 'code', 'categoryId'] as const;
export type Column = (typeof COLUMNS)[number];
const NUMERIC: readonly Column[] = ['cost', 'stock', 'price'];

/** Sin contar la categoría, que se pone sola. */
export const isBlank = (r: BulkRow) =>
  !r.name.trim() && r.cost === null && r.stock === null && r.price === null && !r.code && !r.photo;

/** Pone código y precio donde no los escribieron. Los códigos siguen la cuenta sin chocar con los escritos. */
export function fillRows(
  rows: BulkRow[],
  prefixOf: (categoryId: string) => string,
  next: Record<string, number | null>,
  priceOf: (cost: number | null, categoryId: string) => number | null,
): FilledRow[] {
  const taken = new Set(rows.map((r) => r.code.toUpperCase()));
  const counters = { ...next };
  return rows.map((row) => {
    const blank = isBlank(row);
    let finalCode = row.code;
    const prefix = prefixOf(row.categoryId);
    if (!blank && !finalCode && prefix && counters[prefix]) {
      do finalCode = formatCode(prefix, counters[prefix]!++);
      while (taken.has(finalCode));
    }
    return { ...row, blank, finalCode, finalPrice: row.price ?? priceOf(row.cost, row.categoryId) };
  });
}

/** Qué le falta a cada fila, por su id. Las filas en blanco no cuentan. */
export function rowProblems(rows: FilledRow[]): Map<number, string> {
  const problems = new Map<number, string>();
  const seen = new Set<string>();
  for (const r of rows) {
    if (r.blank) continue;
    const code = r.finalCode.toUpperCase();
    const missing = [
      !r.name.trim() && 'el nombre',
      !r.categoryId && 'la categoría',
      r.categoryId && !code && 'el código',
      !r.finalPrice && 'el precio',
      // Sin costo, la ganancia y el valor del inventario quedarían mal.
      r.stock && r.cost === null && 'el costo',
    ].filter(Boolean);
    if (missing.length) problems.set(r.id, `Falta ${missing.join(', ')}`);
    else if (!/^[A-Z0-9._-]{1,40}$/.test(code)) problems.set(r.id, 'El código solo lleva letras, números, punto y guion');
    else if (seen.has(code)) problems.set(r.id, `El código ${code} está repetido`);
    else if ([r.cost, r.stock, r.finalPrice].some((n) => n !== null && n < 0)) problems.set(r.id, 'No puede haber números negativos');
    seen.add(code);
  }
  return problems;
}

/** «$ 12.000», «12000», «12,5» o «1.250.000,50» como número; null si no lo es. */
export function parseNumber(text: string): number | null {
  const clean = text.replace(/[^\d.,-]/g, '');
  if (!/\d/.test(clean)) return null;
  const thousands = /^-?\d{1,3}([.,])\d{3}(\1\d{3})*$/;
  const decimalAt = thousands.test(clean) ? -1 : Math.max(clean.lastIndexOf(','), clean.lastIndexOf('.'));
  const whole = (decimalAt < 0 ? clean : clean.slice(0, decimalAt)).replace(/[.,]/g, '');
  const value = Number(decimalAt < 0 ? whole : `${whole}.${clean.slice(decimalAt + 1)}`);
  return Number.isNaN(value) ? null : value;
}

export const normalize = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();

/** Lo copiado de una hoja de cálculo, repartido en columnas desde donde se pegó. */
export function parsePaste(
  text: string,
  from: Column,
  categories: { id?: string; name: string }[],
): Partial<BulkRow>[] {
  const columns = COLUMNS.slice(COLUMNS.indexOf(from));
  const lines = text.replace(/\r/g, '').split('\n').map((line) => line.split('\t').map((cell) => cell.trim()));
  // Fila de títulos: donde iría un número hay letras.
  const isHeader = (cells: string[]) => columns.some((c, i) => NUMERIC.includes(c) && cells[i] && parseNumber(cells[i]) === null);
  if (lines.length > 1 && isHeader(lines[0])) lines.shift();
  return lines
    .filter((cells) => cells.some(Boolean))
    .map((cells) => {
      const row: Partial<BulkRow> = {};
      columns.forEach((column, i) => {
        const cell = cells[i];
        if (!cell) return;
        if (column === 'cost' || column === 'stock' || column === 'price') row[column] = parseNumber(cell);
        else if (column === 'categoryId') {
          const id = categories.find((c) => normalize(c.name) === normalize(cell))?.id;
          if (id) row.categoryId = id;
        } else row[column] = cell;
      });
      return row;
    });
}
