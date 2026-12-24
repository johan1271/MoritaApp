import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '@environments/environment';
import { InventoryService, ProductInput } from './inventory.service';

const API = environment.apiUrl;
const apiProduct = {
  id: 'p1', name: 'Anillo', type: 'simple', imageUrl: null, description: null, categoryId: 'c1', categoryName: 'Anillos',
  isActive: true, createdAt: '2026-12-01T00:00:00Z', updatedAt: '2026-12-01T00:00:00Z',
  variants: [{ id: 'v1', sku: 'ANI-1', price: '23800.00', costAvg: '9000.0000', minStock: '2.000', isDefault: true }],
};
const input: ProductInput = {
  code: 'ANI-1', name: 'Anillo', description: '', price: 23800, cost: 9000,
  stock: 5, minStock: 2, categoryId: 'c1', supplierId: '', active: true,
};

describe('InventoryService', () => {
  let service: InventoryService;
  let api: HttpTestingController;
  const tick = () => new Promise((r) => setTimeout(r));
  const reply = async (method: string, path: string, body: object = {}) => {
    await tick();
    const req = api.expectOne((r) => r.method === method && r.url === API + path);
    req.flush(body);
    return req.request;
  };
  const flushLoad = async (onHand: string) => {
    await tick();
    api.expectOne((r) => r.url === `${API}/products`).flush({ items: [apiProduct], total: 1 });
    api.expectOne((r) => r.url === `${API}/inventory/stock`).flush({ items: [{ variantId: 'v1', onHand }], total: 1 });
  };
  const loaded = async (onHand: string) => {
    const done = service.load();
    await flushLoad(onHand);
    await done;
    return service.products$()[0];
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(InventoryService);
    api = TestBed.inject(HttpTestingController);
  });
  afterEach(() => api.verify());

  it('une producto y existencias con números', async () => {
    expect(await loaded('5.000')).toEqual(
      jasmine.objectContaining({ code: 'ANI-1', price: 23800, cost: 9000, stock: 5, minStock: 2 }),
    );
  });

  it('trae todas las páginas', async () => {
    const done = service.load();
    await tick();
    api.expectOne((r) => r.url === `${API}/inventory/stock`).flush({ items: [], total: 0 });
    api.expectOne((r) => r.params.get('page') === '1').flush({ items: Array(100).fill(apiProduct), total: 101 });
    await tick();
    api.expectOne((r) => r.params.get('page') === '2').flush({ items: [apiProduct], total: 101 });
    await done;
    expect(service.products$().length).toBe(101);
  });

  it('al crear registra las existencias como entrada con su costo', async () => {
    const done = service.addProduct(input);
    await reply('POST', '/products', apiProduct);
    const receipt = await reply('POST', '/inventory/receipts');
    expect(receipt.body.items).toEqual([{ variantId: 'v1', quantity: 5, unitCost: 9000 }]);
    await flushLoad('5.000');
    await done;
  });

  it('si solo cambia el nombre, no toca precio ni existencias', async () => {
    const current = await loaded('5.000');
    const done = service.updateProduct(current, { ...input, name: 'Anillo fino' });
    expect((await reply('PATCH', '/products/p1')).body.name).toBe('Anillo fino');
    await flushLoad('5.000');
    await done;
  });

  it('la foto nueva se sube antes de borrar la anterior', async () => {
    const current = await loaded('5.000');
    const done = service.updateProduct(current, { ...input, photo: new File(['x'], 'a.png', { type: 'image/png' }) });
    await reply('PATCH', '/products/p1');
    await reply('GET', '/products/p1', { photos: [{ id: 'old' }] });
    expect((await reply('POST', '/products/p1/photos')).body.get('photo').name).toBe('a.png');
    await reply('DELETE', '/products/p1/photos/old');
    await flushLoad('5.000');
    await done;
  });

  it('corregir existencias es un conteo; desde cero, una entrada', async () => {
    const five = await loaded('5.000');
    let done = service.updateProduct(five, { ...input, stock: 3 });
    await reply('PATCH', '/products/p1');
    expect((await reply('POST', '/inventory/counts')).body.items).toEqual([{ variantId: 'v1', counted: 3 }]);
    await flushLoad('0');
    await done;
    done = service.updateProduct(service.products$()[0], { ...input, stock: 4, cost: 8000 });
    await reply('PATCH', '/products/p1');
    expect((await reply('POST', '/inventory/receipts')).body.items).toEqual([{ variantId: 'v1', quantity: 4, unitCost: 8000 }]);
    await flushLoad('4.000');
    await done;
  });
});
