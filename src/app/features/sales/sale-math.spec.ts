import { CartLine } from '@core/models/sale';
import { addPeriod, cartTotal, resolvePayments, splitEvenly, sum, surchargeAmount } from './sale-math';

const line = (price: number, quantity: number, discount = 0): CartLine => ({
  item: { variantId: 'v', type: 'simple', sku: 'S', name: 'N', price, stock: 1, imageUrl: null },
  quantity,
  discount,
});

describe('cuentas de la venta', () => {
  it('suma líneas con descuento y decimales', () => {
    expect(cartTotal([line(23800, 2, 1000), line(0.1, 3)])).toBe(46600.3);
    expect(surchargeAmount(46600, 'percent', 5)).toBe(2330);
    expect(surchargeAmount(46600, 'amount', 5000)).toBe(5000);
  });

  it('reparte cuotas que suman exactamente el saldo', () => {
    expect(splitEvenly(100, 3)).toEqual([33.33, 33.33, 33.34]);
    expect(sum(splitEvenly(59500, 6))).toBe(59500);
  });

  it('las fechas mensuales respetan los meses cortos', () => {
    expect(addPeriod('2027-01-31', 'monthly', 1)).toBe('2027-02-28');
    expect(addPeriod('2027-01-31', 'monthly', 2)).toBe('2027-03-31');
    expect(addPeriod('2026-12-24', 'biweekly', 1)).toBe('2027-01-08');
  });

  it('un pago sin valor completa lo que falta; el cambio queda en lo entregado', () => {
    const cash = { methodId: 'cash', amount: null, reference: '' };
    const nequi = { methodId: 'nequi', amount: 10000, reference: ' 123 ' };
    expect(resolvePayments([nequi, cash], 23800, true)).toEqual([
      { methodId: 'nequi', amount: 10000, reference: '123' },
      { methodId: 'cash', amount: 13800, reference: undefined },
    ]);
    expect(resolvePayments([cash], 23800, false)).toEqual([]);
    expect(resolvePayments([{ ...cash, amount: 50000 }], 23800, true)[0].amount).toBe(50000);
  });
});
