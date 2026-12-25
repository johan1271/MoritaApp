import { Component, ElementRef, effect, input, output, signal, viewChild } from '@angular/core';
import { ImageUp, LucideAngularModule } from 'lucide-angular';
import { ButtonComponent } from '../atoms/button.component';

const MAX_MB = 5;

/** Elige una foto, con clic o arrastrándola. */
@Component({
  selector: 'ui-image-selector',
  standalone: true,
  imports: [ButtonComponent, LucideAngularModule],
  styles: `
    :host { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-4); }
    input { display: none; }
    .drop {
      display: flex; flex-direction: column; align-items: center; gap: var(--space-1); width: 100%; padding: var(--space-5);
      border: 1px dashed var(--border-control); border-radius: var(--radius-lg); background: var(--surface-page); font-size: var(--text-sm); color: var(--text-soft); cursor: pointer;
      transition: border-color var(--fast), background-color var(--fast);
    }
    .drop:hover:not(:disabled), .drop.dragging { border-color: var(--brand-600); background: var(--brand-50); }
    .drop:disabled { opacity: 0.55; cursor: not-allowed; }
    .drop i-lucide { display: inline-flex; color: var(--brand-600); }
    .drop b { color: var(--text-link); font-weight: 600; }
    small { font-size: var(--text-xs); color: var(--text-muted); }
    img { width: 120px; height: 120px; border: 1px solid var(--border); border-radius: var(--radius-lg); object-fit: cover; }
    .error { width: 100%; color: var(--bad-text); font-size: var(--text-xs); font-weight: 550; }
  `,
  template: `
    @if (preview()) {
      <img [src]="preview()" alt="Vista previa de la foto" />
      <ui-button variant="secondary" label="Cambiar foto" [disabled]="disabled()" (clicked)="file.click()" />
      <ui-button variant="link-danger" label="Quitar foto" [disabled]="disabled()" (clicked)="clear()" />
    } @else {
      <button
        type="button" class="drop" [class.dragging]="dragging()" [disabled]="disabled()"
        (click)="file.click()" (dragover)="drag($event, true)" (dragleave)="drag($event, false)" (drop)="drop($event)"
      >
        <i-lucide [img]="ImageUp" [size]="24"></i-lucide>
        <span><b>Elige una foto</b> o arrástrala aquí</span>
        <small>JPG, PNG, GIF o WebP de hasta ${MAX_MB} MB</small>
      </button>
    }
    <input #file type="file" accept="image/*" [disabled]="disabled()" (change)="read(file.files?.[0])" />
    @if (error()) {<p class="error" role="alert">{{ error() }}</p>}
  `
})
export class ImageSelectorComponent {
  readonly ImageUp = ImageUp;

  previewUrl = input<string>('');
  disabled = input<boolean>(false);
  fileSelected = output<File>();
  imageCleared = output<void>();

  preview = signal('');
  dragging = signal(false);
  error = signal('');
  private file = viewChild.required<ElementRef<HTMLInputElement>>('file');

  constructor() {
    // Solo sigue a la foto que llega de afuera: así quitarla no la vuelve a poner.
    effect(() => this.preview.set(this.previewUrl()));
  }

  drag(event: Event, over: boolean) {
    event.preventDefault();
    this.dragging.set(over && !this.disabled());
  }

  drop(event: DragEvent) {
    this.drag(event, false);
    if (!this.disabled()) this.read(event.dataTransfer?.files[0]);
  }

  read(file: File | undefined) {
    if (!file) return;
    this.error.set('');
    if (!file.type.startsWith('image/')) return this.error.set('Elige un archivo de imagen');
    if (file.size > MAX_MB * 1024 * 1024) return this.error.set(`La foto debe pesar menos de ${MAX_MB} MB`);
    const reader = new FileReader();
    reader.onload = () => {
      this.preview.set(reader.result as string);
      this.fileSelected.emit(file);
    };
    reader.readAsDataURL(file);
  }

  clear() {
    this.preview.set('');
    this.error.set('');
    this.file().nativeElement.value = '';
    this.imageCleared.emit();
  }
}
