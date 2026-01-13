import { Injectable, inject, signal } from '@angular/core';
import { Storage, ref, uploadBytes, getDownloadURL, deleteObject, uploadBytesResumable, UploadTask } from '@angular/fire/storage';
import { AuthService } from './auth.service';

export interface UploadProgress {
  bytesTransferred: number;
  totalBytes: number;
  progress: number;
}

@Injectable({
  providedIn: 'root'
})
export class FileUploadService {
  private storage = inject(Storage);
  private authService = inject(AuthService);

  currentUser = this.authService.currentUserSig;

  /**
   * Uploads a file to Firebase Storage
   * @param file - File to upload
   * @param path - Storage path (e.g., 'products', 'categories', 'suppliers')
   * @param onProgress - Optional callback for upload progress
   * @returns Promise with the download URL
   */
  async uploadFile(
    file: File,
    path: string,
    onProgress?: (progress: UploadProgress) => void
  ): Promise<string> {
    try {
      const currentUser = this.currentUser();
      if (!currentUser) {
        throw new Error('Usuario no autenticado');
      }

      const timestamp = Date.now();
      const fileName = `uploads/${currentUser.uid}/${path}/${timestamp}_${file.name}`;
      const storageRef = ref(this.storage, fileName);

      // If progress callback is provided, use resumable upload
      if (onProgress) {
        return await this.uploadWithProgress(storageRef, file, onProgress);
      }

      // Otherwise, use simple upload
      await uploadBytes(storageRef, file);
      const downloadURL = await getDownloadURL(storageRef);
      return downloadURL;
    } catch (error) {
      console.error('Error uploading file:', error);
      throw error;
    }
  }

  /**
   * Uploads a file with progress tracking
   */
  private async uploadWithProgress(
    storageRef: any,
    file: File,
    onProgress: (progress: UploadProgress) => void
  ): Promise<string> {
    return new Promise((resolve, reject) => {
      const uploadTask: UploadTask = uploadBytesResumable(storageRef, file);

      uploadTask.on(
        'state_changed',
        (snapshot) => {
          const progress = {
            bytesTransferred: snapshot.bytesTransferred,
            totalBytes: snapshot.totalBytes,
            progress: Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100)
          };
          onProgress(progress);
        },
        (error) => {
          console.error('Upload error:', error);
          reject(error);
        },
        async () => {
          try {
            const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
            resolve(downloadURL);
          } catch (error) {
            reject(error);
          }
        }
      );
    });
  }

  /**
   * Deletes a file from Firebase Storage
   * @param fileUrl - Full URL or storage path of the file to delete
   */
  async deleteFile(fileUrl: string): Promise<void> {
    try {
      if (!fileUrl) return;

      const fileRef = ref(this.storage, fileUrl);
      await deleteObject(fileRef);
    } catch (error) {
      console.error('Error deleting file:', error);
      // Don't throw error if file doesn't exist
      if ((error as any).code !== 'storage/object-not-found') {
        throw error;
      }
    }
  }

  /**
   * Validates file type
   * @param file - File to validate
   * @param allowedTypes - Array of allowed MIME types (e.g., ['image/jpeg', 'image/png'])
   */
  validateFileType(file: File, allowedTypes: string[]): boolean {
    return allowedTypes.some(type => {
      if (type.endsWith('/*')) {
        const prefix = type.split('/')[0];
        return file.type.startsWith(prefix + '/');
      }
      return file.type === type;
    });
  }

  /**
   * Validates file size
   * @param file - File to validate
   * @param maxSizeMB - Maximum size in megabytes
   */
  validateFileSize(file: File, maxSizeMB: number): boolean {
    const maxSizeBytes = maxSizeMB * 1024 * 1024;
    return file.size <= maxSizeBytes;
  }

  /**
   * Validates both file type and size
   * @param file - File to validate
   * @param allowedTypes - Array of allowed MIME types
   * @param maxSizeMB - Maximum size in megabytes
   * @returns Object with validation result and error message if invalid
   */
  validateFile(
    file: File,
    allowedTypes: string[],
    maxSizeMB: number
  ): { valid: boolean; error?: string } {
    if (!this.validateFileType(file, allowedTypes)) {
      return {
        valid: false,
        error: `Tipo de archivo no permitido. Permitidos: ${allowedTypes.join(', ')}`
      };
    }

    if (!this.validateFileSize(file, maxSizeMB)) {
      return {
        valid: false,
        error: `El archivo debe ser menor a ${maxSizeMB}MB`
      };
    }

    return { valid: true };
  }
}
