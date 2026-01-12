import { Component, input, output, signal, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule, Upload, X, Image as ImageIcon } from 'lucide-angular';

@Component({
  selector: 'app-image-selector',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  templateUrl: './image-selector.component.html',
  styleUrls: ['./image-selector.component.scss']
})
export class ImageSelectorComponent {
  // Icons
  readonly Upload = Upload;
  readonly X = X;
  readonly ImageIcon = ImageIcon;

  // Inputs
  helperText = input<string>('Tamaño máximo: 5MB. Formatos: JPG, PNG, GIF, WebP');
  maxSizeMB = input<number>(5);
  acceptedFormats = input<string>('image/*');
  previewUrl = input<string>(''); 
  showProgress = input<boolean>(false);
  progress = input<number>(0);
  disabled = input<boolean>(false);

  // Outputs
  fileSelected = output<File>();
  imageCleared = output<void>();
  error = output<string>();

  // State
  imagePreview = signal<string>('');
  isDragging = signal(false);
  errorMessage = signal<string>('');

  constructor() {
    // Sincronizar preview externo con interno
    effect(() => {
      const url = this.previewUrl();
      if (url && !this.imagePreview()) {
        this.imagePreview.set(url);
      }
    });
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      this.processFile(input.files[0]);
    }
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    if (!this.disabled()) {
      this.isDragging.set(true);
    }
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging.set(false);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging.set(false);

    if (this.disabled()) return;

    const files = event.dataTransfer?.files;
    if (files && files[0]) {
      this.processFile(files[0]);
    }
  }

  private processFile(file: File): void {
    this.errorMessage.set('');

    // Validate file type
    if (!file.type.startsWith('image/')) {
      const errorMsg = 'Por favor selecciona un archivo de imagen';
      this.errorMessage.set(errorMsg);
      this.error.emit(errorMsg);
      return;
    }

    // Validate file size
    const maxSizeBytes = this.maxSizeMB() * 1024 * 1024;
    if (file.size > maxSizeBytes) {
      const errorMsg = `La imagen debe ser menor a ${this.maxSizeMB()}MB`;
      this.errorMessage.set(errorMsg);
      this.error.emit(errorMsg);
      return;
    }

    // Create preview
    const reader = new FileReader();
    reader.onload = (e) => {
      this.imagePreview.set(e.target?.result as string);
      this.fileSelected.emit(file);
    };
    reader.readAsDataURL(file);
  }

  clearImage(event?: Event): void {
    if (event) {
      event.stopPropagation();
    }
    this.imagePreview.set('');
    this.errorMessage.set('');
    this.imageCleared.emit();
    
    // Reset file input
    const fileInput = document.getElementById('image-upload') as HTMLInputElement;
    if (fileInput) {
      fileInput.value = '';
    }
  }

  triggerFileInput(): void {
    if (this.disabled()) return;
    const fileInput = document.getElementById('image-upload') as HTMLInputElement;
    fileInput?.click();
  }
}
