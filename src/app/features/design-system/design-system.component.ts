import { Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { Plus, SquarePen, Trash2 } from 'lucide-angular';
import { UI } from '@ui';

/** Todas las piezas de `src/app/ui` en un solo sitio. Solo existe en desarrollo: /design-system. */
@Component({
  selector: 'app-design-system',
  standalone: true,
  imports: [ReactiveFormsModule, UI],
  templateUrl: './design-system.component.html',
  styles: `
    .swatches { display: grid; grid-template-columns: repeat(auto-fill, minmax(92px, 1fr)); gap: var(--space-3); }
    .swatches div { height: 48px; border: 1px solid var(--border); border-radius: var(--radius-md); }
    .swatches small { font-size: var(--text-xs); color: var(--text-soft); }
  `
})
export class DesignSystemComponent {
  readonly Plus = Plus;
  readonly Edit = SquarePen;
  readonly Trash = Trash2;
  readonly ramps = [
    { name: 'Marca', prefix: 'brand', steps: [50, 100, 200, 300, 400, 500, 600, 700, 800, 900] },
    { name: 'Neutros', prefix: 'neutral', steps: [0, 50, 100, 200, 300, 400, 500, 600, 700, 900] },
  ];
  readonly sizes = [
    { token: '--text-2xl', use: 'Título de pantalla' },
    { token: '--text-xl', use: 'Cifras' },
    { token: '--text-lg', use: 'Título de sección' },
    { token: '--text-md', use: 'Texto' },
    { token: '--text-sm', use: 'Tablas, campos y botones' },
    { token: '--text-xs', use: 'Ayudas y segundas líneas' },
  ];
  readonly variants = ['primary', 'secondary', 'danger', 'ghost', 'link', 'link-danger'] as const;
  readonly tones = ['neutral', 'ok', 'warn', 'bad', 'info'] as const;
  readonly options = [
    { value: 'a', label: 'Cadenas' },
    { value: 'b', label: 'Anillos' },
    { value: 'c', label: 'Aretes' },
  ];
  option = signal('a');
  query = signal('');
  page = signal(1);
  modal = signal(false);
  confirm = signal(false);
  name = new FormControl('', Validators.required);
  price = new FormControl<number | null>(-5);
  date = new FormControl('2026-01-05');
  off = new FormControl({ value: 'No se puede cambiar', disabled: true });

  constructor() {
    this.name.markAsTouched();
    this.price.markAsTouched();
    this.date.markAsTouched();
  }
}
