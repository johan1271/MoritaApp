import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule, X, ZoomIn, ZoomOut, RotateCw, Download } from 'lucide-angular';

@Component({
  selector: 'app-image-preview',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  templateUrl: './image-preview.component.html',
  styleUrls: ['./image-preview.component.scss']
})
export class ImagePreviewComponent {
  // Inputs
  imageUrl = input<string>('');
  altText = input<string>('Image preview');
  isOpen = input<boolean>(false);
  showControls = input<boolean>(true);
  showDownload = input<boolean>(true);

  // Outputs
  close = output<void>();

  // Icons
  readonly X = X;
  readonly ZoomIn = ZoomIn;
  readonly ZoomOut = ZoomOut;
  readonly RotateCw = RotateCw;
  readonly Download = Download;

  // Internal state
  scale = 1;
  rotation = 0;
  isDragging = false;
  startX = 0;
  startY = 0;
  translateX = 0;
  translateY = 0;

  onClose(): void {
    this.resetTransform();
    this.close.emit();
  }

  onOverlayClick(): void {
    this.onClose();
  }

  onImageClick(event: Event): void {
    event.stopPropagation();
  }

  onControlClick(event: Event, action: () => void): void {
    event.stopPropagation();
    action();
  }

  zoomIn(): void {
    this.scale = Math.min(this.scale + 0.25, 3);
  }

  zoomOut(): void {
    this.scale = Math.max(this.scale - 0.25, 0.5);
  }

  rotate(): void {
    this.rotation = (this.rotation + 90) % 360;
  }

  resetTransform(): void {
    this.scale = 1;
    this.rotation = 0;
    this.translateX = 0;
    this.translateY = 0;
  }

  downloadImage(): void {
    const url = this.imageUrl();
    const link = document.createElement('a');
    link.href = url;
    link.download = this.altText() || 'image';
    link.target = '_blank';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  getTransform(): string {
    return `translate(${this.translateX}px, ${this.translateY}px) scale(${this.scale}) rotate(${this.rotation}deg)`;
  }

  onMouseDown(event: MouseEvent): void {
    if (this.scale > 1) {
      this.isDragging = true;
      this.startX = event.clientX - this.translateX;
      this.startY = event.clientY - this.translateY;
      event.preventDefault();
    }
  }

  onMouseMove(event: MouseEvent): void {
    if (this.isDragging) {
      this.translateX = event.clientX - this.startX;
      this.translateY = event.clientY - this.startY;
    }
  }

  onMouseUp(): void {
    this.isDragging = false;
  }

  onWheel(event: WheelEvent): void {
    event.preventDefault();
    if (event.deltaY < 0) {
      this.zoomIn();
    } else {
      this.zoomOut();
    }
  }
}
