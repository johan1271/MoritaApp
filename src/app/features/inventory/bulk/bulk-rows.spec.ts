import { codePrefix, suggestPrice } from '@core/services/product-suggestions.service';
import { BulkRow, fillRows, parseNumber, parsePaste, rowProblems } from './bulk-rows';

let id = 0;
const row = (patch: Partial<BulkRow> = {}): BulkRow => ({
  id: ++id, name: '', cost: null, stock: null, price: null, code: '', categoryId: 'c1', photo: null, preview: '', ...patch,
});
const fill = (rows: BulkRow[], next: Record<string, number | null> = { ANI: 14, ARE: 1 }) =>
  fillRows(rows, (c) => ({ c1: 'ANI', c2: 'ARE' })[c] ?? '', next, (cost) => (cost ? cost * 2 : null));

describe('Sugerencias de productos', () => {
  it('el prefijo sale de la categoría', () => {
    expect(codePrefix({ name: 'Anillos' })).toBe('ANI');
    expect(codePrefix({ name: 'Ánforas y más' })).toBe('ANF');
    expect(codePrefix({ name: 'Anillos', skuPrefix: 'RING' })).toBe('RING');
    expect(codePrefix({ name: '¿?' })).toBe('');
    expect(codePrefix(undefined)).toBe('');
  });

  it('el precio es costo más ganancia, redondeado hacia arriba', () => {
    expect(suggestPrice(12000, 100, 100)).toBe(24000);
    expect(suggestPrice(11900, 100, 500)).toBe(24000);
    expect(suggestPrice(10000, 10, 100)).toBe(11000);
    expect(suggestPrice(5000, 0, 100)).toBe(5000);
    expect(suggestPrice(null, 100, 100)).toBeNull();
    expect(suggestPrice(5000, null, 100)).toBeNull();
  });
});

describe('Varios productos', () => {
  it('sigue la cuenta por categoría sin chocar con los códigos escritos ni gastar en filas vacías', () => {
    const rows = fill([
      row({ name: 'a' }), row(), row({ name: 'b', code: 'ANI-015' }), row({ name: 'c', cost: 5 }), row({ name: 'd', categoryId: 'c2' }),
      row({ name: 'e', cost: 5, price: 7 }),
    ]);
    expect(rows.map((r) => r.finalCode)).toEqual(['ANI-014', '', 'ANI-015', 'ANI-016', 'ARE-001', 'ANI-017']);
    expect(rows.map((r) => r.finalPrice)).toEqual([null, null, null, 10, null, 7]);
    expect(fill([row({ name: 'a' })], { ANI: null })[0].finalCode).toBe('');
  });

  it('dice qué le falta a cada fila', () => {
    const rows = fill([
      row({ cost: 5 }), row({ name: 'b', price: 9, stock: 2 }), row({ name: 'c', cost: 5, code: 'X 1' }),
      row({ name: 'd', cost: 5, code: 'Z' }), row({ name: 'e', cost: 5, code: 'z' }), row({ name: 'f', cost: 5 }), row(),
      row({ name: 'g', cost: 5, stock: -1 }),
    ]);
    const problems = rowProblems(rows);
    expect(rows.map((r) => problems.get(r.id) ?? '')).toEqual([
      'Falta el nombre', 'Falta el costo', 'El código solo lleva letras, números, punto y guion', '', 'El código Z está repetido', '', '',
      'No puede haber números negativos',
    ]);
  });

  it('entiende los números como se escriben en Colombia y en Excel', () => {
    const cases: [string, number | null][] = [
      ['12000', 12000], ['$ 12.000', 12000], ['1.250.000,50', 1250000.5], ['1,250,000.50', 1250000.5], ['12,5', 12.5],
      ['0.5', 0.5], ['-3', -3], ['Costo', null], ['', null],
    ];
    for (const [text, value] of cases) expect(parseNumber(text)).withContext(text).toBe(value);
  });

  it('reparte lo pegado desde Excel, sin los títulos', () => {
    const categories = [{ id: 'c2', name: 'Topos dorádos' }];
    expect(parsePaste('Nombre\tCosto\tCantidad\r\nAro liso\t$ 12.000\t3\r\n\r\nAro doble\t\t1\t30.000\tAR-9\ttopos dorados\r\n', 'name', categories)).toEqual([
      { name: 'Aro liso', cost: 12000, stock: 3 },
      { name: 'Aro doble', stock: 1, price: 30000, code: 'AR-9', categoryId: 'c2' },
    ]);
    expect(parsePaste('1\n2', 'stock', [])).toEqual([{ stock: 1 }, { stock: 2 }]);
  });
});
