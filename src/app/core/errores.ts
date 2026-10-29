import { HttpErrorResponse } from '@angular/common/http';

/** Extrae un mensaje legible del error del backend. */
export function mensajeError(err: unknown, porDefecto = 'Ocurrió un error inesperado'): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) return 'No se pudo conectar con el servidor. Verifique que el backend esté en ejecución.';
    const body = err.error as { mensaje?: string; campos?: Record<string, string> } | null;
    if (body?.campos && Object.keys(body.campos).length) {
      return (body.mensaje ?? 'Datos inválidos') + ': ' +
        Object.entries(body.campos).map(([k, v]) => `${k} ${v}`).join('; ');
    }
    if (body?.mensaje) return body.mensaje;
    if (err.status === 403) return 'No tiene permisos para esta operación';
    if (err.status === 413) return 'Los archivos superan el tamaño permitido';
  }
  return porDefecto;
}
