/** Utilidades para evidencias en el navegador (RF03/RF04, RNF09, RNF01). */

export const LIMITES = { maxFotos: 5, maxVideos: 2, maxMbFoto: 8, maxMbVideo: 25 };

export interface ArchivoPreview { file: File; url: string; tipo: 'FOTO' | 'VIDEO'; }

export function tipoDe(file: File): 'FOTO' | 'VIDEO' | null {
  if (file.type.startsWith('image/')) return 'FOTO';
  if (file.type.startsWith('video/')) return 'VIDEO';
  return null;
}

/** true si el dispositivo es un celular/tablet (pantalla tactil principal). */
export function esMovil(): boolean {
  const tactil = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  return tactil || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
}

/**
 * Re-dibuja las fotos JPEG/PNG/WebP en un canvas y las exporta como JPEG:
 *  - elimina metadatos EXIF (GPS, modelo del celular, fecha) -> protege al reportante anonimo
 *  - respeta la orientacion de la camara
 *  - reduce a max. 1920 px para que el envio sea rapido con datos moviles
 * Si el navegador no puede procesarla (p. ej. HEIC), se envia la original.
 */
export async function optimizarFoto(file: File, maxLado = 1920, calidad = 0.85): Promise<File> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return file;
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const escala = Math.min(1, maxLado / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * escala);
    canvas.height = Math.round(bitmap.height * escala);
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/jpeg', calidad));
    if (!blob) return file;
    const nombre = file.name.replace(/\.[^.]+$/, '') + '.jpg';
    return new File([blob], nombre, { type: 'image/jpeg', lastModified: Date.now() });
  } catch {
    return file;
  }
}

/** Valida y agrega archivos a la lista actual. Devuelve la nueva lista y los errores encontrados. */
export async function agregarArchivos(actuales: ArchivoPreview[], nuevos: FileList | File[],
                                      existentes = { fotos: 0, videos: 0 }): Promise<{ lista: ArchivoPreview[]; errores: string[] }> {
  const lista = [...actuales];
  const errores: string[] = [];
  for (const original of Array.from(nuevos)) {
    const tipo = tipoDe(original);
    if (!tipo) { errores.push(`${original.name}: solo se permiten fotos o videos`); continue; }
    const fotos = existentes.fotos + lista.filter((a) => a.tipo === 'FOTO').length;
    const videos = existentes.videos + lista.filter((a) => a.tipo === 'VIDEO').length;
    if (tipo === 'FOTO' && fotos >= LIMITES.maxFotos) { errores.push(`Máximo ${LIMITES.maxFotos} fotos`); continue; }
    if (tipo === 'VIDEO' && videos >= LIMITES.maxVideos) { errores.push(`Máximo ${LIMITES.maxVideos} videos`); continue; }
    const file = tipo === 'FOTO' ? await optimizarFoto(original) : original;
    const maxMb = tipo === 'FOTO' ? LIMITES.maxMbFoto : LIMITES.maxMbVideo;
    if (file.size > maxMb * 1024 * 1024) { errores.push(`${original.name}: supera ${maxMb} MB`); continue; }
    lista.push({ file, url: URL.createObjectURL(file), tipo });
  }
  return { lista, errores };
}

export function liberar(lista: ArchivoPreview[]): void {
  lista.forEach((a) => URL.revokeObjectURL(a.url));
}
