const MAX_PHOTO_MB = 5;
export const PHOTO_RULES = `JPG, PNG, GIF o WebP de hasta ${MAX_PHOTO_MB} MB`;

/** Por qué no sirve el archivo como foto, o vacío si sirve. */
export function photoProblem(file: File): string {
  if (!/^image\/(jpeg|png|gif|webp)$/.test(file.type)) return 'Elige una foto JPG, PNG, GIF o WebP';
  if (file.size > MAX_PHOTO_MB * 1024 * 1024) return `La foto debe pesar menos de ${MAX_PHOTO_MB} MB`;
  return '';
}
