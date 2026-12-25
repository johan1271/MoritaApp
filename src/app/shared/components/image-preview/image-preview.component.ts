import { Component, input, output, signal } from '@angular/core';
import { Download, RotateCw, ZoomIn, ZoomOut } from 'lucide-angular';
import { UI } from '@ui';

/** Una foto en grande: acercar, girar, mover y descargar. */
@Component({
  selector: 'app-image-preview',
  standalone: true,
  imports: [UI],
  styles: `
    .stage { display: grid; place-items: center; height: 60dvh; overflow: hidden; border-radius: var(--radius-md); background: var(--surface-sunken); touch-action: none; }
    img { max-width: 100%; max-height: 60dvh; user-select: none; }
    .zoomed { cursor: grab; }
    .zoomed:active { cursor: grabbing; }
    output { min-width: 5ch; text-align: center; font-size: var(--text-sm); font-variant-numeric: tabular-nums; }
  `,
  template: `
    <ui-modal [heading]="altText()" (closed)="closed.emit()">
      <div
        class="stage" [class.zoomed]="scale() > 1" (wheel)="wheel($event)"
        (pointerdown)="$any($event.currentTarget).setPointerCapture($event.pointerId)" (pointermove)="move($event)"
      >
        <img draggable="false" [src]="imageUrl()" [alt]="altText()" [style.transform]="'translate(' + x() + 'px, ' + y() + 'px) scale(' + scale() + ') rotate(' + rotation() + 'deg)'" />
      </div>
      <ui-actions>
        <ui-button variant="secondary" ariaLabel="Alejar" [icon]="ZoomOut" [disabled]="scale() <= 0.5" (clicked)="zoom(-0.25)" />
        <output>{{ scale() * 100 }} %</output>
        <ui-button variant="secondary" ariaLabel="Acercar" [icon]="ZoomIn" [disabled]="scale() >= 3" (clicked)="zoom(0.25)" />
        <ui-button variant="secondary" ariaLabel="Girar" [icon]="RotateCw" (clicked)="rotation.set((rotation() + 90) % 360)" />
        <ui-button variant="secondary" label="Descargar" [icon]="Download" (clicked)="download()" />
      </ui-actions>
    </ui-modal>
  `
})
export class ImagePreviewComponent {
  readonly ZoomIn = ZoomIn;
  readonly ZoomOut = ZoomOut;
  readonly RotateCw = RotateCw;
  readonly Download = Download;

  imageUrl = input.required<string>();
  altText = input.required<string>();
  closed = output<void>();

  scale = signal(1);
  rotation = signal(0);
  x = signal(0);
  y = signal(0);

  zoom(step: number) {
    this.scale.update((s) => Math.min(3, Math.max(0.5, s + step)));
    if (this.scale() > 1) return;
    this.x.set(0);
    this.y.set(0);
  }

  wheel(event: WheelEvent) {
    event.preventDefault();
    this.zoom(event.deltaY < 0 ? 0.25 : -0.25);
  }

  move(event: PointerEvent) {
    if (!event.buttons || this.scale() <= 1) return;
    this.x.update((x) => x + event.movementX);
    this.y.update((y) => y + event.movementY);
  }

  download() {
    Object.assign(document.createElement('a'), { href: this.imageUrl(), download: this.altText(), target: '_blank' }).click();
  }
}
