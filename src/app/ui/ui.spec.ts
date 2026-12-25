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
      <ui-checkbox formControlName="active">Activo</ui-checkbox>
    </form>
    <ui-number class="quantity" [value]="quantity()" (valueChange)="live.set($event)" (committed)="quantity.set(clamp($event))" />
    <ui-number class="typed" [value]="typed()" (valueChange)="typed.set($event ?? 0)" />
    @if (open()) {<ui-modal heading="Hola" (closed)="open.set(false)"><ui-input class="inside" /></ui-modal>}
  `
})
class HostComponent {
  form = new FormGroup({
    price: new FormControl<number | null>(5, Validators.required),
    name: new FormControl('Ana'),
    size: new FormControl('m'),
    active: new FormControl(true),
  });
  sizes = signal([{ value: 's', label: 'S' }, { value: 'm', label: 'M' }]);
  quantity = signal(2);
  live = signal<number | null>(null);
  typed = signal(8);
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

  it('ui-select conserva la elección cuando cambian las opciones y entrega el valor original', () => {
    const select = get<HTMLSelectElement>('ui-select select');
    host.sizes.set([{ value: 'l', label: 'L' }, { value: 's', label: 'S' }, { value: 'm', label: 'M' }]);
    fixture.detectChanges();
    expect(select.selectedOptions[0].text).toBe('M');
    select.selectedIndex = 0;
    select.dispatchEvent(new Event('change'));
    expect(host.form.value.size).toBe('l');
  });

  it('el formulario desactiva los campos', () => {
    host.form.disable();
    fixture.detectChanges();
    expect(['ui-number input', 'ui-input input', 'ui-select select', 'ui-checkbox input'].every((css) => get(css).disabled)).toBeTrue();
  });

  it('ui-checkbox marca y desmarca', () => {
    const input = get('ui-checkbox input');
    expect(input.checked).toBeTrue();
    input.click();
    expect(host.form.value.active).toBeFalse();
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
