import { registerLocaleData } from '@angular/common';
import localeEsCo from '@angular/common/locales/es-CO';
import { Settings } from '@core/models/settings';
import { returnDeadline } from '@core/services/settings.service';
import { ReceiptSale, receiptHtml } from './receipt-html';

registerLocaleData(localeEsCo);

const settings: Settings = {
  businessName: 'Morita & Co', taxId: '900', phone: null, address: null,
  receiptFooter: '<b>Gracias</b>', receiptFormat: 'ticket', returnWindowDays: 8, markupPercent: null, priceRounding: 100,
};
const sale = {
  number: 'VTA-1', status: 'completed', sellerName: 'Ana', customerName: null, soldAt: '2026-12-24T15:00:00Z',
  surcharge: '0.00', total: '110000.00', taxTotal: '0.00', returnedTotal: '0.00', balance: '30000.00', change: '5000.00',
  items: [{ name: 'Anillo', sku: 'A1', quantity: '2.000', unitPrice: '55000.00', discount: '0.00', lineTotal: '110000.00' }],
  payments: [
    { method: 'Efectivo', amount: '80000.00', status: 'completed', source: 'sale', receivedAt: '2026-12-24T15:00:00Z' },
    { method: 'Nequi', amount: '1.00', status: 'voided', source: 'collection', receivedAt: '2026-12-24T15:00:00Z' },
  ],
  installments: [
    { number: 1, dueDate: '2027-01-10', amount: '10000.00', paidAmount: '10000.00' },
    { number: 2, dueDate: '2027-02-10', amount: '30000.00', paidAmount: '0.00' },
  ],
} as unknown as ReceiptSale;

describe('receiptHtml', () => {
  const html = receiptHtml(sale, settings, 'ticket');

  it('escapa los textos', () => {
    expect(html).toContain('Morita &#38; Co');
    expect(html).not.toContain('<b>Gracias</b>');
  });

  it('muestra lo que se debe, solo cuotas pendientes y ningún pago anulado', () => {
    expect(html).toContain('Queda debiendo');
    expect(html).toContain('Cambio');
    expect(html).toContain('2. 10/02/2027');
    expect(html).not.toContain('1. 10/01/2027');
    expect(html).not.toContain('Nequi');
    expect(html).toContain('hasta 8 días');
  });

  it('en hoja agrega las columnas', () => {
    expect(html).not.toContain('Cantidad</th>');
    expect(receiptHtml(sale, settings, 'letter')).toContain('Cantidad</th>');
  });
});

describe('returnDeadline', () => {
  it('vale hasta el final del último día; sin plazo no vence', () => {
    expect(returnDeadline('2026-12-24T10:00:00', 8)).toEqual(new Date(2027, 0, 1, 23, 59, 59, 999));
    expect(returnDeadline('2026-12-24T10:00:00', null)).toBeNull();
  });
});
