import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { UI } from './index';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, UI],
  template: `
    <form [formGroup]="form">
      <ui-field label="Precio" [control]="form.controls.price"><ui-number [max]="10" formControlName="price" /></ui-field>
      <ui-input formControlName="name" />
      <ui-select formControlName="size" [options]="sizes()" />
      <ui-field label="Nació" [control]="form.controls.born"><ui-date class="born" max="2026-12-20" formControlName="born" /></ui-field>
      <ui-checkbox formControlName="active">Activo</ui-checkbox>
    </form>
    <ui-number class="quantity" [value]="quantity()" (valueChange)="live.set($event)" (committed)="quantity.set(clamp($event))" />
    <ui-number class="typed" [value]="typed()" (valueChange)="typed.set($event ?? 0)" />
    <ui-date class="due" min="2026-01-10" [clearable]="false" [value]="due()" (committed)="due.set($event)" />
    @if (open()) {<ui-modal heading="Hola" (closed)="open.set(false)"><ui-input class="inside" /></ui-modal>}
  `
})
class HostComponent {
  form = new FormGroup({
    price: new FormControl<number | null>(5, Validators.required),
    name: new FormControl('Ana'),
    size: new FormControl('m'),
    born: new FormControl(''),
    active: new FormControl(true),
  });
  sizes = signal([{ value: 's', label: 'S' }, { value: 'm', label: 'M' }]);
  quantity = signal(2);
  live = signal<number | null>(null);
  typed = signal(8);
  due = signal('2026-01-31');
  open = signal(false);
  clamp = (n: number | null) => Math.min(3, Math.max(0, n ?? 0));
}

describe('Componentes de ui', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;
  const get = <T extends HTMLElement = HTMLInputElement>(css: string) => fixture.nativeElement.querySelector(css) as T;
  const type = (input: HTMLInputElement, value: string, done = false) => {
    input.value = value;
    input.dispatchEvent(new Event('input'));
    if (done) input.dispatchEvent(new Event('change'));
    fixture.detectChanges();
  };
  const settle = async () => {
    fixture.detectChanges();
    await new Promise((r) => setTimeout(r, 50));
    fixture.detectChanges();
  };

  beforeEach(() => {
    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });
  afterEach(() => fixture.destroy());

  it('ui-number entrega números, o null si queda vacío', () => {
    const input = get('ui-number input');
    expect(input.value).toBe('5');
    type(input, '7.5');
    expect(host.form.value.price).toBe(7.5);
    type(input, '');
    expect(host.form.value.price).toBeNull();
    expect(host.form.controls.price.hasError('required')).toBeTrue();
  });

  it('ui-number valida mínimo y máximo, y ui-field lo explica', () => {
    const input = get('ui-number input');
    type(input, '-1');
    expect(host.form.controls.price.hasError('min')).toBeTrue();
    type(input, '11');
    input.dispatchEvent(new Event('blur'));
    fixture.detectChanges();
    expect(get('ui-field small').textContent).toContain('El valor máximo es 10');
  });

  it('ui-number muestra el valor que corrigió la pantalla, también si no cambió', () => {
    const input = get('.quantity input');
    type(input, '50');
    expect(host.live()).toBe(50);
    type(input, '50', true);
    expect([host.quantity(), input.value]).toEqual([3, '3']);
    type(input, '80', true);
    expect([host.quantity(), input.value]).toEqual([3, '3']);
  });

  it('ui-number no escribe un 0 mientras se borra el campo', () => {
    const input = get('.typed input');
    type(input, '');
    expect([host.typed(), input.value]).toEqual([0, '']);
    type(input, '4');
    expect([host.typed(), input.value]).toEqual([4, '4']);
    type(input, '', true);
    expect(input.value).toBe('0');
  });

  it('ui-input muestra lo que cambia el formulario después de escribir', () => {
    const input = get('ui-input input');
    type(input, 'Luisa');
    expect(host.form.value.name).toBe('Luisa');
    host.form.patchValue({ name: 'Ana' });
    fixture.detectChanges();
    expect(input.value).toBe('Ana');
  });

  it('ui-select conserva la elección cuando cambian las opciones y entrega el valor original', async () => {
    const select = get<HTMLButtonElement>('ui-select button');
    host.sizes.set([{ value: 'l', label: 'Largo' }, { value: 's', label: 'Único' }, { value: 'm', label: 'Mediano' }]);
    await settle();
    expect(select.innerText).toContain('Mediano');
    select.click();
    await settle();
    expect(get('ui-select [aria-selected=true]').textContent).toContain('Mediano');
    get('ui-select [role=option]').click();
    await settle();
    expect([host.form.value.size, select.getAttribute('aria-expanded'), get('ui-select [role=option]')]).toEqual(['l', 'false', null as never]);
  });

  it('ui-select se maneja con el teclado y busca sin tildes', async () => {
    const select = get<HTMLButtonElement>('ui-select button');
    host.sizes.set([{ value: 's', label: 'Sin talla' }, { value: 'm', label: 'Mediana' }, { value: 'u', label: 'Única' }]);
    await settle();
    const key = async (key: string) => {
      select.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
      await settle();
      return document.getElementById(select.getAttribute('aria-activedescendant') ?? '')?.textContent?.trim();
    };
    expect(await key('ArrowDown')).toBe('Mediana');
    expect(await key('End')).toBe('Única');
    expect(await key('ArrowDown')).toBe('Única');
    expect(await key('Home')).toBe('Sin talla');
    expect(await key('u')).toBe('Única');
    expect(host.form.value.size).toBe('m');
    await key('Enter');
    expect([host.form.value.size, select.getAttribute('aria-expanded')]).toEqual(['u', 'false']);
  });

  it('el formulario desactiva los campos', () => {
    host.form.disable();
    fixture.detectChanges();
    expect(['ui-number input', 'ui-input input', 'ui-select button', 'ui-checkbox input'].every((css) => get(css).disabled)).toBeTrue();
  });

  it('ui-checkbox marca y desmarca', () => {
    const input = get('ui-checkbox input');
    expect(input.checked).toBeTrue();
    input.click();
    expect(host.form.value.active).toBeFalse();
  });

  it('ui-date pone las barras, entrega AAAA-MM-DD y explica los errores', () => {
    const input = get('.born input');
    const born = host.form.controls.born;
    const message = () => {
      input.dispatchEvent(new Event('blur'));
      fixture.detectChanges();
      return get('ui-field:has(.born) small')?.textContent ?? '';
    };
    type(input, '29022');
    expect([input.value, born.value, born.hasError('date')]).toEqual(['29/02/2', '', true]);
    type(input, '29022024');
    expect([input.value, born.value, born.valid]).toEqual(['29/02/2024', '2024-02-29', true]);
    type(input, '29/02/2023');
    expect([born.value, message()]).toEqual(['', 'Escribe la fecha como dd/mm/aaaa']);
    type(input, '21/12/2026');
    expect([born.value, message()]).toEqual(['2026-12-21', 'Hasta el 20/12/2026']);
    type(input, '5/1/90', true);
    expect([input.value, born.value]).toEqual(['05/01/1990', '1990-01-05']);
    type(input, '');
    expect([born.value, born.valid]).toEqual(['', true]);
  });

  it('ui-date sin formulario vuelve a la fecha anterior si la escrita no sirve', () => {
    const input = get('.due input');
    for (const bad of ['09/01/2026', '31/02/2026', '12', '']) {
      type(input, bad, true);
      expect([host.due(), input.value]).toEqual(['2026-01-31', '31/01/2026']);
    }
    type(input, '2026-03-02', true);
    expect(host.due()).toBe('2026-03-02');
  });

  it('ui-date se maneja con el teclado y respeta el mínimo', async () => {
    const key = async (key: string) => {
      document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
      await settle();
      return document.activeElement!.getAttribute('aria-label');
    };
    get('.due .open').focus();
    get('.due .open').click();
    await settle();
    expect(document.activeElement!.getAttribute('aria-label')).toContain('31 de enero de 2026');
    expect(await key('PageDown')).toContain('28 de febrero');
    expect(await key('ArrowRight')).toContain('1 de marzo');
    expect(await key('Home')).toContain('lunes, 23 de febrero');
    await key('PageUp');
    expect(await key('PageUp')).toContain('10 de enero');
    (document.activeElement as HTMLElement).click();
    await settle();
    expect(document.activeElement).toBe(get('.due .open'));
    expect([host.due(), get('.due input').value, get('.due table')]).toEqual(['2026-01-10', '10/01/2026', null as never]);
  });

  it('ui-modal abre con el foco en el primer campo y se cierra con Escape', () => {
    host.open.set(true);
    fixture.detectChanges();
    const dialog = get<HTMLDialogElement>('dialog');
    expect(dialog.open).toBeTrue();
    expect(document.activeElement).toBe(get('.inside input'));
    dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
    fixture.detectChanges();
    expect(get('dialog')).toBeNull();
  });
});
