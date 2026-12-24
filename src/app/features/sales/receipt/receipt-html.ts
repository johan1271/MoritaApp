import { formatDate } from '@angular/common';
import { Sale } from '@core/models/sale';
import { ReceiptFormat, Settings } from '@core/models/settings';
import { formatMoney } from '@shared/pipes/money.pipe';

/** `change` solo llega al terminar de cobrar: no se guarda con la venta. */
export type ReceiptSale = Sale & { change?: string };

const STYLES = `
  * { box-sizing: border-box; margin: 0; }
  body { color: #000; background: #fff; font-family: Arial, Helvetica, sans-serif; line-height: 1.35; }
  header, footer { text-align: center; }
  h1 { font-size: 1.35em; }
  h2 { font-size: 1em; margin: 1em 0 .3em; }
  table { width: 100%; border-collapse: collapse; }
  td, th { padding: .2em 0; text-align: left; vertical-align: top; }
  .num { text-align: right; white-space: nowrap; padding-left: .6em; }
  .rule { border-top: 1px dashed #000; margin: .7em 0; }
  .total td { font-size: 1.25em; font-weight: bold; }
  small { display: block; font-size: .88em; }
  .void { border: 2px solid #000; padding: .3em; margin: .6em 0; text-align: center; font-weight: bold; }
  footer { margin-top: 1em; white-space: pre-line; }
  .ticket { width: 80mm; padding: 3mm 4mm 6mm; font-size: 12px; }
  .letter { max-width: 216mm; padding: 16mm; font-size: 14px; }
  .letter .totals { width: 50%; margin-left: auto; }
  .letter .items th { border-bottom: 1px solid #000; }
  .letter .items td { border-bottom: 1px solid #ccc; padding: .4em 0; }
`;

const escape = (text: string) =>
  text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const date = (value: string, format: string) => formatDate(value, format, 'es-CO');
const row = (label: string, value: string, cls = '') =>
  `<tr class="${cls}"><td>${escape(label)}</td><td class="num">${formatMoney(Number(value))}</td></tr>`;

/** Documento completo del recibo: se ve y se imprime aparte, sin los estilos de la app. */
export function receiptHtml(sale: ReceiptSale, settings: Settings, format: ReceiptFormat): string {
  const lines = [
    settings.taxId && `NIT ${settings.taxId}`,
    settings.address,
    settings.phone && `Tel. ${settings.phone}`,
  ].filter((l): l is string => !!l);

  const items = sale.items.map((i) => {
    const quantity = Number(i.quantity);
    const discount = Number(i.discount) ? `Descuento ${formatMoney(Number(i.discount))}` : '';
    return format === 'ticket'
      ? `<tr><td>${escape(i.name)}<small>${quantity} × ${formatMoney(Number(i.unitPrice))}</small>${discount && `<small>${discount}</small>`}</td><td class="num">${formatMoney(Number(i.lineTotal))}</td></tr>`
      : `<tr><td>${escape(i.name)}<small>${escape(i.sku)}</small>${discount && `<small>${discount}</small>`}</td><td class="num">${quantity}</td><td class="num">${formatMoney(Number(i.unitPrice))}</td><td class="num">${formatMoney(Number(i.lineTotal))}</td></tr>`;
  });
  const payments = sale.payments.filter((p) => p.status !== 'voided');
  const pending = sale.installments.filter((i) => Number(i.amount) > Number(i.paidAmount));

  const totals = [
    Number(sale.surcharge) ? row('Recargo', sale.surcharge) : '',
    row('Total', sale.total, 'total'),
    Number(sale.taxTotal) ? row('IVA incluido', sale.taxTotal) : '',
    ...payments.map((p) => row(p.source === 'collection' ? `Abono ${p.method} ${date(p.receivedAt, 'dd/MM')}` : p.method, p.amount)),
    Number(sale.change) ? row('Cambio', sale.change!) : '',
    Number(sale.returnedTotal) ? row('Devuelto', sale.returnedTotal) : '',
    Number(sale.balance) ? row('Queda debiendo', sale.balance, 'total') : '',
  ].join('');

  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${escape(sale.number)}</title><style>${STYLES}</style></head>
<body class="${format}">
<header><h1>${escape(settings.businessName)}</h1>${lines.map((l) => `<div>${escape(l)}</div>`).join('')}</header>
<div class="rule"></div>
<div><b>Venta ${escape(sale.number)}</b></div>
<div>${date(sale.soldAt, 'dd/MM/yyyy h:mm a')}</div>
<div>Vendió: ${escape(sale.sellerName)}</div>
${sale.customerName ? `<div>Cliente: ${escape(sale.customerName)}</div>` : ''}
${sale.status === 'cancelled' ? '<div class="void">VENTA ANULADA</div>' : ''}
<div class="rule"></div>
<table class="items">${format === 'letter' ? '<thead><tr><th>Producto</th><th class="num">Cantidad</th><th class="num">Precio</th><th class="num">Total</th></tr></thead>' : ''}<tbody>${items.join('')}</tbody></table>
<div class="rule"></div>
<table class="totals"><tbody>${totals}</tbody></table>
${
  pending.length && sale.status !== 'cancelled'
    ? `<h2>Cuotas por pagar</h2><table><tbody>${pending
        .map((i) => row(`${i.number}. ${date(i.dueDate, 'dd/MM/yyyy')}`, String(Number(i.amount) - Number(i.paidAmount))))
        .join('')}</tbody></table>`
    : ''
}
<footer>${settings.returnWindowDays ? `<div>Cambios y devoluciones: hasta ${settings.returnWindowDays} días después de la compra.</div>` : ''}${settings.receiptFooter ? `<div>${escape(settings.receiptFooter)}</div>` : ''}</footer>
</body></html>`;
}
